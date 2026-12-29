// Cliente mínimo da API do TMDB (The Movie Database).
// A chave é do visitante e nunca fica no código: veja README.

import { dateRange } from './decades.js';
import { getGenero } from './generos.js';

export const API_BASE = 'https://api.themoviedb.org/3';
export const IMAGE_BASE = 'https://image.tmdb.org/t/p/';

export class TmdbError extends Error {
  constructor(message, { status = 0, kind = 'network' } = {}) {
    super(message);
    this.name = 'TmdbError';
    this.status = status;
    this.kind = kind; // 'auth' | 'not-found' | 'rate-limit' | 'network' | 'server'
  }
}

/** Token de leitura v4 (JWT, começa com "eyJ") vai no cabeçalho; chave v3 vai na URL. */
export function isReadToken(key) {
  const k = String(key ?? '').trim();
  return k.startsWith('eyJ') && k.split('.').length === 3;
}

export function looksLikeKey(key) {
  const k = String(key ?? '').trim();
  return isReadToken(k) || /^[a-f0-9]{32}$/i.test(k);
}

export function buildUrl(path, params = {}, key = '') {
  const url = new URL(API_BASE + path);
  for (const [name, value] of Object.entries(params)) {
    if (value != null && value !== '') url.searchParams.set(name, String(value));
  }
  if (key && !isReadToken(key)) url.searchParams.set('api_key', String(key).trim());
  return url.toString();
}

export function authHeaders(key) {
  const headers = { accept: 'application/json' };
  if (key && isReadToken(key)) headers.authorization = `Bearer ${String(key).trim()}`;
  return headers;
}

/**
 * Filmes mais conhecidos da época: ordena por número de votos, que reflete
 * quanta gente viu o filme, e corta títulos muito obscuros.
 */
export function discoverParams(decade, { year = null, page = 1, language = 'pt-BR', genre = null } = {}) {
  const { from, to } = dateRange(decade, year);
  const params = {
    sort_by: 'vote_count.desc',
    'primary_release_date.gte': from,
    'primary_release_date.lte': to,
    'vote_count.gte': 150,
    include_adult: 'false',
    include_video: 'false',
    language,
    page,
  };
  const genero = getGenero(genre);
  if (genero) params.with_genres = genero.tmdb;
  return params;
}

export function imageUrl(path, size = 'w500') {
  if (!path) return null;
  return `${IMAGE_BASE}${size}${path}`;
}

export function yearOf(date) {
  const match = /^(\d{4})/.exec(String(date ?? ''));
  return match ? Number(match[1]) : null;
}

export function mapMovie(raw) {
  return {
    id: String(raw.id),
    title: raw.title || raw.original_title || 'Sem título',
    originalTitle: raw.original_title || '',
    year: yearOf(raw.release_date),
    overview: (raw.overview || '').trim(),
    poster: raw.poster_path || null,
    backdrop: raw.backdrop_path || null,
    rating: typeof raw.vote_average === 'number' ? Math.round(raw.vote_average * 10) / 10 : null,
    votes: raw.vote_count ?? 0,
  };
}

export function mapDetails(raw) {
  const base = mapMovie(raw);
  const backdrops = (raw.images?.backdrops ?? [])
    .filter((img) => img.file_path)
    .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
    .slice(0, 8)
    .map((img) => img.file_path);
  if (base.backdrop && !backdrops.includes(base.backdrop)) backdrops.unshift(base.backdrop);
  const director = (raw.credits?.crew ?? []).find((p) => p.job === 'Director');
  return {
    ...base,
    tagline: (raw.tagline || '').trim(),
    runtime: raw.runtime || null,
    genres: (raw.genres ?? []).map((g) => g.name),
    director: director?.name ?? null,
    cast: (raw.credits?.cast ?? []).slice(0, 4).map((p) => p.name),
    backdrops,
    trailer: pickTrailer(raw.videos?.results),
    ondeAssistir: mapProviders(raw['watch/providers']),
  };
}

const IDIOMA_TRAILER = { pt: 0, en: 1 };

/**
 * Melhor trailer do YouTube: trailer antes de teaser, oficial antes de não
 * oficial, português antes de inglês. Só a chave do vídeo sai daqui.
 */
