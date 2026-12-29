// Busca por título: demonstração sem chave e OMDb (simulada) com chave.
import { test, expect } from '@playwright/test';
import { semErrosGraves, simularOmdb, simularTmdb } from './apoio.js';

const cartazes = (page) => page.locator('[data-busca-cartazes] .cartaz');

async function procurar(page, titulo) {
  await page.getByRole('searchbox', { name: 'Título do filme' }).fill(titulo);
  await page.getByRole('button', { name: 'Procurar', exact: true }).click();
}

test('sem chave, procura na demonstração, abre a sala e volta ao cartaz', async ({ page }) => {
  const externas = [];
  page.on('request', (r) => { if (r.url().includes('omdbapi.com')) externas.push(r.url()); });
  await page.goto('/');
  await page.locator('#fachada').getByRole('link', { name: 'Procurar um filme' }).click();
  await expect(page.locator('#titulo-busca')).toBeFocused();
  await procurar(page, 'tubarao');
  await expect(page).toHaveURL(/#\/busca\/tubarao$/);
  await expect(cartazes(page)).toHaveCount(1);
  await semErrosGraves(page, 'busca');

  await cartazes(page).click();
  await expect(page.locator('#titulo-filme')).toHaveText('Tubarão');
  await expect(page.locator('[data-programa-decada]')).toHaveText('Anos 70');
  await page.getByRole('link', { name: 'Acender as luzes' }).click();
  await expect(cartazes(page)).toBeFocused();
  expect(externas).toEqual([]);
});

test('sem resultado, explica o que houve', async ({ page }) => {
  await page.goto('/#/busca/xyzxyz');
  await expect(page.locator('[data-busca-estado]')).toContainText('Nenhum rolo com esse título');
});

test('com as duas chaves, procura na OMDb, carrega mais e abre a sala do TMDB', async ({ page }) => {
  await simularTmdb(page);
  await simularOmdb(page);
  await page.goto('/#/busca');
  await procurar(page, 'matrix');
  await expect(cartazes(page)).toHaveCount(10);
  await expect(page.locator('[data-busca-estado]')).toHaveText('11 filmes encontrados para “matrix”.');
  await page.getByRole('button', { name: 'Mais resultados' }).click();
  await expect(cartazes(page)).toHaveCount(11); // a página 2 repete um filme
  await expect(cartazes(page).last()).toBeFocused();
  await expect(page.getByRole('button', { name: 'Mais resultados' })).toBeHidden();

  await page.getByRole('link', { name: /^The Matrix\W*1999/ }).click();
  await expect(page.locator('#titulo-filme')).toHaveText('Matrix');
  await expect(page.locator('[data-programa-decada]')).toHaveText('Anos 90');
});

test('a chave da OMDb é testada, guardada no navegador e pode ser esquecida', async ({ page }) => {
  await simularOmdb(page, { ligada: false });
  await page.goto('/#/busca');
  await page.getByRole('button', { name: 'Usar chave da OMDb' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Sua chave da OMDb' });
  const campo = dialogo.getByLabel('Chave da OMDb', { exact: true });
  await semErrosGraves(page, 'diálogo da OMDb');
  await campo.fill('recusada1');
  await dialogo.getByRole('button', { name: 'Ligar a busca' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('recusou');
  await campo.fill('chavefalsa1');
  await dialogo.getByRole('button', { name: 'Ligar a busca' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByText('ligue também a chave do TMDB')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('cinecartaz.omdb'))).toBe('chavefalsa1');
  expect(page.url()).not.toContain('chavefalsa1');

  await page.getByRole('button', { name: 'Chave da OMDb ligada' }).click();
  await dialogo.getByRole('button', { name: 'Esquecer minha chave' }).click();
  expect(await page.evaluate(() => localStorage.getItem('cinecartaz.omdb'))).toBeNull();
});

test('a chave do TMDB continua sendo testada e guardada', async ({ page }) => {
  await simularTmdb(page, { ligada: false });
  await page.goto('/');
  await page.getByRole('button', { name: 'Usar minha chave' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Sua chave do TMDB' });
  await dialogo.getByLabel('Chave ou token').fill('curta');
  await dialogo.getByRole('button', { name: 'Ligar o projetor' }).click();
  await expect(dialogo.getByRole('alert')).toContainText('não parece uma chave');
  await dialogo.getByLabel('Chave ou token').fill('0123456789abcdef0123456789abcdef');
  await dialogo.getByRole('button', { name: 'Ligar o projetor' }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByRole('button', { name: 'Chave do TMDB ligada' })).toBeVisible();
});
