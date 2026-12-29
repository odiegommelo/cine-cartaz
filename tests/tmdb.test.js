import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDecade } from '../js/decades.js';
import {
  isReadToken, looksLikeKey, buildUrl, authHeaders, discoverParams,
  imageUrl, mapMovie, mapDetails, shortOverview, createClient, TmdbError,
  pickTrailer, mapProviders,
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

test('resposta que não é JSON vira TmdbError do tipo server e não entra no cache', async () => {
  const cache = new Map();
  const quebrado = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } });
  await assert.rejects(
    createClient({ key: V3, fetchImpl: quebrado, cache }).validate(),
    (e) => e instanceof TmdbError && e.kind === 'server' && e.status === 200,
  );
  assert.equal(cache.size, 0);
});

test('discoverParams filtra por gênero só quando ele existe', () => {
  assert.equal(discoverParams(getDecade('80'), { genre: 'terror' }).with_genres, 27);
  assert.equal(discoverParams(getDecade('80'), { genre: 'novela' }).with_genres, undefined);
  assert.equal(discoverParams(getDecade('80')).with_genres, undefined);
});

test('pickTrailer prefere trailer oficial em português e ignora o que não é YouTube', () => {
  const videos = [
    { site: 'Vimeo', type: 'Trailer', key: 'vimeo123456', official: true, iso_639_1: 'pt' },
    { site: 'YouTube', type: 'Teaser', key: 'teaser12345', official: true, iso_639_1: 'pt' },
    { site: 'YouTube', type: 'Trailer', key: 'ingles12345', official: true, iso_639_1: 'en' },
    { site: 'YouTube', type: 'Trailer', key: 'dublado1234', official: true, iso_639_1: 'pt', name: 'Trailer dublado' },
    { site: 'YouTube', type: 'Featurette', key: 'making12345', official: true, iso_639_1: 'pt' },
    { site: 'YouTube', type: 'Trailer', key: 'mal"formado', official: true, iso_639_1: 'pt' },
  ];
  assert.deepEqual(pickTrailer(videos), { key: 'dublado1234', name: 'Trailer dublado', lang: 'pt' });
  assert.equal(pickTrailer(videos.slice(0, 2)).key, 'teaser12345');
  assert.equal(pickTrailer([]), null);
  assert.equal(pickTrailer(undefined), null);
});

test('mapProviders lê o Brasil, ordena e confere o link', () => {
  const raw = {
    results: {
      BR: {
        link: 'https://www.themoviedb.org/movie/603-the-matrix/watch?locale=BR',
        flatrate: [{ provider_name: 'Max', display_priority: 5 }, { provider_name: 'Netflix', display_priority: 1 }],
        rent: [{ provider_name: 'Apple TV', display_priority: 2 }],
        ads: [{ provider_name: 'Pluto TV', display_priority: 3 }],
      },
      US: { flatrate: [{ provider_name: 'Hulu' }] },
    },
  };
  assert.deepEqual(mapProviders(raw), {
    link: 'https://www.themoviedb.org/movie/603-the-matrix/watch?locale=BR',
    assinatura: ['Netflix', 'Max'],
    gratis: ['Pluto TV'],
    aluguel: ['Apple TV'],
    compra: [],
  });
  assert.equal(mapProviders({ results: { US: {} } }), null);
  assert.equal(mapProviders(undefined), null);
  const golpe = mapProviders({ results: { BR: { link: 'https://exemplo.com/watch' } } });
  assert.equal(golpe.link, null);
});

test('details pede vídeos e onde assistir junto e mapeia os dois', async () => {
  const fetchImpl = fakeFetch({
    '/3/movie/603?pt-BR': { body: {
      id: 603, title: 'Matrix', overview: 'Um hacker.',
      videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'vKQi3bBA1y8', official: true, iso_639_1: 'pt' }] },
      'watch/providers': { results: { BR: { flatrate: [{ provider_name: 'Max' }] } } },
    } },
  });
  const movie = await createClient({ key: V3, fetchImpl }).details('603');
  const url = new URL(fetchImpl.calls[0].url);
  assert.equal(url.searchParams.get('append_to_response'), 'images,credits,videos,watch/providers');
  assert.equal(movie.trailer.key, 'vKQi3bBA1y8');
  assert.deepEqual(movie.ondeAssistir.assinatura, ['Max']);
});

test('details troca o id do IMDb pelo do TMDB', async () => {
  const caminhos = [];
  const fetchImpl = async (u) => {
    const url = new URL(u);
    caminhos.push(url.pathname);
    const achou = url.pathname.endsWith('tt0133093');
    const json = url.pathname.includes('/find/')
      ? { movie_results: achou ? [{ id: 603 }] : [] }
      : { id: 603, title: 'Matrix', overview: 'x' };
    return { ok: true, status: 200, json: async () => json };
  };
  const api = createClient({ key: V3, fetchImpl });
  assert.equal((await api.details('tt0133093')).id, '603');
  assert.deepEqual(caminhos, ['/3/find/tt0133093', '/3/movie/603']);
  await assert.rejects(api.details('tt9999999'), { kind: 'not-found' });
});
