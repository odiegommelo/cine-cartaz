// Arquivo gerado por scripts/empacotar.mjs. Não edite aqui:
// mude os módulos em js/ e rode `npm run empacotar`.
(() => {
  'use strict';
  // ---- decades.js ----
  // Décadas disponíveis na bilheteria e utilitários puros (sem DOM).

  const DECADES = [
    { id: '70', label: 'Anos 70', start: 1970, end: 1979, motto: 'Tubarões, padrinhos e uma galáxia distante' },
    { id: '80', label: 'Anos 80', start: 1980, end: 1989, motto: 'Viagens no tempo e aventuras de bicicleta' },
    { id: '90', label: 'Anos 90', start: 1990, end: 1999, motto: 'Dinossauros, naufrágios e pílulas vermelhas' },
    { id: '00', label: 'Anos 2000', start: 2000, end: 2009, motto: 'Anéis, cidades e cavaleiros das trevas' },
    { id: '10', label: 'Anos 2010', start: 2010, end: 2019, motto: 'Sonhos dentro de sonhos e estradas de fúria' },
  ];

  function getDecade(id) {
    return DECADES.find((d) => d.id === String(id)) ?? null;
  }

  function yearsOf(decade) {
    const years = [];
    for (let y = decade.start; y <= decade.end; y += 1) years.push(y);
    return years;
  }

  /** Intervalo de datas para a consulta: a década inteira ou só um ano dela. */
  function dateRange(decade, year = null) {
    if (year != null) {
      const y = Number(year);
      if (!Number.isInteger(y) || y < decade.start || y > decade.end) {
        throw new RangeError(`O ano ${year} não pertence aos ${decade.label}`);
      }
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    }
    return { from: `${decade.start}-01-01`, to: `${decade.end}-12-31` };
  }

  /**
   * Moeda brasileira em circulação no ano, para o ingresso.
   * Os valores impressos no ingresso são ilustrativos; só a moeda é histórica.
   */
  function currencyFor(year) {
    const y = Number(year);
    if (y < 1986) return { symbol: 'Cr$', name: 'Cruzeiro' };
    if (y < 1989) return { symbol: 'Cz$', name: 'Cruzado' };
    if (y < 1990) return { symbol: 'NCz$', name: 'Cruzado Novo' };
    if (y < 1993) return { symbol: 'Cr$', name: 'Cruzeiro' };
    if (y < 1994) return { symbol: 'CR$', name: 'Cruzeiro Real' };
    return { symbol: 'R$', name: 'Real' };
  }

  /** Hash simples e estável (FNV-1a) para gerar sala, fileira e poltrona. */
  function stableHash(value) {
    let h = 0x811c9dc5;
    const s = String(value);
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
  }

  /** Dados do ingresso de um filme: sempre os mesmos para o mesmo filme. */
  function ticketFor(movie) {
    const h = stableHash(movie.id);
    const rows = 'ABCDEFGHIJKLMN';
    const year = movie.year ?? 1980;
    const currency = currencyFor(year);
    // Valor ilustrativo, só para compor o ingresso.
    const price = 10 + (h % 40);
    return {
      sala: 1 + (h % 4),
      fileira: rows[(h >>> 3) % rows.length],
      poltrona: 1 + ((h >>> 7) % 24),
      sessao: ['14h00', '16h30', '19h00', '21h30'][(h >>> 11) % 4],
      numero: String(h % 1000000).padStart(6, '0'),
      moeda: currency.symbol,
      valor: `${currency.symbol} ${price},00`,
    };
  }

  /** Id da década de um ano (1984 → '80'), ou null fora do período do cinema. */
  function decadaDoAno(ano) {
    const n = Number(ano);
    return DECADES.find((d) => n >= d.start && n <= d.end)?.id ?? null;
  }

  // ---- generos.js ----
  // Gêneros do filtro do saguão. Cada um sabe o id no TMDB e os nomes usados
  // no catálogo de demonstração, para o filtro valer com e sem chave.

  const GENEROS = [
    { slug: 'acao', nome: 'Ação', tmdb: 28 },
    { slug: 'aventura', nome: 'Aventura', tmdb: 12 },
    { slug: 'animacao', nome: 'Animação', tmdb: 16 },
    { slug: 'comedia', nome: 'Comédia', tmdb: 35 },
    { slug: 'crime', nome: 'Crime', tmdb: 80, nomesDemo: ['Crime', 'Noir'] },
    { slug: 'drama', nome: 'Drama', tmdb: 18 },
    { slug: 'familia', nome: 'Família', tmdb: 10751 },
    { slug: 'fantasia', nome: 'Fantasia', tmdb: 14 },
    { slug: 'ficcao', nome: 'Ficção científica', tmdb: 878 },
    { slug: 'musica', nome: 'Música', tmdb: 10402, nomesDemo: ['Musical', 'Música'] },
    { slug: 'romance', nome: 'Romance', tmdb: 10749 },
    { slug: 'suspense', nome: 'Suspense', tmdb: 53 },
    { slug: 'terror', nome: 'Terror', tmdb: 27 },
    { slug: 'guerra', nome: 'Guerra', tmdb: 10752 },
    { slug: 'faroeste', nome: 'Faroeste', tmdb: 37 },
  ];

  function getGenero(slug) {
    return GENEROS.find((g) => g.slug === slug) ?? null;
  }

  function nomesDoGenero(genero) {
    return genero.nomesDemo ?? [genero.nome];
  }

  /** Filmes do catálogo de demonstração que pertencem ao gênero. */
  function filtrarPorGenero(filmes, slug) {
    const genero = getGenero(slug);
    if (!genero) return filmes;
    const nomes = nomesDoGenero(genero);
    return filmes.filter((filme) => (filme.genres ?? []).some((n) => nomes.includes(n)));
  }

  /** Gêneros que têm pelo menos um filme na lista (para não oferecer filtro vazio). */
  function generosPresentes(filmes) {
    return GENEROS.filter((g) => filtrarPorGenero(filmes, g.slug).length > 0);
  }

  // ---- fileira.js ----
  // Minha fileira: filmes guardados no navegador e a maratona montada com eles.
  // Também o sorteio da bilheteria. Nada aqui toca o DOM, para dar para testar.

  const FILEIRA_CHAVE = 'cinecartaz.fileira';
  const FILEIRA_MAX = 12;
  const DURACAO_PADRAO = 110; // minutos, quando o filme não informa
  const ID_VALIDO = /^[\w-]{1,40}$/;

  /** Só o necessário para listar o filme e montar a maratona. */
  function resumoFilme(filme, decada) {
    return {
      id: String(filme.id),
      title: String(filme.title ?? 'Sem título'),
      year: filme.year ?? null,
      decade: decada ?? filme.decade ?? null,
      runtime: filme.runtime ?? null,
    };
  }

  function lerFileira(storage) {
    try {
      const lista = JSON.parse(storage?.getItem(FILEIRA_CHAVE) ?? '[]');
      if (!Array.isArray(lista)) return [];
      return lista
        .filter((f) => f && ID_VALIDO.test(String(f.id)) && typeof f.title === 'string')
        .slice(0, FILEIRA_MAX);
    } catch {
      return [];
    }
  }

  function salvarFileira(storage, lista) {
    try {
      storage?.setItem(FILEIRA_CHAVE, JSON.stringify(lista.slice(0, FILEIRA_MAX)));
      return true;
    } catch {
      return false; // navegador sem armazenamento: vale só nesta visita
    }
  }

  function naFileira(lista, id) {
    return lista.some((f) => f.id === String(id));
  }

  /** Guarda ou tira o filme. Devolve uma lista nova; a fileira tem lugar para 12. */
  function alternarNaFileira(lista, resumo) {
    if (naFileira(lista, resumo.id)) return lista.filter((f) => f.id !== resumo.id);
    if (lista.length >= FILEIRA_MAX) return lista;
    return [...lista, resumo];
  }

  function removerDaFileira(lista, id) {
    return lista.filter((f) => f.id !== String(id));
  }

  /** 19h05, 00h40: o relógio dá a volta depois da meia-noite. */
  function formatarHora(minutos) {
    const m = ((Math.round(minutos) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
  }

  function formatarDuracao(minutos) {
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    if (!h) return `${m} min`;
    return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
  }

  /**
   * Sessões em sequência, com intervalo entre um filme e outro.
   * Começa às 19h por padrão, como uma soirée.
   */
  function programarMaratona(filmes, { inicio = 19 * 60, intervalo = 15 } = {}) {
    let relogio = inicio;
    const sessoes = filmes.map((filme) => {
      const duracao = filme.runtime || DURACAO_PADRAO;
      const sessao = {
        ...filme,
        duracao,
        estimada: !filme.runtime,
        comeca: formatarHora(relogio),
        termina: formatarHora(relogio + duracao),
      };
      relogio += duracao + intervalo;
      return sessao;
    });
    const fim = sessoes.length ? relogio - intervalo : inicio;
    return {
      sessoes,
      totalMinutos: fim - inicio,
      comeca: formatarHora(inicio),
      termina: formatarHora(fim),
      viraNoite: fim >= 1440,
    };
  }

  function hashMaratona(ids) {
    const validos = ids.map(String).filter((id) => ID_VALIDO.test(id)).slice(0, FILEIRA_MAX);
    return validos.length ? `#/maratona/${validos.join(',')}` : '#/fileira';
  }

  /** Um item ao acaso; rng é injetável para os testes. */
  function sortear(lista, rng = Math.random) {
    if (!lista?.length) return null;
    const i = Math.min(lista.length - 1, Math.floor(rng() * lista.length));
    return lista[i];
  }

  // ---- routes.js ----
  // Rotas por hash:
  // #/ · #/decada/80 · #/decada/80/ano/1984 · #/decada/80/genero/terror
  // #/decada/80/filme/603 · #/fileira · #/maratona/603,demo-80-1
  // #/busca · #/busca/matrix · #/busca/matrix/filme/tt0133093





  const TERMO_MAX = 80;

  function parseRoute(hash) {
    const clean = String(hash ?? '').replace(/^#\/?/, '').replace(/\/+$/, '');
    if (!clean) return { view: 'fachada' };
    let parts;
    try {
      parts = clean.split('/').map(decodeURIComponent);
    } catch {
      return { view: 'fachada' };
    }

    if (parts[0] === 'fileira' && parts.length === 1) return { view: 'fileira' };
    if (parts[0] === 'maratona' && parts.length === 2) {
      const ids = [...new Set(parts[1].split(','))].filter((id) => ID_VALIDO.test(id)).slice(0, FILEIRA_MAX);
      return ids.length ? { view: 'maratona', ids } : { view: 'fileira' };
    }

    if (parts[0] === 'busca') {
      const busca = (parts[1] ?? '').trim().slice(0, TERMO_MAX);
      if (busca && parts[2] === 'filme' && ID_VALIDO.test(parts[3] ?? '')) {
        return { view: 'sala', decade: null, year: null, genre: null, movie: parts[3], busca };
      }
      return { view: 'busca', busca };
    }

    const decada = getDecade(parts[1]);
    if (parts[0] !== 'decada' || !decada) return { view: 'fachada' };

    const route = { view: 'saguao', decade: parts[1], year: null, genre: null, movie: null };
    for (let i = 2; i < parts.length; i += 2) {
      const key = parts[i];
      const value = parts[i + 1];
      if (value == null) break;
      // Ano fora da década (#/decada/80/ano/1955) é ignorado: a rota fica na década inteira.
      if (key === 'ano' && /^\d{4}$/.test(value)) {
        const ano = Number(value);
        if (ano >= decada.start && ano <= decada.end) route.year = ano;
      }
      if (key === 'genero' && getGenero(value)) route.genre = value;
      if (key === 'filme' && ID_VALIDO.test(value)) route.movie = value;
    }
    if (route.movie) route.view = 'sala';
    return route;
  }

  function buildHash({ decade, year = null, genre = null, movie = null } = {}) {
    if (!decade) return '#/';
    let hash = `#/decada/${decade}`;
    if (year) hash += `/ano/${year}`;
    if (genre) hash += `/genero/${genre}`;
    if (movie) hash += `/filme/${encodeURIComponent(movie)}`;
    return hash;
  }

  function hashBusca(termo = '', movie = null) {
    const t = String(termo).trim().slice(0, TERMO_MAX);
    if (!t) return '#/busca';
    return `#/busca/${encodeURIComponent(t)}${movie ? `/filme/${encodeURIComponent(movie)}` : ''}`;
  }

  // ---- tmdb.js ----
  // Cliente mínimo da API do TMDB (The Movie Database).
  // A chave é do visitante e nunca fica no código: veja README.




  const API_BASE = 'https://api.themoviedb.org/3';
  const IMAGE_BASE = 'https://image.tmdb.org/t/p/';

  class TmdbError extends Error {
    constructor(message, { status = 0, kind = 'network' } = {}) {
      super(message);
      this.name = 'TmdbError';
      this.status = status;
      this.kind = kind; // 'auth' | 'not-found' | 'rate-limit' | 'network' | 'server'
    }
  }

  /** Token de leitura v4 (JWT, começa com "eyJ") vai no cabeçalho; chave v3 vai na URL. */
  function isReadToken(key) {
    const k = String(key ?? '').trim();
    return k.startsWith('eyJ') && k.split('.').length === 3;
  }

  function looksLikeKey(key) {
    const k = String(key ?? '').trim();
    return isReadToken(k) || /^[a-f0-9]{32}$/i.test(k);
  }

  function buildUrl(path, params = {}, key = '') {
    const url = new URL(API_BASE + path);
    for (const [name, value] of Object.entries(params)) {
      if (value != null && value !== '') url.searchParams.set(name, String(value));
    }
    if (key && !isReadToken(key)) url.searchParams.set('api_key', String(key).trim());
    return url.toString();
  }

  function authHeaders(key) {
    const headers = { accept: 'application/json' };
    if (key && isReadToken(key)) headers.authorization = `Bearer ${String(key).trim()}`;
    return headers;
  }

  /**
   * Filmes mais conhecidos da época: ordena por número de votos, que reflete
   * quanta gente viu o filme, e corta títulos muito obscuros.
   */
  function discoverParams(decade, { year = null, page = 1, language = 'pt-BR', genre = null } = {}) {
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

  function imageUrl(path, size = 'w500') {
    if (!path) return null;
    return `${IMAGE_BASE}${size}${path}`;
  }

  function yearOf(date) {
    const match = /^(\d{4})/.exec(String(date ?? ''));
    return match ? Number(match[1]) : null;
  }

  function mapMovie(raw) {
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

  function mapDetails(raw) {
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
  function pickTrailer(videos) {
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
  function mapProviders(raw, pais = 'BR') {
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
  function shortOverview(text, limit = 320) {
    const t = String(text ?? '').trim();
    if (t.length <= limit) return t;
    const cut = t.slice(0, limit);
    const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    if (lastStop > limit * 0.5) return cut.slice(0, lastStop + 1);
    return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
  }

  function createClient({ key, fetchImpl = globalThis.fetch, cache = new Map() }) {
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

  // ---- omdb.js ----
  // Cliente mínimo da OMDb (The Open Movie Database), usado só na busca por título.
  // A chave é do visitante e nunca fica no código: veja README.

  const OMDB_BASE = 'https://www.omdbapi.com/';
  const OMDB_POR_PAGINA = 10;
  const OMDB_MAX_PAGINAS = 100;

  class OmdbError extends Error {
    constructor(message, { kind = 'network' } = {}) {
      super(message);
      this.name = 'OmdbError';
      this.kind = kind; // 'auth' | 'rate-limit' | 'too-many' | 'network' | 'server'
    }
  }

  /** Só barra o que certamente não é chave; quem decide de verdade é a própria OMDb. */
  function looksLikeOmdbKey(key) {
    return /^[a-z0-9]{6,40}$/i.test(String(key ?? '').trim());
  }

  function omdbUrl(params = {}, key = '') {
    const url = new URL(OMDB_BASE);
    for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));
    if (key) url.searchParams.set('apikey', String(key).trim());
    return url.toString();
  }

  /** O pôster fica de fora de propósito: na busca, os cartazes são os desenhados pela casa. */
  function mapOmdbMovie(raw) {
    const ano = /^\d{4}/.exec(String(raw.Year ?? ''));
    return {
      id: String(raw.imdbID),
      title: raw.Title || 'Sem título',
      year: ano ? Number(ano[0]) : null,
      poster: null,
    };
  }

  function createOmdbClient({ key, fetchImpl = (...args) => globalThis.fetch(...args), cache = new Map() }) {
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

  // ---- demo-catalog.js ----
  // Catálogo da sessão de demonstração, usado quando o visitante não tem chave do TMDB.
  // Títulos e dados públicos; as sinopses foram escritas para este projeto.
  // As cores compõem os cartazes tipográficos desenhados em CSS (sem imagens).

  const f = (decade, n, title, originalTitle, year, director, runtime, genres, palette, overview) => ({
    id: `demo-${decade}-${n}`,
    decade,
    title,
    originalTitle,
    year,
    director,
    runtime,
    genres,
    palette, // [fundo, tinta, destaque]
    overview,
    rating: null,
    poster: null,
    backdrops: [],
    demo: true,
  });

  const DEMO_CATALOG = [
    f('70', 1, 'O Poderoso Chefão', 'The Godfather', 1972, 'Francis Ford Coppola', 175, ['Drama', 'Crime'], ['#1a1210', '#e9dcc4', '#9b1c1c'],
      'Um patriarca da máfia nova-iorquina tenta passar o comando da família adiante, e o filho que queria distância dos negócios acaba no centro deles.'),
    f('70', 2, 'Tubarão', 'Jaws', 1975, 'Steven Spielberg', 124, ['Suspense', 'Aventura'], ['#0d3b52', '#f4efe3', '#d1402a'],
      'Em plena temporada de verão, um tubarão-branco ataca banhistas numa ilha turística. O chefe de polícia, um biólogo e um pescador saem ao mar para caçá-lo.'),
    f('70', 3, 'Guerra nas Estrelas', 'Star Wars', 1977, 'George Lucas', 121, ['Ficção científica', 'Aventura'], ['#08090f', '#f2d64b', '#5ab1e8'],
      'Um rapaz de um planeta deserto se junta a um velho cavaleiro, um contrabandista e dois robôs para resgatar uma princesa e enfrentar um império.'),
    f('70', 4, 'Rocky, um Lutador', 'Rocky', 1976, 'John G. Avildsen', 120, ['Drama', 'Esporte'], ['#5b1a14', '#f1e6d0', '#e2b33a'],
      'Um boxeador de bairro da Filadélfia ganha, por acaso, a chance de lutar pelo título mundial e treina para pelo menos chegar de pé ao último round.'),
    f('70', 5, 'Taxi Driver', 'Taxi Driver', 1976, 'Martin Scorsese', 114, ['Drama', 'Crime'], ['#141414', '#f0c419', '#c7372f'],
      'Um ex-fuzileiro com insônia dirige táxi pelas madrugadas de Nova York e, cada vez mais isolado, decide que precisa fazer algo a respeito da cidade.'),
    f('70', 6, 'Alien, o 8º Passageiro', 'Alien', 1979, 'Ridley Scott', 117, ['Terror', 'Ficção científica'], ['#0b1410', '#cfe3d6', '#6fae7f'],
      'A tripulação de um cargueiro espacial atende a um sinal num planeta desconhecido e volta a bordo com uma criatura que caça um por um.'),
    f('70', 7, 'Os Embalos de Sábado à Noite', 'Saturday Night Fever', 1977, 'John Badham', 118, ['Drama', 'Musical'], ['#2a0f3d', '#fbe6f2', '#f15aa5'],
      'Um balconista do Brooklyn vive a semana esperando o sábado, quando reina na pista de dança e sonha com uma vida maior do que a do bairro.'),
    f('70', 8, 'Apocalypse Now', 'Apocalypse Now', 1979, 'Francis Ford Coppola', 147, ['Guerra', 'Drama'], ['#3a1407', '#f6d9a8', '#ff7a1a'],
      'Na Guerra do Vietnã, um capitão sobe um rio rumo ao Camboja com a missão de encontrar e eliminar um coronel que criou o próprio reino na selva.'),

    f('80', 1, 'De Volta para o Futuro', 'Back to the Future', 1985, 'Robert Zemeckis', 116, ['Aventura', 'Comédia'], ['#1a1a2e', '#ffd23f', '#ff5e1f'],
      'Um adolescente viaja trinta anos no passado num carro inventado pelo amigo cientista e atrapalha, sem querer, o encontro dos próprios pais.'),
    f('80', 2, 'E.T. – O Extraterrestre', 'E.T. the Extra-Terrestrial', 1982, 'Steven Spielberg', 115, ['Família', 'Ficção científica'], ['#101a3a', '#f7ecd2', '#8fd16a'],
      'Um menino esconde em casa um extraterrestre deixado para trás na Terra e, com os irmãos, tenta ajudá-lo a voltar para casa antes que o governo o encontre.'),
    f('80', 3, 'Os Caçadores da Arca Perdida', 'Raiders of the Lost Ark', 1981, 'Steven Spielberg', 115, ['Aventura', 'Ação'], ['#4a2a12', '#f5e2b8', '#d8452b'],
      'Um professor de arqueologia com chapéu e chicote corre o mundo para achar a Arca da Aliança antes de um grupo de nazistas.'),
    f('80', 4, 'O Iluminado', 'The Shining', 1980, 'Stanley Kubrick', 144, ['Terror'], ['#e9e1cf', '#7a0e0e', '#1d1d1d'],
      'Um escritor aceita cuidar de um hotel isolado nas montanhas durante o inverno, com a esposa e o filho, e o lugar começa a mexer com a cabeça dele.'),
    f('80', 5, 'Os Goonies', 'The Goonies', 1985, 'Richard Donner', 114, ['Aventura', 'Família'], ['#20323a', '#f8e4b1', '#e8762c'],
      'Para salvar o bairro da demolição, um grupo de amigos segue o mapa de um tesouro pirata por túneis cheios de armadilhas, com uma família de bandidos atrás.'),
    f('80', 6, 'Blade Runner, o Caçador de Androides', 'Blade Runner', 1982, 'Ridley Scott', 117, ['Ficção científica', 'Noir'], ['#0a0f1f', '#ffb0a0', '#28c7d9'],
      'Numa Los Angeles chuvosa de 2019, um policial é chamado de volta para caçar androides fugitivos que só querem mais tempo de vida.'),
    f('80', 7, 'Curtindo a Vida Adoidado', "Ferris Bueller's Day Off", 1986, 'John Hughes', 103, ['Comédia'], ['#f2e3c6', '#14213d', '#e63946'],
      'Um estudante finge estar doente, convence o melhor amigo e a namorada a matar aula e passa o dia aprontando por Chicago, com o diretor da escola na cola.'),
    f('80', 8, 'Uma Cilada para Roger Rabbit', 'Who Framed Roger Rabbit', 1988, 'Robert Zemeckis', 104, ['Comédia', 'Animação'], ['#1c2a1a', '#f9e9a6', '#e2382f'],
      'Um detetive que não suporta desenhos animados precisa provar a inocência de um coelho de cartoon acusado de assassinato em Hollywood.'),

    f('90', 1, 'Pulp Fiction: Tempo de Violência', 'Pulp Fiction', 1994, 'Quentin Tarantino', 154, ['Crime'], ['#f4c430', '#1a1a1a', '#b5121b'],
      'Dois matadores, um boxeador, a esposa de um gângster e um casal de assaltantes se cruzam em histórias contadas fora de ordem em Los Angeles.'),
    f('90', 2, 'Jurassic Park: O Parque dos Dinossauros', 'Jurassic Park', 1993, 'Steven Spielberg', 127, ['Aventura', 'Ficção científica'], ['#14261a', '#f2e8cf', '#d1462f'],
      'Um milionário convida cientistas para conhecer seu parque de dinossauros clonados numa ilha. Uma tempestade e uma sabotagem soltam os animais.'),
    f('90', 3, 'Titanic', 'Titanic', 1997, 'James Cameron', 194, ['Drama', 'Romance'], ['#0e2235', '#f3ead8', '#c9a15a'],
      'Na viagem inaugural do navio, uma jovem da primeira classe e um artista sem dinheiro se apaixonam poucos dias antes do encontro com o iceberg.'),
    f('90', 4, 'Matrix', 'The Matrix', 1999, 'Lana e Lilly Wachowski', 136, ['Ficção científica', 'Ação'], ['#050c07', '#9cf5a8', '#2fd55a'],
      'Um programador descobre que o mundo em que vive é uma simulação e é recrutado por rebeldes para lutar contra as máquinas que a controlam.'),
    f('90', 5, 'O Rei Leão', 'The Lion King', 1994, 'Roger Allers e Rob Minkoff', 88, ['Animação', 'Família'], ['#7a2e0b', '#ffe3a3', '#ffb21a'],
      'Um filhote de leão foge depois da morte do pai, armada pelo tio, e cresce longe de casa até entender que precisa voltar e assumir seu lugar.'),
    f('90', 6, 'Forrest Gump: O Contador de Histórias', 'Forrest Gump', 1994, 'Robert Zemeckis', 142, ['Drama', 'Comédia'], ['#dfe9ef', '#20364a', '#c8553d'],
      'Sentado num ponto de ônibus, um homem simples conta como passou, sem perceber, pelos grandes momentos da história americana.'),
    f('90', 7, 'Central do Brasil', 'Central do Brasil', 1998, 'Walter Salles', 113, ['Drama'], ['#c9692c', '#fff1d6', '#23395b'],
      'Uma ex-professora que escreve cartas para analfabetos na estação Central acaba atravessando o sertão com um menino em busca do pai dele.'),
    f('90', 8, 'Toy Story', 'Toy Story', 1995, 'John Lasseter', 81, ['Animação', 'Família'], ['#2b6cb0', '#fff8e1', '#f6c90e'],
      'O caubói favorito de um menino sente o lugar ameaçado com a chegada de um patrulheiro espacial de brinquedo, e os dois se perdem longe de casa.'),

    f('00', 1, 'Cidade de Deus', 'Cidade de Deus', 2002, 'Fernando Meirelles', 130, ['Crime', 'Drama'], ['#e5a43a', '#1b120b', '#b8331e'],
      'Um garoto que sonha ser fotógrafo cresce numa favela do Rio entre os anos 60 e 80 e registra a ascensão do tráfico ao redor dele.'),
    f('00', 2, 'O Senhor dos Anéis: A Sociedade do Anel', 'The Lord of the Rings: The Fellowship of the Ring', 2001, 'Peter Jackson', 178, ['Fantasia', 'Aventura'], ['#1d1a12', '#efdcae', '#c9a15a'],
      'Um hobbit recebe um anel de poder e parte com oito companheiros numa jornada para destruí-lo antes que seu verdadeiro dono o recupere.'),
    f('00', 3, 'A Viagem de Chihiro', 'Sen to Chihiro no Kamikakushi', 2001, 'Hayao Miyazaki', 125, ['Animação', 'Fantasia'], ['#b5372a', '#fdf1dc', '#2f7a78'],
      'Numa mudança de cidade, uma menina entra num mundo de espíritos onde os pais viram porcos e ela precisa trabalhar numa casa de banhos para salvá-los.'),
    f('00', 4, 'Batman: O Cavaleiro das Trevas', 'The Dark Knight', 2008, 'Christopher Nolan', 152, ['Ação', 'Crime'], ['#0c0f14', '#d9dde3', '#3a7bd5'],
      'Batman, um promotor e um tenente da polícia tentam limpar Gotham, até que um criminoso que só quer ver o caos os força a escolhas impossíveis.'),
    f('00', 5, 'Procurando Nemo', 'Finding Nemo', 2003, 'Andrew Stanton', 100, ['Animação', 'Família'], ['#0f5b8a', '#fff4e0', '#ff7b2c'],
      'Um peixe-palhaço medroso atravessa o oceano, com uma amiga de memória curta, para resgatar o filho levado para o aquário de um dentista.'),
    f('00', 6, 'Tropa de Elite', 'Tropa de Elite', 2007, 'José Padilha', 115, ['Ação', 'Drama'], ['#1d2116', '#e8e2c8', '#a8331f'],
      'Em 1997, às vésperas da visita do Papa ao Rio, um capitão do BOPE procura um substituto entre dois policiais novatos.'),
    f('00', 7, 'Shrek', 'Shrek', 2001, 'Andrew Adamson e Vicky Jenson', 90, ['Animação', 'Comédia'], ['#5c7a1f', '#fbf3d0', '#7a3b8f'],
      'Um ogro que só quer sossego no pântano aceita resgatar uma princesa para um lorde mesquinho e descobre que ela também guarda um segredo.'),
    f('00', 8, 'Piratas do Caribe: A Maldição do Pérola Negra', 'Pirates of the Caribbean: The Curse of the Black Pearl', 2003, 'Gore Verbinski', 143, ['Aventura', 'Fantasia'], ['#14201f', '#ead9b4', '#c0392b'],
      'Um ferreiro se alia a um capitão pirata excêntrico para resgatar a filha do governador, sequestrada por uma tripulação amaldiçoada.'),

    f('10', 1, 'A Origem', 'Inception', 2010, 'Christopher Nolan', 148, ['Ficção científica', 'Ação'], ['#1b2630', '#e8eef2', '#d98e3a'],
      'Um ladrão que rouba segredos dentro dos sonhos recebe a missão contrária: plantar uma ideia na mente de um herdeiro, camadas de sonho abaixo.'),
    f('10', 2, 'Mad Max: Estrada da Fúria', 'Mad Max: Fury Road', 2015, 'George Miller', 120, ['Ação', 'Ficção científica'], ['#c4561b', '#1a0d05', '#f4d35e'],
      'Num deserto pós-apocalíptico, uma guerreira foge de um tirano com as esposas dele, e um andarilho capturado acaba entrando na perseguição.'),
    f('10', 3, 'Divertida Mente', 'Inside Out', 2015, 'Pete Docter', 95, ['Animação', 'Família'], ['#2a1f5c', '#fff3c4', '#ffcc3d'],
      'Dentro da cabeça de uma menina de onze anos, Alegria e Tristeza se perdem pelos cantos da memória durante a mudança da família para outra cidade.'),
    f('10', 4, 'Parasita', 'Gisaengchung', 2019, 'Bong Joon-ho', 132, ['Suspense', 'Drama'], ['#25302a', '#f1ede4', '#8e8e3c'],
      'Uma família pobre se infiltra, um a um, na casa de uma família rica como empregados, até que um segredo guardado no porão muda tudo.'),
    f('10', 5, 'Vingadores: Ultimato', 'Avengers: Endgame', 2019, 'Anthony e Joe Russo', 181, ['Ação', 'Aventura'], ['#1a1033', '#f6e7c1', '#b23a48'],
      'Depois de perder metade do universo, os heróis que restaram arriscam uma última tentativa de desfazer o estrago.'),
    f('10', 6, 'Bacurau', 'Bacurau', 2019, 'Kleber Mendonça Filho e Juliano Dornelles', 131, ['Suspense', 'Faroeste'], ['#d98a2b', '#1e130a', '#6b1d14'],
      'Um povoado do sertão some do mapa, literalmente, e os moradores percebem que estão sendo caçados por estrangeiros.'),
    f('10', 7, 'Coringa', 'Joker', 2019, 'Todd Phillips', 122, ['Drama', 'Crime'], ['#2f3b2a', '#f2e2c4', '#c8402c'],
      'Em Gotham, em 1981, um comediante fracassado e ignorado por todos vai perdendo o chão até virar símbolo de uma cidade em revolta.'),
    f('10', 8, 'Que Horas Ela Volta?', 'Que Horas Ela Volta?', 2015, 'Anna Muylaert', 112, ['Drama', 'Comédia'], ['#e7d3b0', '#1f2a36', '#2a7f62'],
      'Uma empregada que mora há anos na casa dos patrões em São Paulo recebe a filha que deixou em Pernambuco, e a garota não aceita as regras da casa.'),
  ];

  function demoMoviesFor(decadeId, year = null) {
    return DEMO_CATALOG.filter((m) => m.decade === decadeId && (year == null || m.year === Number(year)));
  }

  const semAcento = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

  /** Busca por título na demonstração, em português ou no original, sem ligar para acentos. */
  function buscarNaDemo(termo) {
    const t = semAcento(String(termo ?? '').trim());
    if (!t) return [];
    return DEMO_CATALOG.filter((m) => semAcento(m.title).includes(t) || semAcento(m.originalTitle).includes(t));
  }

  function demoMovie(id) {
    return DEMO_CATALOG.find((m) => m.id === id) ?? null;
  }

  // ---- app.js ----
  // Cine Cartaz · cola tudo: rotas, cenas, chave do TMDB e projeção.









  const KEY_STORAGE = 'cinecartaz.tmdb';
  const OMDB_STORAGE = 'cinecartaz.omdb';
  const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const cenas = {
    fachada: $('#fachada'),
    saguao: $('#saguao'),
    sala: $('#sala'),
    fileira: $('#fileira'),
    busca: $('#busca'),
  };

  const estado = {
    chave: lerChave(KEY_STORAGE),
    cliente: null,
    chaveOmdb: lerChave(OMDB_STORAGE),
    clienteOmdb: null,
    buscaChave: null, // "matrix|api" do que está na parede da busca
    pedidoBusca: 0,
    cena: null,
    trocaCena: 0, // só a troca de cena mais recente termina a transição
    saguaoChave: null, // "80|1984" do que está na parede
    pagina: 1,
    totalPaginas: 1,
    slideshow: null,
    pedido: 0,
    pedidoSala: 0, // só a sessão pedida por último chega à tela
    fileira: [],
    filmeNaSala: null,
    voltandoDe: null, // id do filme da sala de onde se voltou, para devolver o foco ao cartaz
  };
  estado.fileira = lerFileira(armazenamento());

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                           */
  /* ------------------------------------------------------------------ */

  function armazenamento() {
    try { return window.localStorage; } catch { return null; }
  }

  function lerChave(nome) {
    try { return localStorage.getItem(nome) || ''; } catch { return ''; }
  }

  function gravarChave(nome, valor) {
    try {
      if (valor) localStorage.setItem(nome, valor);
      else localStorage.removeItem(nome);
    } catch { /* navegador sem armazenamento: vale só nesta visita */ }
  }

  function salvarChaveOmdb(valor) {
    gravarChave(OMDB_STORAGE, valor);
    estado.chaveOmdb = valor;
    estado.clienteOmdb = null;
    estado.buscaChave = null;
    atualizarRotulosChave();
  }

  function salvarChave(valor) {
    gravarChave(KEY_STORAGE, valor);
    estado.chave = valor;
    estado.cliente = null;
    estado.saguaoChave = null;
    atualizarRotulosChave();
  }

  function cliente() {
    if (!estado.chave) return null;
    if (!estado.cliente) estado.cliente = createClient({ key: estado.chave });
    return estado.cliente;
  }

  function el(tag, attrs = {}, ...filhos) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style') node.style.cssText = v;
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat(Infinity)) if (f != null) node.append(f);
    return node;
  }

  function icone(id) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  }

  function esperar(ms) {
    return new Promise((r) => setTimeout(r, reduzMovimento.matches ? 0 : ms));
  }

  function duracao(min) {
    if (!min) return null;
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
  }

  /* Letreiro de letras trocáveis: cada letra cai no trilho com leve desalinho. */
  function letreiro(alvo, texto) {
    alvo.replaceChildren();
    [...texto].forEach((ch, i) => {
      const h = stableHash(`${texto}-${i}`);
      const giro = ((h % 7) - 3) * 0.45;
      const desvio = ((h >>> 4) % 3) - 1;
      const span = el('span', {
        class: ch === ' ' ? 'letra letra--espaco' : 'letra',
        style: `--giro:${giro}deg;--desvio:${desvio}px;--atraso:${i * 38}ms`,
      });
      span.textContent = ch === ' ' ? ' ' : ch;
      alvo.append(span);
    });
  }

  /* Fileiras de lâmpadas: a quantidade acompanha a largura da moldura. */
  function lampadas(alvo) {
    const montar = () => {
      const porLado = Math.max(8, Math.floor(alvo.clientWidth / 19));
      if (alvo.dataset.qtd === String(porLado)) return;
      alvo.dataset.qtd = String(porLado);
      const fila = () => el('div', { class: 'lampadas-fila' }, Array.from({ length: porLado }, () => el('span', { class: 'lampada' })));
      alvo.replaceChildren(fila(), el('div'), fila());
    };
    montar();
    if ('ResizeObserver' in window) new ResizeObserver(montar).observe(alvo);
  }

  function atualizarRotulosChave() {
    const ligada = Boolean(estado.chave);
    for (const r of $$('[data-rotulo-chave]')) r.textContent = ligada ? 'Chave do TMDB ligada' : 'Usar minha chave';
    for (const b of $$('.placa-latao[data-abrir-chave]')) b.toggleAttribute('data-ligada', ligada);
    $('[data-esquecer-chave]').hidden = !ligada;
    const omdbLigada = Boolean(estado.chaveOmdb);
    $('[data-rotulo-omdb]').textContent = omdbLigada ? 'Chave da OMDb ligada' : 'Usar chave da OMDb';
    $('.placa-latao[data-abrir-omdb]').toggleAttribute('data-ligada', omdbLigada);
    $('[data-esquecer-omdb]').hidden = !omdbLigada;
  }

  /* ------------------------------------------------------------------ */
  /* Troca de cena                                                        */
  /* ------------------------------------------------------------------ */

  /**
   * Fecha a cortina, troca a cena e abre de novo. Devolve false quando outra troca
   * começou no meio do caminho: aí quem chamou deixa a cena para a troca mais nova.
   */
  async function trocarCena(nome, preparar) {
    const vez = ++estado.trocaCena;
    const vigente = () => vez === estado.trocaCena;
    const anterior = estado.cena;
    // Se uma troca anterior deixou a cortina fechando, esta troca é quem a abre.
    const cortinaFechando = document.body.classList.contains('fechando');
    const comCortina = !reduzMovimento.matches && (cortinaFechando || (anterior && anterior !== nome));
    if (comCortina) {
      document.body.classList.add('fechando');
      await esperar(560);
      if (!vigente()) return false;
    }
    for (const [n, sec] of Object.entries(cenas)) sec.hidden = n !== nome;
    document.body.dataset.cena = nome;
    estado.cena = nome;
    if (nome !== 'sala') pararSlideshow();
    await preparar?.();
    if (!vigente()) return false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (comCortina) {
      await esperar(80);
      if (!vigente()) return false;
      document.body.classList.remove('fechando');
    }
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Fachada                                                              */
  /* ------------------------------------------------------------------ */

  function montarFachada() {
    lampadas($('.marquise-lampadas'));
    for (const linha of $$('[data-letreiro]')) letreiro(linha, linha.dataset.letreiro);

    const lista = $('.ingressos');
    lista.replaceChildren(...DECADES.map((d, i) => {
      const numero = d.id === '00' ? '00' : d.id;
      // Sem aria-label: o nome do link é o próprio texto visível ("anos 80, 1980–1989"),
      // como pede a WCAG 2.5.3. Número de série e lema são enfeite.
      const link = el('a', {
        class: 'ingresso',
        href: buildHash({ decade: d.id }),
        style: `--i:${i}`,
      },
      el('span', { class: 'ingresso-topo', text: 'Entrada', 'aria-hidden': 'true' }),
      el('span', { class: 'ingresso-decada' }, el('small', { text: 'anos' }), ' ', el('b', { text: numero })),
      el('span', { class: 'sr', text: ', ' }),
      el('span', { class: 'ingresso-anos', text: `${d.start}–${d.end}` }),
      el('span', { class: 'ingresso-canhoto', 'aria-hidden': 'true' },
        `Nº ${String(d.start * 7).padStart(6, '0')}`,
        el('span', { class: 'ingresso-lema', text: d.motto })));
      link.addEventListener('click', rasgarIngresso);
      return el('li', {}, link);
    }));
  }

  function rasgarIngresso(evento) {
    if (reduzMovimento.matches || evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
    evento.preventDefault();
    const link = evento.currentTarget;
    link.classList.add('rasgado');
    setTimeout(() => {
      location.hash = link.getAttribute('href');
      link.classList.remove('rasgado');
    }, 480);
  }

  /* ------------------------------------------------------------------ */
  /* Saguão                                                               */
  /* ------------------------------------------------------------------ */

  async function mostrarSaguao(route) {
    const decada = getDecade(route.decade);
    const genero = getGenero(route.genre);
    const chaveSaguao = `${decada.id}|${route.year ?? ''}|${route.genre ?? ''}|${estado.chave ? 'api' : 'demo'}`;
    const jaMontado = estado.saguaoChave === chaveSaguao;

    const trocou = await trocarCena('saguao', async () => {
      if (jaMontado) return;
      estado.saguaoChave = chaveSaguao;
      const periodo = route.year ? `${decada.label} · ${route.year}` : `${decada.label} · ${decada.start}–${decada.end}`;
      const titulo = genero ? `${periodo} · ${genero.nome}` : periodo;
      $('[data-titulo-texto]').textContent = `Em cartaz: ${titulo}`;
      letreiro($('[data-titulo-letreiro]'), titulo.toUpperCase());
      $('[data-lema]').textContent = decada.motto;
      document.title = `${decada.label} · Cine Cartaz`;
      montarTira(decada, route.year, route.genre);
      montarGeneros(decada, route.year, route.genre);
      $('[data-aviso-demo]').hidden = Boolean(estado.chave);
      await carregarCartazes(decada, route.year, 1, route.genre);
    });
    if (!trocou) return;

    if (!jaMontado) $('#titulo-saguao').focus({ preventScroll: true });
    else if (estado.voltandoDe) {
      const alvo = $(`[data-filme-id="${CSS.escape(estado.voltandoDe)}"]`, cenas.saguao);
      alvo?.focus({ preventScroll: false });
      alvo?.scrollIntoView({ block: 'center' });
    }
    estado.voltandoDe = null;
  }

  function montarTira(decada, anoAtual, genero) {
    const itens = [{ rotulo: 'Todos', hash: buildHash({ decade: decada.id, genre: genero }), atual: !anoAtual }]
      .concat(yearsOf(decada).map((y) => ({ rotulo: String(y), hash: buildHash({ decade: decada.id, year: y, genre: genero }), atual: y === anoAtual })));
    $('[data-anos]').replaceChildren(...itens.map((it) => el('li', {},
      el('a', { href: it.hash, 'aria-current': it.atual ? 'page' : null, text: it.rotulo }))));
    $('[data-anos] [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  /* Gêneros: com a chave, todos; na demonstração, só os que têm filme na década. */
  function montarGeneros(decada, ano, generoAtual) {
    const disponiveis = estado.chave ? GENEROS : generosPresentes(demoMoviesFor(decada.id));
    const itens = [{ rotulo: 'Todos os gêneros', hash: buildHash({ decade: decada.id, year: ano }), atual: !generoAtual }]
      .concat(disponiveis.map((g) => ({
        rotulo: g.nome,
        hash: buildHash({ decade: decada.id, year: ano, genre: g.slug }),
        atual: g.slug === generoAtual,
      })));
    $('[data-generos]').replaceChildren(...itens.map((it) => el('li', {},
      el('a', { href: it.hash, 'aria-current': it.atual ? 'page' : null, text: it.rotulo }))));
  }

  function mostrarEstado(conteudo) {
    $('[data-estado]').replaceChildren(...(conteudo ? [conteudo] : []));
  }

  function caixaEstado(titulo, texto, acao) {
    return el('div', { class: 'estado-caixa' },
      el('p', { class: 'estado-titulo', text: titulo }),
      el('p', { text: texto }),
      acao);
  }

  function esqueletos(qtd = 8) {
    return Array.from({ length: qtd }, (_, i) => el('li', { class: 'esqueleto', style: `--i:${i}`, 'aria-hidden': 'true' },
      el('div', { class: 'cartaz' }, el('div', { class: 'moldura' }, el('div', { class: 'moldura-vidro' })), el('div', { class: 'plaqueta' }))));
  }

  async function carregarCartazes(decada, ano, pagina, genero = null) {
    const parede = $('[data-cartazes]');
    const botaoMais = $('[data-mais]');
    const pedido = ++estado.pedido;

    if (pagina === 1) {
      parede.replaceChildren(...esqueletos());
      parede.setAttribute('aria-busy', 'true');
      mostrarEstado(el('p', { class: 'estado-carregando', text: 'Trocando o rolo…' }));
      botaoMais.hidden = true;
    } else {
      botaoMais.disabled = true;
      botaoMais.textContent = 'Trocando o rolo…';
    }

    let filmes = [];
    try {
      const api = cliente();
      if (api) {
        const res = await api.discover(decada, { year: ano, page: pagina, genre: genero });
        filmes = res.movies;
        estado.pagina = res.page;
        estado.totalPaginas = res.totalPages;
      } else {
        filmes = genero ? filtrarPorGenero(demoMoviesFor(decada.id, ano), genero) : demoMoviesFor(decada.id, ano);
        estado.pagina = 1;
        estado.totalPaginas = 1;
      }
    } catch (erro) {
      if (pedido !== estado.pedido) return;
      parede.removeAttribute('aria-busy');
      if (pagina === 1) parede.replaceChildren();
      botaoMais.disabled = false;
      botaoMais.textContent = 'Mais sessões';
      mostrarEstado(erroComoCaixa(erro, () => carregarCartazes(decada, ano, pagina, genero)));
      return;
    }
    if (pedido !== estado.pedido) return;

    parede.removeAttribute('aria-busy');
    const itens = filmes.map((filme, i) => cartazItem(filme, i,
      buildHash({ decade: decada.id, year: ano, genre: genero, movie: filme.id })));
    if (pagina === 1) parede.replaceChildren(...itens);
    else parede.append(...itens);

    if (pagina === 1 && filmes.length === 0) {
      const nomeGenero = getGenero(genero)?.nome;
      mostrarEstado(caixaEstado(
        nomeGenero ? `Nenhuma sessão de ${nomeGenero.toLowerCase()} aqui` : 'Nenhuma sessão neste ano',
        estado.chave
          ? 'O TMDB não tem filmes com votos suficientes para esse período.'
          : 'A sessão de demonstração não tem filmes com esse filtro. Escolha outro ano ou gênero, ou use sua chave do TMDB para ver todos.',
        el('a', { class: 'link-latao', href: buildHash({ decade: decada.id }), text: 'Ver a década inteira' })));
    } else {
      mostrarEstado(null);
    }

    botaoMais.hidden = estado.pagina >= estado.totalPaginas;
    botaoMais.disabled = false;
    botaoMais.textContent = 'Mais sessões';
    botaoMais.onclick = () => carregarCartazes(decada, ano, estado.pagina + 1, genero);
  }

  function cartazItem(filme, i, href) {
    const vidro = el('div', { class: 'moldura-vidro' });
    if (filme.poster) {
      vidro.append(el('img', {
        src: imageUrl(filme.poster, 'w342'),
        srcset: `${imageUrl(filme.poster, 'w185')} 185w, ${imageUrl(filme.poster, 'w342')} 342w, ${imageUrl(filme.poster, 'w500')} 500w`,
        sizes: '(max-width: 640px) 45vw, 220px',
        alt: '',
        loading: i < 8 ? 'eager' : 'lazy',
        decoding: 'async',
        width: 342, height: 513,
      }));
    } else {
      vidro.append(cartazTipografico(filme));
    }
    const ano = filme.year ? String(filme.year) : 's/ data';
    return el('li', { style: `--i:${i % 20}` },
      // O nome do link vem da plaqueta visível ("Título, ano"), sem aria-label à parte.
      el('a', { class: 'cartaz', href, 'data-filme-id': filme.id },
        el('div', { class: 'moldura' }, vidro),
        el('div', { class: 'plaqueta' },
          el('span', { class: 'plaqueta-titulo', text: filme.title }),
          el('span', { class: 'sr', text: ', ' }),
          el('span', { class: 'plaqueta-ano', text: ano }))));
  }

  const FORMAS = ['disco', 'faixas', 'diagonal', 'moldura'];

  function cartazTipografico(filme) {
    const [fundo, tinta, destaque] = filme.palette ?? ['#2a0a10', '#f3e4cf', '#c9a15a'];
    const forma = FORMAS[stableHash(filme.id) % FORMAS.length];
    return el('div', {
      class: 'cartaz-tipo',
      'data-forma': forma,
      style: `--fundo:${fundo};--tinta:${tinta};--destaque:${destaque}`,
      'aria-hidden': 'true',
    },
    el('span', { class: 'cartaz-tipo-forma' }),
    el('span', { class: 'cartaz-tipo-diretor', text: filme.director ? `Um filme de ${filme.director}` : 'Em cartaz' }),
    el('span', { class: 'cartaz-tipo-titulo', text: filme.title }),
    el('span', { class: 'cartaz-tipo-rodape' }, el('span', { text: String(filme.year ?? '') }), el('small', { text: 'Em cartaz' })));
  }

  function erroComoCaixa(erro, tentarDeNovo) {
    if (erro instanceof TmdbError && erro.kind === 'auth') {
      return caixaEstado('O projetor não reconheceu a chave',
        'O TMDB recusou a chave salva neste navegador. Confira a chave ou volte para a sessão de demonstração.',
        el('button', { class: 'botao-sessao', type: 'button', 'data-abrir-chave': '' }, 'Conferir a chave'));
    }
    const texto = erro instanceof TmdbError && erro.kind === 'rate-limit'
      ? erro.message
      : 'Não foi possível buscar os filmes agora. Verifique a conexão e tente de novo.';
    const botao = el('button', { class: 'botao-sessao', type: 'button', text: 'Tentar de novo' });
    botao.addEventListener('click', tentarDeNovo);
    return caixaEstado('O projetor emperrou', texto, botao);
  }

  /* ------------------------------------------------------------------ */
  /* Busca por título                                                     */
  /* ------------------------------------------------------------------ */

  const paredeBusca = $('[data-busca-cartazes]');
  const estadoBusca = $('[data-busca-estado]');
  const maisBusca = $('[data-busca-mais]');

  $('[data-busca-form]').addEventListener('submit', (e) => {
    e.preventDefault();
    location.hash = hashBusca($('#busca-campo').value);
  });

  async function mostrarBusca(route) {
    const termo = route.busca;
    const veioDeOutraCena = estado.cena !== 'busca';
    const chaveBusca = `${termo}|${estado.chaveOmdb ? 'api' : 'demo'}`;
    const jaMontada = estado.buscaChave === chaveBusca;

    const trocou = await trocarCena('busca', async () => {
      $('#busca-campo').value = termo;
      document.title = `${termo ? `Busca: ${termo}` : 'Procurar um filme'} · Cine Cartaz`;
      $('[data-busca-aviso-omdb]').hidden = Boolean(estado.chaveOmdb);
      $('[data-busca-aviso-tmdb]').hidden = !estado.chaveOmdb || Boolean(estado.chave);
      if (jaMontada) return;
      estado.buscaChave = chaveBusca;
      await carregarBusca(termo, 1);
    });
    if (!trocou) return;

    const cartaz = jaMontada && estado.voltandoDe
      && $(`[data-filme-id="${CSS.escape(estado.voltandoDe)}"]`, cenas.busca);
    if (cartaz) {
      cartaz.focus({ preventScroll: true });
      cartaz.scrollIntoView({ block: 'center' });
    } else if (veioDeOutraCena) {
      $('#titulo-busca').focus({ preventScroll: true });
    }
    estado.voltandoDe = null;
  }

  async function carregarBusca(termo, pagina) {
    const pedido = ++estado.pedidoBusca;
    const primeira = pagina === 1;
    if (primeira) {
      paredeBusca.replaceChildren(...(termo ? esqueletos() : []));
      estadoBusca.replaceChildren(...(termo ? [el('p', { class: 'estado-carregando', text: 'Procurando nos rolos…' })] : []));
      maisBusca.hidden = true;
      if (!termo) return;
    }
    maisBusca.disabled = true;

    let res;
    try {
      if (estado.chaveOmdb) {
        estado.clienteOmdb ??= createOmdbClient({ key: estado.chaveOmdb });
        res = await estado.clienteOmdb.search(termo, { page: pagina });
      } else {
        const movies = buscarNaDemo(termo);
        res = { page: 1, totalPages: 1, total: movies.length, movies };
      }
    } catch (erro) {
      if (pedido !== estado.pedidoBusca) return;
      if (primeira) {
        paredeBusca.replaceChildren();
        estado.buscaChave = null; // voltar a esta busca tenta de novo
      }
      maisBusca.disabled = false;
      estadoBusca.replaceChildren(erroDaBusca(erro, () => carregarBusca(termo, pagina)));
      return;
    }
    if (pedido !== estado.pedidoBusca) return;

    if (primeira) paredeBusca.replaceChildren();
    // A OMDb às vezes repete um filme de uma página para outra.
    const naParede = new Set($$('[data-filme-id]', paredeBusca).map((a) => a.dataset.filmeId));
    const novos = res.movies.filter((f) => !naParede.has(f.id) && naParede.add(f.id));
    const itens = novos.map((filme, i) => cartazItem(filme, i, hashBusca(termo, filme.id)));
    paredeBusca.append(...itens);

    if (res.total) {
      estadoBusca.replaceChildren(el('p', { text: `${res.total} ${res.total === 1 ? 'filme encontrado' : 'filmes encontrados'} para “${termo}”.` }));
    } else {
      estadoBusca.replaceChildren(caixaEstado('Nenhum rolo com esse título', estado.chaveOmdb
        ? 'A OMDb guarda os títulos em inglês ou no idioma original. Tente “The Godfather” em vez de “O Poderoso Chefão”.'
        : 'Sem a chave da OMDb, a busca olha só os 40 filmes da demonstração.'));
    }

    maisBusca.disabled = false;
    maisBusca.hidden = res.page >= res.totalPages;
    maisBusca.onclick = () => carregarBusca(termo, res.page + 1);
    // O botão some na última página: o foco segue para o primeiro cartaz novo.
    if (!primeira && maisBusca.hidden) $('a', itens[0] ?? paredeBusca)?.focus();
  }

  function erroDaBusca(erro, tentarDeNovo) {
    if (erro.kind === 'too-many') {
      return caixaEstado('Título curto demais', 'Muitos filmes combinam com essa busca. Escreva mais algumas letras.');
    }
    if (erro.kind === 'rate-limit') {
      return caixaEstado('A cota de hoje acabou', `${erro.message} Tente de novo amanhã.`);
    }
    if (erro.kind === 'auth') {
      return caixaEstado('A OMDb não reconheceu a chave', 'A chave salva neste navegador foi recusada.',
        el('button', { class: 'botao-sessao', type: 'button', 'data-abrir-omdb': '', text: 'Conferir a chave' }));
    }
    const botao = el('button', { class: 'botao-sessao', type: 'button', text: 'Tentar de novo' });
    botao.addEventListener('click', tentarDeNovo);
    return caixaEstado('O projetor emperrou', 'Não foi possível buscar agora. Verifique a conexão e tente de novo.', botao);
  }

  /* ------------------------------------------------------------------ */
  /* Sala                                                                 */
  /* ------------------------------------------------------------------ */

  async function mostrarSala(route) {
    const decada = getDecade(route.decade); // null quando o filme vem da busca
    const sala = cenas.sala;
    const pedido = ++estado.pedidoSala;
    const atual = () => pedido === estado.pedidoSala;
    sala.classList.remove('projetando');

    const trocou = await trocarCena('sala', async () => {
      $('[data-tela-imagens]').replaceChildren();
      $('[data-programa-decada]').textContent = decada?.label ?? '';
      $('[data-filme-titulo]').textContent = 'Apagando as luzes…';
      for (const sel of ['[data-filme-original]', '[data-filme-frase]', '[data-filme-sinopse]']) $(sel).textContent = '';
      for (const sel of ['[data-filme-meta]', '[data-filme-ficha]', '[data-filme-fotos]', '[data-ingresso]', '[data-onde-conteudo]']) $(sel).replaceChildren();
      $('[data-onde]').hidden = true;
      $('[data-trailer]').hidden = true;
      $('[data-guardar]').hidden = true;
      $('[data-aviso-sala]').textContent = '';
      estado.filmeNaSala = null;
      $('[data-acender]').href = route.busca
        ? hashBusca(route.busca)
        : buildHash({ decade: decada.id, year: route.year, genre: route.genre });
    });
    if (!trocou || !atual()) return;

    let filme;
    try {
      filme = await buscarFilme(route.movie);
    } catch (erro) {
      if (!atual()) return;
      const semChave = !estado.chave;
      $('[data-filme-titulo]').textContent = erro.kind === 'not-found' ? 'Filme fora de cartaz'
        : semChave ? 'Esta sessão pede a chave do TMDB' : 'O projetor emperrou';
      $('[data-filme-sinopse]').textContent = semChave
        ? 'Este filme vem do TMDB. Acenda as luzes e use sua chave, ou volte para a sessão de demonstração.'
        : erro.kind === 'auth'
        ? 'O TMDB recusou a chave salva neste navegador. Acenda as luzes e confira a chave.'
        : erro.kind === 'not-found'
          ? 'Não encontramos este filme. Acenda as luzes e escolha outro cartaz.'
          : 'Não foi possível buscar o filme agora. Acenda as luzes e tente de novo.';
      requestAnimationFrame(() => sala.classList.add('projetando'));
      $('#titulo-filme').focus({ preventScroll: true });
      return;
    }
    // Outra sessão (ou outra cena) foi pedida enquanto este filme chegava.
    if (!atual()) return;

    preencherPrograma(filme, decada);
    preencherOndeAssistir(filme);
    prepararAcoesDaSala(filme, decada);
    projetar(filme);
    requestAnimationFrame(() => requestAnimationFrame(() => sala.classList.add('projetando')));
    document.title = `${filme.title} (${filme.year ?? ''}) · Cine Cartaz`;
    $('#titulo-filme').focus({ preventScroll: true });
  }

  async function buscarFilme(id) {
    if (id.startsWith('demo-')) {
      const f = demoMovie(id);
      if (!f) throw new TmdbError('Filme não encontrado.', { status: 404, kind: 'not-found' });
      return f;
    }
    const api = cliente();
    if (!api) throw new TmdbError('Sem chave.', { status: 401, kind: 'auth' });
    return api.details(id);
  }

  function preencherPrograma(filme, decada) {
    $('[data-filme-titulo]').textContent = filme.title;
    // Filme da busca ou guardado: vale a década dele, ou o ano, se for fora das décadas da casa.
    $('[data-programa-decada]').textContent = getDecade(decadaDoAno(filme.year))?.label ?? String(filme.year ?? decada?.label ?? '');
    $('[data-filme-original]').textContent =
      filme.originalTitle && filme.originalTitle !== filme.title ? filme.originalTitle : '';

    const meta = [];
    if (filme.year) meta.push(el('li', { text: String(filme.year) }));
    if (filme.runtime) meta.push(el('li', { text: duracao(filme.runtime) }));
    if (filme.genres?.length) meta.push(el('li', { text: filme.genres.slice(0, 3).join(' · ') }));
    if (filme.rating) meta.push(el('li', {}, estrelas(filme.rating), el('span', { text: filme.rating.toFixed(1).replace('.', ',') })));
    $('[data-filme-meta]').replaceChildren(...meta);

    $('[data-filme-frase]').textContent = filme.tagline || '';
    const sinopse = $('[data-filme-sinopse]');
    sinopse.textContent = shortOverview(filme.overview) || 'Sinopse ainda não disponível.';
    if (filme.overviewLang === 'en') sinopse.setAttribute('lang', 'en');
    else sinopse.removeAttribute('lang');

    const ficha = [];
    if (filme.director) ficha.push(el('dt', { text: 'Direção' }), el('dd', { text: filme.director }));
    if (filme.cast?.length) ficha.push(el('dt', { text: 'Elenco' }), el('dd', { text: filme.cast.join(', ') }));
    $('[data-filme-ficha]').replaceChildren(...ficha);

    const t = ticketFor(filme);
    $('[data-ingresso]').replaceChildren(
      el('p', { class: 'ingresso-grande-casa', text: 'Cine Cartaz' }),
      el('p', { class: 'ingresso-grande-filme', text: filme.title }),
      el('dl', {},
        el('div', {}, el('dt', { text: 'Sala' }), el('dd', { text: String(t.sala) })),
        el('div', {}, el('dt', { text: 'Fileira' }), el('dd', { text: t.fileira })),
        el('div', {}, el('dt', { text: 'Poltrona' }), el('dd', { text: String(t.poltrona).padStart(2, '0') }))),
      el('div', { class: 'ingresso-grande-canhoto' },
        el('span', { text: `Sessão ${t.sessao}` }),
        el('span', { text: t.valor }),
        el('span', { text: `Nº ${t.numero}` })),
      el('p', { class: 'ingresso-grande-nota', text: `Moeda da época (${filme.year ?? decada?.start ?? 1980}); valor ilustrativo.` }));
    $('[data-ingresso]').setAttribute('aria-label', `Ingresso: sala ${t.sala}, fileira ${t.fileira}, poltrona ${t.poltrona}, sessão das ${t.sessao}`);
    $('[data-ingresso]').setAttribute('role', 'img');
  }

  /* Onde assistir: só com a chave, pelos dados da JustWatch repassados pelo TMDB. */
  function preencherOndeAssistir(filme) {
    const secao = $('[data-onde]');
    const conteudo = $('[data-onde-conteudo]');
    const fonte = $('[data-onde-fonte]');
    secao.hidden = false;

    if (filme.demo) {
      fonte.hidden = true;
      conteudo.replaceChildren(el('p', { class: 'onde-vazio', text: 'Com a sua chave do TMDB, aqui aparecem os serviços que exibem este filme no Brasil.' }));
      return;
    }
    fonte.hidden = false;
    const dados = filme.ondeAssistir;
    const grupos = dados ? [
      ['Na assinatura', dados.assinatura],
      ['Grátis', dados.gratis],
      ['Para alugar', dados.aluguel],
      ['Para comprar', dados.compra],
    ].filter(([, nomes]) => nomes.length) : [];

    if (!grupos.length) {
      conteudo.replaceChildren(el('p', { class: 'onde-vazio', text: 'Nenhum serviço oferece este filme no Brasil agora, segundo a JustWatch.' }));
      return;
    }
    const lista = el('dl', { class: 'onde-lista' }, grupos.map(([rotulo, nomes]) => [
      el('dt', { text: rotulo }),
      el('dd', {}, el('ul', {}, nomes.slice(0, 6).map((n) => el('li', { text: n })))),
    ]));
    const extras = dados.link
      ? [el('a', { class: 'link-latao', href: dados.link, target: '_blank', rel: 'noopener', text: 'Ver preços e links no TMDB' })]
      : [];
    conteudo.replaceChildren(lista, ...extras);
  }

  function prepararAcoesDaSala(filme, decada) {
    estado.filmeNaSala = resumoFilme(filme, decada?.id ?? decadaDoAno(filme.year));
    $('[data-guardar]').hidden = false;
    atualizarBotaoGuardar();
    $('[data-trailer]').hidden = !filme.trailer;
    $('[data-trailer]').onclick = filme.trailer ? () => abrirTrailer(filme) : null;
  }

  function atualizarBotaoGuardar() {
    const filme = estado.filmeNaSala;
    if (!filme) return;
    const guardado = naFileira(estado.fileira, filme.id);
    const cheia = !guardado && estado.fileira.length >= FILEIRA_MAX;
    $('[data-guardar-rotulo]').textContent = guardado ? 'Tirar da minha fileira' : 'Guardar na minha fileira';
    $('[data-guardar]').toggleAttribute('data-guardado', guardado);
    $('[data-guardar]').disabled = cheia;
    if (cheia) $('[data-aviso-sala]').textContent = `Sua fileira já tem ${FILEIRA_MAX} filmes. Tire um para guardar este.`;
  }

  $('[data-guardar]').addEventListener('click', () => {
    const filme = estado.filmeNaSala;
    if (!filme) return;
    const estava = naFileira(estado.fileira, filme.id);
    mudarFileira(alternarNaFileira(estado.fileira, filme));
    $('[data-aviso-sala]').textContent = estava
      ? `${filme.title} saiu da sua fileira.`
      : `${filme.title} está na sua fileira.`;
    atualizarBotaoGuardar();
  });

  function mudarFileira(lista) {
    estado.fileira = lista;
    salvarFileira(armazenamento(), lista);
    atualizarContadorFileira();
  }

  function atualizarContadorFileira() {
    const n = estado.fileira.length;
    for (const r of $$('[data-rotulo-fileira]')) r.textContent = n ? `Minha fileira (${n})` : 'Minha fileira';
  }

  /* ------------------------------------------------------------------ */
  /* Trailer                                                              */
  /* ------------------------------------------------------------------ */

  const dialogoTrailer = $('#trailer');

  function abrirTrailer(filme) {
    const { key } = filme.trailer;
    if (!/^[\w-]{6,20}$/.test(key)) return;
    pararSlideshow();
    $('[data-trailer-titulo]').textContent = filme.title;
    $('[data-trailer-tela]').replaceChildren(el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0`,
      title: `Trailer de ${filme.title}`,
      allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin',
    }));
    dialogoTrailer.showModal();
  }

  $('[data-fechar-trailer]').addEventListener('click', () => dialogoTrailer.close());
  dialogoTrailer.addEventListener('click', (e) => { if (e.target === dialogoTrailer) dialogoTrailer.close(); });
  dialogoTrailer.addEventListener('close', () => {
    $('[data-trailer-tela]').replaceChildren(); // para o vídeo junto com o diálogo
    $('[data-trailer]').focus();
  });

  function estrelas(nota) {
    const pct = Math.max(0, Math.min(100, nota * 10));
    const cinco = () => Array.from({ length: 5 }, () => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('aria-hidden', 'true');
      const u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      u.setAttribute('href', '#i-estrela');
      s.append(u);
      return s;
    });
    return el('span', { class: 'estrelas', role: 'img', 'aria-label': `Nota ${nota.toFixed(1).replace('.', ',')} de 10 no TMDB` },
      ...cinco(), el('span', { class: 'estrelas-cheias', style: `width:${pct}%` }, ...cinco()));
  }

  function projetar(filme) {
    const tela = $('[data-tela-imagens]');
    const fotos = $('[data-filme-fotos]');
    pararSlideshow();

    if (!filme.backdrops?.length) {
      tela.replaceChildren(el('div', { class: 'intertitulo' },
        el('div', { class: 'intertitulo-quadro' },
          el('small', { text: filme.demo ? 'Sessão de demonstração' : 'Sem imagens no acervo' }),
          el('strong', { text: filme.title }),
          el('span', { text: filme.demo ? `${filme.year} · imagens reais com a chave do TMDB` : String(filme.year ?? '') }))));
      return;
    }

    const imagens = filme.backdrops.map((p, i) => el('img', {
      src: imageUrl(p, 'w1280'),
      alt: i === 0 ? `Cena de ${filme.title}` : '',
      class: i === 0 ? 'ativa' : null,
      decoding: 'async',
      loading: i < 2 ? 'eager' : 'lazy',
    }));
    tela.replaceChildren(...imagens);

    const botoes = filme.backdrops.map((p, i) => {
      const b = el('button', { class: 'foto', type: 'button', 'aria-pressed': i === 0 ? 'true' : 'false', 'aria-label': `Mostrar imagem ${i + 1} de ${filme.backdrops.length} na tela` },
        el('img', { src: imageUrl(p, 'w300'), alt: '', loading: 'lazy', decoding: 'async' }));
      b.addEventListener('click', () => { mostrarFoto(i); reiniciarSlideshow(); });
      return b;
    });
    fotos.replaceChildren(...botoes);

    let atual = 0;
    function mostrarFoto(i) {
      imagens[atual].classList.remove('ativa');
      botoes[atual].setAttribute('aria-pressed', 'false');
      atual = i;
      imagens[atual].classList.add('ativa');
      botoes[atual].setAttribute('aria-pressed', 'true');
    }
    function reiniciarSlideshow() {
      pararSlideshow();
      if (imagens.length < 2 || reduzMovimento.matches) return;
      estado.slideshow = setInterval(() => mostrarFoto((atual + 1) % imagens.length), 6500);
    }
    reiniciarSlideshow();
  }

  function pararSlideshow() {
    if (estado.slideshow) clearInterval(estado.slideshow);
    estado.slideshow = null;
  }

  /* ------------------------------------------------------------------ */
  /* Minha fileira e maratona compartilhada                               */
  /* ------------------------------------------------------------------ */

  function decadaDoFilme(filme) {
    return filme.decade ?? decadaDoAno(filme.year) ?? DECADES[0].id;
  }

  function linkDaSala(filme) {
    return buildHash({ decade: decadaDoFilme(filme), movie: filme.id });
  }

  async function mostrarFileira(route) {
    const compartilhada = route.view === 'maratona';
    const trocou = await trocarCena('fileira', async () => {
      $('[data-fileira-sobre]').textContent = compartilhada ? 'Alguém montou esta sessão' : 'Sua maratona';
      $('[data-fileira-titulo]').textContent = compartilhada ? 'Maratona compartilhada' : 'Minha fileira';
      $('[data-fileira-aviso]').textContent = '';
      document.title = `${compartilhada ? 'Maratona compartilhada' : 'Minha fileira'} · Cine Cartaz`;
      if (compartilhada) {
        $('[data-fileira-resumo]').textContent = 'Separando os rolos…';
        $('[data-sessoes]').replaceChildren();
        $('[data-fileira-acoes]').replaceChildren();
        const filmes = await resolverMaratona(route.ids);
        montarMaratona(filmes, { compartilhada: true });
      } else {
        montarMaratona(estado.fileira, { compartilhada: false });
      }
    });
    if (!trocou) return;
    $('#titulo-fileira').focus({ preventScroll: true });
  }

  /* Ids do link viram filmes: os da demonstração saem do catálogo; os do TMDB pedem a chave. */
  async function resolverMaratona(ids) {
    const api = cliente();
    const resolver = async (id) => {
      if (id.startsWith('demo-')) {
        const demo = demoMovie(id);
        return demo ? resumoFilme(demo, demo.decade) : null;
      }
      if (!api) return { id, title: 'Filme do TMDB', year: null, decade: null, runtime: null, precisaChave: true };
      try {
        const filme = await api.details(id);
        return resumoFilme(filme, decadaDoAno(filme.year));
      } catch {
        return null;
      }
    };
    const lista = await emLotes(ids, resolver, 3);
    return lista.filter(Boolean);
  }

  /** Roda `tarefa` em cada item com no máximo `limite` ao mesmo tempo, mantendo a ordem. */
  async function emLotes(itens, tarefa, limite) {
    const resultados = new Array(itens.length);
    let proximo = 0;
    const projetista = async () => {
      while (proximo < itens.length) {
        const i = proximo++;
        resultados[i] = await tarefa(itens[i]);
      }
    };
    await Promise.all(Array.from({ length: Math.min(limite, itens.length) }, projetista));
    return resultados;
  }

  function montarMaratona(filmes, { compartilhada }) {
    const lista = $('[data-sessoes]');
    const acoes = $('[data-fileira-acoes]');
    const resumo = $('[data-fileira-resumo]');

    if (!filmes.length) {
      resumo.textContent = compartilhada
        ? 'Os filmes deste link não estão mais em cartaz.'
        : 'Sua fileira está vazia. Na sala, use "Guardar na minha fileira" para montar uma maratona.';
      lista.replaceChildren();
      acoes.replaceChildren(el('a', { class: 'botao-luzes', href: '#/', text: 'Ir para a bilheteria' }));
      return;
    }

    const programa = programarMaratona(filmes);
    const duracaoTotal = formatarDuracao(programa.totalMinutos);
    resumo.textContent = `${filmes.length} ${filmes.length === 1 ? 'filme' : 'filmes'} em ${duracaoTotal}, das ${programa.comeca} às ${programa.termina}`
      + `${programa.viraNoite ? ' do dia seguinte' : ''}, com 15 minutos de intervalo para a pipoca.`;

    lista.replaceChildren(...programa.sessoes.map((s, i) => {
      const detalhes = [s.year, s.precisaChave ? 'aparece com a chave do TMDB' : `${formatarDuracao(s.duracao)}${s.estimada ? ' (estimado)' : ''}`]
        .filter(Boolean).join(' · ');
      const titulo = s.precisaChave
        ? el('span', { class: 'sessao-titulo', text: s.title })
        : el('a', { class: 'sessao-titulo', href: linkDaSala(s), text: s.title });
      const filhos = [
        el('span', { class: 'sessao-hora' }, el('small', { text: `Sessão ${i + 1}` }), el('b', { text: s.comeca })),
        el('span', { class: 'sessao-corpo' }, titulo, el('span', { class: 'sessao-detalhes', text: detalhes })),
      ];
      if (!compartilhada) {
        const remover = el('button', { class: 'sessao-remover', type: 'button', 'aria-label': `Tirar ${s.title} da fileira` },
          icone('i-fechar'), 'Tirar');
        remover.addEventListener('click', () => {
          mudarFileira(removerDaFileira(estado.fileira, s.id));
          montarMaratona(estado.fileira, { compartilhada: false });
          $('[data-fileira-aviso]').textContent = `${s.title} saiu da sua fileira.`;
          (lista.querySelector('.sessao-remover') ?? $('#titulo-fileira')).focus();
        });
        filhos.push(remover);
      }
      return el('li', { class: 'sessao', style: `--i:${i}` }, filhos);
    }));

    if (compartilhada) {
      const guardar = el('button', { class: 'botao-sessao', type: 'button', text: 'Guardar na minha fileira' });
      guardar.addEventListener('click', () => {
        let nova = estado.fileira;
        for (const f of filmes) if (!f.precisaChave && !naFileira(nova, f.id)) nova = alternarNaFileira(nova, f);
        const entraram = nova.length - estado.fileira.length;
        mudarFileira(nova);
        $('[data-fileira-aviso]').textContent = entraram
          ? `${entraram} ${entraram === 1 ? 'filme entrou' : 'filmes entraram'} na sua fileira.`
          : 'Esses filmes já estavam na sua fileira, ou ela está cheia.';
      });
      acoes.replaceChildren(guardar, el('a', { class: 'link-latao', href: '#/fileira', text: 'Ver minha fileira' }));
      return;
    }

    const copiar = el('button', { class: 'botao-sessao', type: 'button', text: 'Copiar link da maratona' });
    copiar.addEventListener('click', () => copiarLink(hashMaratona(filmes.map((f) => f.id))));
    const sorteio = el('button', { class: 'placa-latao', type: 'button' }, icone('i-dado'), 'Sortear um da fileira');
    sorteio.addEventListener('click', () => {
      const escolhido = sortear(estado.fileira);
      if (escolhido) location.hash = linkDaSala(escolhido);
    });
    acoes.replaceChildren(copiar, sorteio);
  }

  async function copiarLink(hash) {
    const link = `${location.href.split('#')[0]}${hash}`;
    const aviso = $('[data-fileira-aviso]');
    try {
      await navigator.clipboard.writeText(link);
      aviso.textContent = 'Link copiado. Quem abrir vê a mesma maratona.';
    } catch {
      aviso.textContent = `Não deu para copiar sozinho. O link é: ${link}`;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Sorteio da bilheteria                                                */
  /* ------------------------------------------------------------------ */

  $('[data-sortear]').addEventListener('click', async () => {
    const botao = $('[data-sortear]');
    const aviso = $('[data-aviso-sorteio]');
    botao.disabled = true;
    aviso.textContent = 'Sorteando uma sessão…';
    let escolhido = null;
    const api = cliente();
    if (api) {
      try {
        const decada = sortear(DECADES);
        const pagina = 1 + Math.floor(Math.random() * 5);
        const res = await api.discover(decada, { page: pagina });
        const filme = sortear(res.movies);
        if (filme) escolhido = { id: filme.id, decade: decada.id };
      } catch { /* sem conexão: sorteia na demonstração */ }
    }
    if (!escolhido) {
      const demo = sortear(DEMO_CATALOG);
      escolhido = { id: demo.id, decade: demo.decade };
    }
    botao.disabled = false;
    aviso.textContent = '';
    location.hash = buildHash({ decade: escolhido.decade, movie: escolhido.id });
  });

  /* ------------------------------------------------------------------ */
  /* Chaves do TMDB e da OMDb                                             */
  /* ------------------------------------------------------------------ */

  /** Liga um diálogo de chave: abrir, conferir, testar na API, salvar e esquecer. */
  function ligarDialogoDeChave({ dialogo, abrirCom, valorAtual, parece, testar, salvar, erros, rotulo }) {
    const campo = $('.chave-campo', dialogo);
    const erroCampo = $('.chave-erro', dialogo);
    const botao = $('[type="submit"]', dialogo);

    const mostrarErro = (texto) => {
      campo.setAttribute('aria-invalid', 'true');
      erroCampo.textContent = texto;
    };

    document.addEventListener('click', (e) => {
      if (!e.target.closest(abrirCom)) return;
      campo.value = valorAtual();
      erroCampo.textContent = '';
      campo.removeAttribute('aria-invalid');
      dialogo.showModal();
      campo.focus();
    });
    $('.chave-fechar', dialogo).addEventListener('click', () => dialogo.close());
    dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

    $('form', dialogo).addEventListener('submit', async (e) => {
      e.preventDefault();
      const valor = campo.value.trim();
      if (!parece(valor)) {
        mostrarErro(erros.formato);
        campo.focus();
        return;
      }
      botao.disabled = true;
      botao.textContent = 'Testando o projetor…';
      erroCampo.textContent = '';
      try {
        await testar(valor);
        salvar(valor);
        dialogo.close();
        rotear();
      } catch (erro) {
        mostrarErro(erros[erro.kind] ?? erros.outro);
      } finally {
        botao.disabled = false;
        botao.textContent = rotulo;
      }
    });

    $('.chave-acoes .link-latao', dialogo).addEventListener('click', () => {
      salvar('');
      dialogo.close();
      rotear();
    });
  }

  ligarDialogoDeChave({
    dialogo: $('#chave'),
    abrirCom: '[data-abrir-chave]',
    valorAtual: () => estado.chave,
    parece: looksLikeKey,
    testar: (valor) => createClient({ key: valor }).validate(),
    salvar: salvarChave,
    rotulo: 'Ligar o projetor',
    erros: {
      formato: 'Isso não parece uma chave do TMDB. A chave tem 32 letras e números; o token começa com "eyJ".',
      auth: 'O TMDB recusou essa chave. Copie de novo em Configurações › API.',
      outro: 'Não deu para falar com o TMDB agora. Confira a conexão e tente de novo.',
    },
  });

  ligarDialogoDeChave({
    dialogo: $('#chave-omdb'),
    abrirCom: '[data-abrir-omdb]',
    valorAtual: () => estado.chaveOmdb,
    parece: looksLikeOmdbKey,
    testar: (valor) => createOmdbClient({ key: valor }).validate(),
    salvar: salvarChaveOmdb,
    rotulo: 'Ligar a busca',
    erros: {
      formato: 'Isso não parece uma chave da OMDb. Ela tem só letras e números, sem espaços.',
      auth: 'A OMDb recusou essa chave. Confira se você já ativou a chave pelo link do e-mail.',
      'rate-limit': 'Essa chave chegou ao limite de buscas de hoje. Tente de novo amanhã.',
      outro: 'Não deu para falar com a OMDb agora. Confira a conexão e tente de novo.',
    },
  });

  /* ------------------------------------------------------------------ */
  /* Rotas                                                                */
  /* ------------------------------------------------------------------ */

  let rotaAnterior = null;

  function rotear() {
    const route = parseRoute(location.hash);
    if (rotaAnterior?.view === 'sala' && ['saguao', 'busca'].includes(route.view)) estado.voltandoDe = rotaAnterior.movie;
    rotaAnterior = route;
    // Sair da sala descarta o filme que ainda estava a caminho.
    if (route.view !== 'sala') estado.pedidoSala += 1;

    if (route.view === 'saguao') return mostrarSaguao(route);
    if (route.view === 'sala') return mostrarSala(route);
    if (route.view === 'busca') return mostrarBusca(route);
    if (route.view === 'fileira' || route.view === 'maratona') return mostrarFileira(route);
    document.title = 'Cine Cartaz · Em cartaz por década';
    return trocarCena('fachada');
  }

  lampadas($('.quadro-lampadas'));
  montarFachada();
  atualizarRotulosChave();
  atualizarContadorFileira();
  window.addEventListener('hashchange', rotear);
  rotear();
})();
