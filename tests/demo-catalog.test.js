import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarNaDemo, DEMO_CATALOG, demoMoviesFor, demoMovie } from '../js/demo-catalog.js';
import { DECADES, getDecade } from '../js/decades.js';

test('cada década tem oito filmes, todos dentro da década', () => {
  for (const d of DECADES) {
    const list = demoMoviesFor(d.id);
    assert.equal(list.length, 8, d.label);
    for (const m of list) assert.ok(m.year >= d.start && m.year <= d.end, m.title);
  }
});

test('ids únicos e campos preenchidos', () => {
  const ids = new Set(DEMO_CATALOG.map((m) => m.id));
  assert.equal(ids.size, DEMO_CATALOG.length);
  for (const m of DEMO_CATALOG) {
    assert.ok(m.overview.length > 60, m.title);
    assert.equal(m.palette.length, 3);
    assert.ok(getDecade(m.decade));
  }
});

test('filtro por ano e busca por id', () => {
  assert.deepEqual(demoMoviesFor('90', 1994).map((m) => m.originalTitle).sort(), ['Forrest Gump', 'Pulp Fiction', 'The Lion King']);
  assert.equal(demoMovie('demo-70-2').title, 'Tubarão');
  assert.equal(demoMovie('nada'), null);
});

test('buscarNaDemo ignora acentos e acha pelo título original', () => {
  assert.deepEqual(buscarNaDemo('tubarao').map((m) => m.id), ['demo-70-2']);
  assert.deepEqual(buscarNaDemo('JAWS').map((m) => m.id), ['demo-70-2']);
  assert.deepEqual(buscarNaDemo('  '), []);
});
