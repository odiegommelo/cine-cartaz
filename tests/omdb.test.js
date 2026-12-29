import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOmdbClient, looksLikeOmdbKey, omdbUrl, mapOmdbMovie } from '../js/omdb.js';

const CHAVE = 'chavefalsa1'; // falsa
const resposta = (json, status = 200) => ({ ok: status < 400, status, json: async () => json });
const com = (json, status) => createOmdbClient({ key: CHAVE, fetchImpl: async () => resposta(json, status) });
const MATRIX = { Title: 'The Matrix', Year: '1999', imdbID: 'tt0133093', Type: 'movie', Poster: 'https://exemplo.com/a.jpg' };

test('omdbUrl escapa o título e usa https', () => {
  const url = omdbUrl({ s: 'Fast & Furious' }, CHAVE);
  assert.ok(url.startsWith('https://www.omdbapi.com/?'));
  assert.equal(new URL(url).searchParams.get('s'), 'Fast & Furious');
  assert.equal(new URL(url).searchParams.get('apikey'), CHAVE);
});

test('looksLikeOmdbKey', () => {
  assert.ok(looksLikeOmdbKey(' chavefalsa1 '));
  for (const ruim of ['', null, 'abc', 'abcd 1234', 'https://www.omdbapi.com/?apikey=1']) assert.ok(!looksLikeOmdbKey(ruim));
});

test('mapOmdbMovie lê o ano e deixa o pôster de fora', () => {
  assert.deepEqual(mapOmdbMovie(MATRIX), { id: 'tt0133093', title: 'The Matrix', year: 1999, poster: null });
  assert.equal(mapOmdbMovie({ ...MATRIX, Year: 'N/A' }).year, null);
});

test('search pede só filmes, conta as páginas e guarda no cache sem a chave', async () => {
  const urls = [];
  const cache = new Map();
  const api = createOmdbClient({ key: CHAVE, cache, fetchImpl: async (u) => {
    urls.push(new URL(u));
    return resposta({ Response: 'True', totalResults: '21', Search: [MATRIX, { Title: 'Sem id' }] });
  } });
  const res = await api.search('matrix', { page: 2 });
  await api.search('matrix', { page: 2 });
  assert.equal(urls.length, 1);
  assert.equal(urls[0].searchParams.get('type'), 'movie');
  assert.equal(urls[0].searchParams.get('page'), '2');
  assert.equal(res.total, 21);
  assert.equal(res.totalPages, 3);
  assert.deepEqual(res.movies.map((m) => m.id), ['tt0133093']);
  for (const k of cache.keys()) assert.doesNotMatch(k, /apikey|chavefalsa1/);
});

test('nada encontrado vira lista vazia, não erro', async () => {
  const res = await com({ Response: 'False', Error: 'Movie not found!' }).search('xyzxyz');
  assert.deepEqual(res, { page: 1, total: 0, totalPages: 0, movies: [] });
});

test('cada recusa da OMDb vira o erro certo', async () => {
  const casos = [
    [{ Response: 'False', Error: 'Invalid API key!' }, 401, 'auth'],
    [{ Response: 'False', Error: 'Request limit reached!' }, 401, 'rate-limit'],
    [{ Response: 'False', Error: 'Too many results.' }, 200, 'too-many'],
    [{ Response: 'False', Error: 'Error getting data.' }, 200, 'server'],
    [null, 503, 'server'],
  ];
  for (const [json, status, kind] of casos) {
    await assert.rejects(com(json, status).search('a'), { name: 'OmdbError', kind });
  }
  const semRede = createOmdbClient({ key: CHAVE, fetchImpl: async () => { throw new TypeError('x'); } });
  await assert.rejects(semRede.search('a'), { kind: 'network' });
});
