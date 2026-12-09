import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDecade } from '../js/decades.js';
import {
  isReadToken, looksLikeKey, buildUrl, authHeaders, discoverParams,
  imageUrl, mapMovie, mapDetails, shortOverview, createClient, TmdbError,
} from '../js/tmdb.js';

const V3 = '0123456789abcdef0123456789abcdef';
const V4 = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJ4In0.assinatura';

test('reconhece chave v3 e token de leitura v4', () => {
  assert.equal(isReadToken(V4), true);
  assert.equal(isReadToken(V3), false);
  assert.equal(looksLikeKey(V3), true);
  assert.equal(looksLikeKey(V4), true);
  assert.equal(looksLikeKey('minha-chave'), false);
});

test('chave v3 vai na URL; token v4 vai no cabeçalho', () => {
  assert.match(buildUrl('/x', {}, V3), /api_key=0123/);
  assert.doesNotMatch(buildUrl('/x', {}, V4), /api_key/);
  assert.equal(authHeaders(V4).authorization, `Bearer ${V4}`);
  assert.equal(authHeaders(V3).authorization, undefined);
});

test('discoverParams usa o intervalo da década e ordena por votos', () => {
  const p = discoverParams(getDecade('90'), { year: 1994, page: 2 });
  assert.equal(p['primary_release_date.gte'], '1994-01-01');
  assert.equal(p['primary_release_date.lte'], '1994-12-31');
  assert.equal(p.sort_by, 'vote_count.desc');
  assert.equal(p.page, 2);
  assert.equal(p.language, 'pt-BR');
});

test('imageUrl monta o endereço da CDN e ignora caminho vazio', () => {
  assert.equal(imageUrl('/abc.jpg', 'w342'), 'https://image.tmdb.org/t/p/w342/abc.jpg');
  assert.equal(imageUrl(null), null);
});

test('mapMovie e mapDetails normalizam a resposta', () => {
  const raw = {
    id: 105, title: 'De Volta para o Futuro', original_title: 'Back to the Future',
    release_date: '1985-07-03', overview: ' Marty ', poster_path: '/p.jpg', backdrop_path: '/b.jpg',
    vote_average: 8.312, vote_count: 20000, runtime: 116, tagline: '',
    genres: [{ id: 1, name: 'Aventura' }],
    credits: { crew: [{ job: 'Writer', name: 'X' }, { job: 'Director', name: 'Robert Zemeckis' }], cast: [{ name: 'Michael J. Fox' }] },
    images: { backdrops: [{ file_path: '/b2.jpg', vote_count: 1 }, { file_path: '/b3.jpg', vote_count: 9 }] },
  };
  const m = mapMovie(raw);
  assert.equal(m.id, '105');
  assert.equal(m.year, 1985);
  assert.equal(m.overview, 'Marty');
  assert.equal(m.rating, 8.3);
  const d = mapDetails(raw);
  assert.equal(d.director, 'Robert Zemeckis');
  assert.deepEqual(d.backdrops, ['/b.jpg', '/b3.jpg', '/b2.jpg']);
  assert.deepEqual(d.genres, ['Aventura']);
});

test('shortOverview corta na frase', () => {
  const longo = `${'Primeira frase bem comprida. '.repeat(15)}Fim`;
  const curto = shortOverview(longo, 120);
  assert.ok(curto.length <= 120);
  assert.ok(curto.endsWith('.'));
  assert.equal(shortOverview('Curto.'), 'Curto.');
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const u = new URL(url);
    const lang = u.searchParams.get('language');
    const handler = routes[`${u.pathname}${lang ? `?${lang}` : ''}`] ?? routes[u.pathname];
    if (!handler) return { ok: false, status: 404, json: async () => ({}) };
    const { status = 200, body } = handler;
    return { ok: status < 400, status, json: async () => body };
  };
  impl.calls = calls;
  return impl;
}

test('discover devolve filmes mapeados e não manda a chave para o cache', async () => {
  const fetchImpl = fakeFetch({
    '/3/discover/movie': { body: { page: 1, total_pages: 900, results: [{ id: 1, title: 'A', release_date: '1980-01-01' }] } },
  });
  const cache = new Map();
  const client = createClient({ key: V3, fetchImpl, cache });
  const res = await client.discover(getDecade('80'));
  assert.equal(res.movies[0].title, 'A');
  assert.equal(res.totalPages, 500);
  for (const k of cache.keys()) assert.doesNotMatch(k, /api_key/);
  await client.discover(getDecade('80'));
  assert.equal(fetchImpl.calls.length, 1, 'segunda chamada sai do cache');
});

test('details busca a sinopse em inglês quando falta em português', async () => {
  const fetchImpl = fakeFetch({
    '/3/movie/7?pt-BR': { body: { id: 7, title: 'Sete', overview: '' } },
    '/3/movie/7?en-US': { body: { id: 7, title: 'Seven', overview: 'English text.' } },
  });
  const movie = await createClient({ key: V4, fetchImpl }).details('7');
  assert.equal(movie.overview, 'English text.');
  assert.equal(movie.overviewLang, 'en');
  assert.equal(fetchImpl.calls[0].init.headers.authorization, `Bearer ${V4}`);
});

test('erros viram TmdbError com o tipo certo', async () => {
  const fetchImpl = fakeFetch({ '/3/authentication': { status: 401, body: {} } });
  await assert.rejects(createClient({ key: V3, fetchImpl }).validate(), (e) => e instanceof TmdbError && e.kind === 'auth');
  const offline = async () => { throw new Error('offline'); };
  await assert.rejects(createClient({ key: V3, fetchImpl: offline }).validate(), (e) => e.kind === 'network');
});
