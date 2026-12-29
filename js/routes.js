// Rotas por hash:
// #/ · #/decada/80 · #/decada/80/ano/1984 · #/decada/80/genero/terror
// #/decada/80/filme/603 · #/fileira · #/maratona/603,demo-80-1
// #/busca · #/busca/matrix · #/busca/matrix/filme/tt0133093

import { getDecade } from './decades.js';
import { getGenero } from './generos.js';
import { ID_VALIDO, FILEIRA_MAX } from './fileira.js';

export const TERMO_MAX = 80;

export function parseRoute(hash) {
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

export function buildHash({ decade, year = null, genre = null, movie = null } = {}) {
  if (!decade) return '#/';
  let hash = `#/decada/${decade}`;
  if (year) hash += `/ano/${year}`;
  if (genre) hash += `/genero/${genre}`;
  if (movie) hash += `/filme/${encodeURIComponent(movie)}`;
  return hash;
}

export function hashBusca(termo = '', movie = null) {
  const t = String(termo).trim().slice(0, TERMO_MAX);
  if (!t) return '#/busca';
  return `#/busca/${encodeURIComponent(t)}${movie ? `/filme/${encodeURIComponent(movie)}` : ''}`;
}
