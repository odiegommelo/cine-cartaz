// Com a chave do TMDB (API simulada): gênero na busca, trailer e onde assistir.
import { test, expect } from '@playwright/test';
import { simularTmdb } from './apoio.js';

test.beforeEach(async ({ page }) => {
  await simularTmdb(page);
});

test('o filtro de gênero vai para a busca do TMDB', async ({ page }) => {
  const busca = page.waitForRequest((r) => r.url().includes('/discover/movie'));
  await page.goto('/#/decada/90/genero/ficcao');
  const url = new URL((await busca).url());
  expect(url.searchParams.get('with_genres')).toBe('878');
  expect(url.searchParams.get('api_key')).toBeTruthy();
  await expect(page.locator('[data-aviso-demo]')).toBeHidden();
  // Com a chave, todos os gêneros ficam disponíveis.
  await expect(page.getByRole('navigation', { name: 'Filtrar por gênero' }).getByRole('link', { name: 'Guerra' })).toBeVisible();
});

test('a sala mostra onde assistir no Brasil, com a fonte', async ({ page }) => {
  await page.goto('/#/decada/90/filme/603');
  await expect(page.locator('#titulo-filme')).toHaveText('Matrix');
  const onde = page.getByRole('region', { name: 'Onde assistir hoje' });
  await expect(onde).toContainText('Na assinatura');
  await expect(onde).toContainText('Max');
  await expect(onde).toContainText('Para alugar');
  await expect(onde.getByRole('link', { name: 'JustWatch' })).toBeVisible();
});

test('o trailer abre num diálogo e para ao fechar', async ({ page }) => {
  await page.goto('/#/decada/90/filme/603');
  await page.getByRole('button', { name: 'Ver o trailer' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Matrix' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/vKQi3bBA1y8/);
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(page.locator('[data-trailer-tela] iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ver o trailer' })).toBeFocused();
});

test('sem trailer e sem streaming na demonstração', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('cinecartaz.tmdb'));
  await page.goto('/#/decada/70/filme/demo-70-1');
  await expect(page.locator('#titulo-filme')).toHaveText('O Poderoso Chefão');
  await expect(page.getByRole('button', { name: 'Ver o trailer' })).toBeHidden();
  await expect(page.getByRole('region', { name: 'Onde assistir hoje' })).toContainText('Com a sua chave do TMDB');
});
