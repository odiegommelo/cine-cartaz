import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute, buildHash } from '../js/routes.js';

test('hash vazio ou desconhecido leva à fachada', () => {
  assert.deepEqual(parseRoute(''), { view: 'fachada' });
  assert.deepEqual(parseRoute('#/'), { view: 'fachada' });
  assert.deepEqual(parseRoute('#/decada/60'), { view: 'fachada' });
  assert.deepEqual(parseRoute('#/qualquer/coisa'), { view: 'fachada' });
});

test('década, ano e filme', () => {
  assert.deepEqual(parseRoute('#/decada/80'), { view: 'saguao', decade: '80', year: null, genre: null, movie: null });
  assert.deepEqual(parseRoute('#/decada/80/ano/1984'), { view: 'saguao', decade: '80', year: 1984, genre: null, movie: null });
  assert.deepEqual(parseRoute('#/decada/00/filme/demo-00-1'), { view: 'sala', decade: '00', year: null, genre: null, movie: 'demo-00-1' });
  assert.equal(parseRoute('#/decada/80/filme/<script>').view, 'saguao');
});

test('buildHash e parseRoute fazem ida e volta', () => {
  for (const r of [{ decade: '90' }, { decade: '90', year: 1994 }, { decade: '10', year: 2019, movie: '496243' }]) {
    const parsed = parseRoute(buildHash(r));
    assert.equal(parsed.decade, r.decade);
    assert.equal(parsed.year, r.year ?? null);
    assert.equal(parsed.movie, r.movie ?? null);
  }
  assert.equal(buildHash(), '#/');
});

test('gênero entra na rota só se for conhecido', () => {
  assert.equal(parseRoute('#/decada/80/genero/terror').genre, 'terror');
  assert.equal(parseRoute('#/decada/80/ano/1980/genero/terror/filme/demo-80-4').genre, 'terror');
  assert.equal(parseRoute('#/decada/80/genero/novela').genre, null);
  assert.equal(buildHash({ decade: '80', year: 1980, genre: 'terror', movie: 'demo-80-4' }), '#/decada/80/ano/1980/genero/terror/filme/demo-80-4');
});

test('minha fileira e maratona compartilhada', () => {
  assert.deepEqual(parseRoute('#/fileira'), { view: 'fileira' });
  assert.deepEqual(parseRoute('#/maratona/603,demo-80-1,603'), { view: 'maratona', ids: ['603', 'demo-80-1'] });
  assert.deepEqual(parseRoute('#/maratona/<script>'), { view: 'fileira' });
  assert.equal(parseRoute('#/maratona/' + Array.from({ length: 20 }, (_, i) => i + 1).join(',')).ids.length, 12);
  assert.deepEqual(parseRoute('#/decada/80/%E0%A4%A'), { view: 'fachada' });
});
