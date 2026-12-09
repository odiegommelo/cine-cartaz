// Rotas por hash: #/ · #/decada/80 · #/decada/80/ano/1984 · #/decada/80/filme/603

import { getDecade } from './decades.js';

export function parseRoute(hash) {
  const clean = String(hash ?? '').replace(/^#\/?/, '').replace(/\/+$/, '');
  if (!clean) return { view: 'fachada' };
  const parts = clean.split('/').map(decodeURIComponent);
  if (parts[0] !== 'decada' || !getDecade(parts[1])) return { view: 'fachada' };

  const route = { view: 'saguao', decade: parts[1], year: null, movie: null };
  for (let i = 2; i < parts.length; i += 2) {
    const key = parts[i];
    const value = parts[i + 1];
    if (value == null) break;
    if (key === 'ano' && /^\d{4}$/.test(value)) route.year = Number(value);
    if (key === 'filme' && /^[\w-]+$/.test(value)) route.movie = value;
  }
  if (route.movie) route.view = 'sala';
  return route;
}

export function buildHash({ decade, year = null, movie = null } = {}) {
  if (!decade) return '#/';
  let hash = `#/decada/${decade}`;
  if (year) hash += `/ano/${year}`;
  if (movie) hash += `/filme/${encodeURIComponent(movie)}`;
  return hash;
}