export function pickTrailer(videos) {
  const candidatos = (videos ?? []).filter((v) => v?.site === 'YouTube'
    && /^[\w-]{6,20}$/.test(String(v.key ?? ''))
    && (v.type === 'Trailer' || v.type === 'Teaser'));
  if (!candidatos.length) return null;
  const peso = (v) => (v.type === 'Trailer' ? 0 : 100)
    + (v.official ? 0 : 10)
    + (IDIOMA_TRAILER[v.iso_639_1] ?? 2);
  const melhor = [...candidatos].sort((a, b) => peso(a) - peso(b))[0];
  return { key: melhor.key, name: String(melhor.name ?? 'Trailer'), lang: melhor.iso_639_1 ?? null };
}

/**
 * Onde assistir no Brasil, pelos dados da JustWatch que o TMDB repassa.
 * null = sem dados para o país; listas vazias = nenhum serviço oferece agora.
 */
export function mapProviders(raw, pais = 'BR') {
  const dados = raw?.results?.[pais];
  if (!dados) return null;
  const nomes = (lista) => [...new Set((lista ?? [])
    .slice()
    .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99))
    .map((p) => String(p.provider_name ?? '').trim())
    .filter(Boolean))];
  const link = /^https:\/\/www\.themoviedb\.org\/movie\/[\w-]+\/watch(\?[\w=&%-]*)?$/.test(String(dados.link ?? '')) ? dados.link : null;
  return {
    link,
    assinatura: nomes(dados.flatrate),
    gratis: nomes([...(dados.free ?? []), ...(dados.ads ?? [])]),
    aluguel: nomes(dados.rent),
    compra: nomes(dados.buy),
  };
}

/** Resumo curto: corta na frase mais próxima de ~320 caracteres. */
export function shortOverview(text, limit = 320) {
  const t = String(text ?? '').trim();
  if (t.length <= limit) return t;
  const cut = t.slice(0, limit);
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (lastStop > limit * 0.5) return cut.slice(0, lastStop + 1);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

export function createClient({ key, fetchImpl = globalThis.fetch, cache = new Map() }) {
  async function request(path, params) {
    const url = buildUrl(path, params, key);
    const cacheKey = buildUrl(path, params); // sem a chave
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    let response;
    try {
      response = await fetchImpl(url, { headers: authHeaders(key) });
    } catch {
      throw new TmdbError('Não foi possível falar com o TMDB.', { kind: 'network' });
    }
    if (response.status === 401) throw new TmdbError('Chave do TMDB recusada.', { status: 401, kind: 'auth' });
    if (response.status === 404) throw new TmdbError('Filme não encontrado.', { status: 404, kind: 'not-found' });
    if (response.status === 429) throw new TmdbError('Muitas sessões ao mesmo tempo. Tente de novo em instantes.', { status: 429, kind: 'rate-limit' });
    if (!response.ok) throw new TmdbError(`O TMDB respondeu ${response.status}.`, { status: response.status, kind: 'server' });
    let data;
    try {
      data = await response.json();
    } catch {
      // Corpo cortado ou que não é JSON (página de erro de um proxy, por exemplo).
      throw new TmdbError('O TMDB mandou uma resposta ilegível.', { status: response.status, kind: 'server' });
    }
    cache.set(cacheKey, data);
    return data;
  }

  /** Id do IMDb (tt…), que vem da busca na OMDb, vira o id do TMDB. */
  async function idDoTmdb(id) {
    if (!/^tt\d+$/.test(id)) return id;
    const achado = await request(`/find/${id}`, { external_source: 'imdb_id' });
    const filme = achado.movie_results?.[0];
    if (!filme) throw new TmdbError('Filme não encontrado.', { status: 404, kind: 'not-found' });
    return String(filme.id);
  }

  return {
    async validate() {
      await request('/authentication', {});
      return true;
    },

    async discover(decade, { year = null, page = 1, genre = null } = {}) {
      const data = await request('/discover/movie', discoverParams(decade, { year, page, genre }));
      return {
        page: data.page ?? page,
        totalPages: Math.min(data.total_pages ?? 1, 500),
        movies: (data.results ?? []).map(mapMovie),
      };
    },

    async details(idPedido) {
      const id = await idDoTmdb(idPedido);
      const raw = await request(`/movie/${encodeURIComponent(id)}`, {
        language: 'pt-BR',
        append_to_response: 'images,credits,videos,watch/providers',
        include_image_language: 'pt,en,null',
        include_video_language: 'pt,en,null',
      });
      const movie = mapDetails(raw);
      if (!movie.overview) {
        // Sem sinopse em português: usa a original em inglês.
        const en = await request(`/movie/${encodeURIComponent(id)}`, { language: 'en-US' });
        movie.overview = (en.overview || '').trim();
        movie.overviewLang = 'en';
      }
      return movie;
    },
  };
}
