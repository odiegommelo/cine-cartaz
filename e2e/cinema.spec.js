// Fluxo completo do cinema na sessão de demonstração (sem chave do TMDB).
import { test, expect } from '@playwright/test';

test('da bilheteria à sala e de volta ao cartaz', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Cine Cartaz' })).toBeVisible();
  await expect(page.locator('.ingresso')).toHaveCount(5);

  await page.getByRole('link', { name: /Anos 80/ }).click();
  await expect(page).toHaveURL(/#\/decada\/80$/);
  await expect(page.locator('#titulo-saguao')).toContainText('Anos 80');
  await expect(page.locator('[data-cartazes] .cartaz')).toHaveCount(8);

  await page.getByRole('link', { name: 'De Volta para o Futuro, 1985' }).click();
  await expect(page.locator('#titulo-filme')).toHaveText('De Volta para o Futuro');
  await expect(page.locator('[data-filme-ficha]')).toContainText('Robert Zemeckis');
  await expect(page.locator('[data-ingresso]')).toContainText('Fileira');

  await page.getByRole('link', { name: 'Acender as luzes' }).click();
  await expect(page.locator('[data-cartazes] .cartaz')).toHaveCount(8);
  await expect(page.getByRole('link', { name: 'De Volta para o Futuro, 1985' })).toBeFocused();
});

test('a tira de anos filtra os cartazes', async ({ page }) => {
  await page.goto('/#/decada/90');
  await page.getByRole('navigation', { name: 'Filtrar por ano' }).getByRole('link', { name: '1994' }).click();
  await expect(page).toHaveURL(/ano\/1994/);
  const cartazes = page.locator('[data-cartazes] .cartaz');
  await expect(cartazes).toHaveCount(3);
  for (const rotulo of await cartazes.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))) {
    expect(rotulo).toMatch(/1994$/);
  }
});

test('filtro por gênero funciona sem chave', async ({ page }) => {
  await page.goto('/#/decada/80');
  const generos = page.getByRole('navigation', { name: 'Filtrar por gênero' });
  // Na demonstração só aparecem gêneros que têm filme na década.
  await expect(generos.getByRole('link', { name: 'Guerra' })).toHaveCount(0);
  await generos.getByRole('link', { name: 'Terror' }).click();
  await expect(page).toHaveURL(/genero\/terror/);
  await expect(page.locator('[data-cartazes] .cartaz')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'O Iluminado, 1980' })).toBeVisible();
  await expect(generos.getByRole('link', { name: 'Terror' })).toHaveAttribute('aria-current', 'page');

  // O gênero vale junto com o ano e sobrevive à ida até a sala.
  await page.getByRole('link', { name: 'O Iluminado, 1980' }).click();
  await expect(page.locator('#titulo-filme')).toHaveText('O Iluminado');
  await page.getByRole('link', { name: 'Acender as luzes' }).click();
  await expect(page).toHaveURL(/decada\/80\/genero\/terror$/);
});

test('"Me surpreenda" sorteia um filme e abre a sala', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Me surpreenda' }).click();
  await expect(page).toHaveURL(/#\/decada\/\d\d\/filme\/demo-/);
  await expect(page.locator('#titulo-filme')).not.toHaveText(/Apagando|emperrou|fora de cartaz/);
});

test('minha fileira monta e compartilha uma maratona', async ({ page, context, browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'permissão de área de transferência só no Chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);

  await page.goto('/#/decada/80/filme/demo-80-4');
  await page.getByRole('button', { name: 'Guardar na minha fileira' }).click();
  await expect(page.getByRole('button', { name: 'Tirar da minha fileira' })).toBeVisible();
  await expect(page.locator('[data-aviso-sala]')).toHaveText('O Iluminado está na sua fileira.');

  await page.goto('/#/decada/90/filme/demo-90-4');
  await page.getByRole('button', { name: 'Guardar na minha fileira' }).click();

  await page.locator('#sala').getByRole('link', { name: 'Minha fileira (2)' }).click();
  await expect(page.locator('#titulo-fileira')).toHaveText('Minha fileira');
  const sessoes = page.locator('.sessao');
  await expect(sessoes).toHaveCount(2);
  await expect(sessoes.first()).toContainText('19h00');
  await expect(sessoes.nth(1)).toContainText('21h39'); // 144 min do Iluminado + 15 de intervalo
  await expect(page.locator('[data-fileira-resumo]')).toContainText('2 filmes');

  await page.getByRole('button', { name: 'Copiar link da maratona' }).click();
  await expect(page.locator('[data-fileira-aviso]')).toContainText('Link copiado');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#/maratona/demo-80-4,demo-90-4');

  // Quem recebe o link vê a mesma maratona, sem precisar da fileira de quem mandou.
  const outroVisitante = await browser.newContext({ reducedMotion: 'reduce' });
  const outra = await outroVisitante.newPage();
  await outra.goto(link);
  await expect(outra.locator('#titulo-fileira')).toHaveText('Maratona compartilhada');
  await expect(outra.locator('.sessao')).toHaveCount(2);
  await expect(outra.locator('.sessao-remover')).toHaveCount(0);
  await outroVisitante.close();

  await page.getByRole('button', { name: 'Tirar O Iluminado da fileira' }).click();
  await expect(sessoes).toHaveCount(1);
  await expect(page.locator('[data-fileira-aviso]')).toHaveText('O Iluminado saiu da sua fileira.');
});

test('fileira vazia leva de volta à bilheteria', async ({ page }) => {
  await page.goto('/#/fileira');
  await expect(page.locator('[data-fileira-resumo]')).toContainText('Sua fileira está vazia');
  await page.getByRole('link', { name: 'Ir para a bilheteria' }).click();
  await expect(page.locator('.ingresso')).toHaveCount(5);
});
