import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENEROS, getGenero, filtrarPorGenero, generosPresentes } from '../js/generos.js';
import { DEMO_CATALOG, demoMoviesFor } from '../js/demo-catalog.js';

test('cada gênero tem slug único e id do TMDB', () => {
  const slugs = GENEROS.map((g) => g.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const g of GENEROS) {
    assert.match(g.slug, /^[a-z]+$/);
    assert.equal(typeof g.tmdb, 'number');
  }
  assert.equal(getGenero('terror').tmdb, 27);
  assert.equal(getGenero('inexistente'), null);
});

test('filtra o catálogo de demonstração por gênero', () => {
  const terror80 = filtrarPorGenero(demoMoviesFor('80'), 'terror');
  assert.deepEqual(terror80.map((f) => f.title), ['O Iluminado']);
  // Noir conta como crime; Musical conta como música.
  assert.ok(filtrarPorGenero(DEMO_CATALOG, 'crime').some((f) => f.genres.includes('Noir')));
  assert.equal(filtrarPorGenero(DEMO_CATALOG, 'musica').length, 1);
  // Gênero desconhecido não filtra nada.
  assert.equal(filtrarPorGenero(DEMO_CATALOG, 'novela').length, DEMO_CATALOG.length);
});

test('só oferece gêneros que têm filme na lista', () => {
  const presentes = generosPresentes(demoMoviesFor('80')).map((g) => g.slug);
  assert.ok(presentes.includes('terror'));
  assert.ok(!presentes.includes('guerra'));
  for (const slug of presentes) assert.ok(filtrarPorGenero(demoMoviesFor('80'), slug).length > 0);
});
