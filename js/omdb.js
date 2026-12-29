// Cliente mínimo da OMDb (The Open Movie Database), usado só na busca por título.
// A chave é do visitante e nunca fica no código: veja README.

export const OMDB_BASE = 'https://www.omdbapi.com/';
const OMDB_POR_PAGINA = 10;
const OMDB_MAX_PAGINAS = 100;

export class OmdbError extends Error {
  constructor(message, { kind = 'network' } = {}) {
    super(message);
    this.name = 'OmdbError';
    this.kind = kind; // 'auth' | 'rate-limit' | 'too-many' | 'network' | 'server'
  }
}

/** Só barra o que certamente não é chave; quem decide de verdade é a própria OMDb. */
export function looksLikeOmdbKey(key) {
  return /^[a-z0-9]{6,40}$/i.test(String(key ?? '').trim());
}

export function omdbUrl(params = {}, key = '') {
  const url = new URL(OMDB_BASE);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
  if (key) url.searchParams.set('apikey', String(key).trim());
  return url.toString();
}

/** O pôster fica de fora de propósito: na busca, os cartazes são os desenhados pela casa. */
export function mapOmdbMovie(raw) {
  const ano = /^\d{4}/.exec(String(raw.Year ?? ''));
  return {
    id: String(raw.imdbID),
    title: raw.Title || 'Sem título',
    year: ano ? Number(ano[0]) : null,
    poster: null,
  };
}

export function createOmdbClient({ key, fetchImpl = (...args) => globalThis.fetch(...args), cache = new Map() }) {
  /** Devolve o JSON, ou null quando a OMDb não acha nada. */
  async function pedir(params) {
    const cacheKey = omdbUrl(params); // sem a chave
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    let response;
    try {
      response = await fetchImpl(omdbUrl(params, key));
    } catch {
      throw new OmdbError('Não foi possível falar com a OMDb.');
    }
    let data = null;
    try { data = await response.json(); } catch { /* corpo que não é JSON: tratado abaixo */ }
    const motivo = String(data?.Error ?? '');
    // O limite diário também chega como 401, então o texto vem antes do status.
    if (/limit/i.test(motivo) || response.status === 429) {
      throw new OmdbError('A sua chave da OMDb chegou ao limite de buscas de hoje.', { kind: 'rate-limit' });
    }
    if (response.status === 401) throw new OmdbError('Chave da OMDb recusada.', { kind: 'auth' });
    if (!response.ok || !data) throw new OmdbError(`A OMDb respondeu ${response.status}.`, { kind: 'server' });
    // Erros de busca chegam com status 200 e Response "False".
    if (data.Response === 'False') {
      if (/too many/i.test(motivo)) throw new OmdbError('Título curto demais.', { kind: 'too-many' });
      if (!/not found/i.test(motivo)) throw new OmdbError(`A OMDb respondeu: ${motivo}`, { kind: 'server' });
      data = null;
    }
    cache.set(cacheKey, data);
    return data;
  }

  return {
    async validate() {
      await pedir({ i: 'tt0133093' });
      return true;
    },

    async search(termo, { page = 1 } = {}) {
      const data = await pedir({ s: termo, type: 'movie', page });
      const total = Number(data?.totalResults) || 0;
      return {
        page,
        total,
        totalPages: Math.min(Math.ceil(total / OMDB_POR_PAGINA), OMDB_MAX_PAGINAS),
        movies: (data?.Search ?? []).filter((m) => /^tt\d+$/.test(m?.imdbID ?? '')).map(mapOmdbMovie),
      };
    },
  };
}
