// Checagem automática de acessibilidade (axe-core) em cada cena.
// O teste falha com qualquer problema sério ou crítico das regras WCAG A e AA.
import { test, expect } from '@playwright/test';
import { semErrosGraves, simularTmdb } from './apoio.js';

test('fachada', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.ingresso')).toHaveCount(5);
  await semErrosGraves(page, 'fachada');
});

test('saguão com filtros', async ({ page }) => {
  await page.goto('/#/decada/80/genero/aventura');
  await expect(page.locator('[data-cartazes] .cartaz').first()).toBeVisible();
  await semErrosGraves(page, 'saguão');
});

test('sala da demonstração', async ({ page }) => {
  await page.goto('/#/decada/80/filme/demo-80-1');
  await expect(page.locator('#titulo-filme')).toHaveText('De Volta para o Futuro');
  await semErrosGraves(page, 'sala');
});

test('sala com chave, onde assistir e trailer', async ({ page }) => {
  await simularTmdb(page);
  await page.goto('/#/decada/90/filme/603');
  await expect(page.getByRole('region', { name: 'Onde assistir hoje' })).toContainText('Max');
  await semErrosGraves(page, 'sala com chave');
  await page.getByRole('button', { name: 'Ver o trailer' }).click();
  await expect(page.getByRole('dialog', { name: 'Matrix' })).toBeVisible();
  await semErrosGraves(page, 'diálogo do trailer');
});

test('minha fileira com filmes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cinecartaz.fileira', JSON.stringify([
    { id: 'demo-70-2', title: 'Tubarão', year: 1975, decade: '70', runtime: 124 },
    { id: 'demo-00-1', title: 'Cidade de Deus', year: 2002, decade: '00', runtime: 130 },
  ])));
  await page.goto('/#/fileira');
  await expect(page.locator('.sessao')).toHaveCount(2);
  await semErrosGraves(page, 'minha fileira');
});

test('diálogo da chave', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Usar minha chave' }).click();
  await expect(page.getByRole('dialog', { name: 'Sua chave do TMDB' })).toBeVisible();
  await semErrosGraves(page, 'diálogo da chave');
});
