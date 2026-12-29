// Apoio dos testes: API do TMDB simulada e checagem de acessibilidade.
import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export const CHAVE_FALSA = '0123456789abcdef0123456789abcdef';

/** Liga a "chave" e responde as chamadas ao TMDB com dados fixos. Nenhuma chamada real sai. */
export async function simularTmdb(page, { ligada = true } = {}) {
  if (ligada) await page.addInitScript((chave) => localStorage.setItem('cinecartaz.tmdb', chave), CHAVE_FALSA);
  await page.route('https://image.tmdb.org/**', (route) => route.abort());
  await page.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="pt-BR"><title>Trailer</title></html>' }));
  await page.route('https://api.themoviedb.org/**', (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/authentication')) return route.fulfill({ json: { success: true } });
    if (url.pathname.endsWith('/discover/movie')) {
      return route.fulfill({ json: {
        page: 1, total_pages: 1,
        results: [{ id: 603, title: 'Matrix', original_title: 'The Matrix', release_date: '1999-03-31', vote_average: 8.2, vote_count: 26000, overview: 'Um hacker descobre a verdade.' }],
      } });
    }
    if (url.pathname.endsWith('/find/tt0133093')) return route.fulfill({ json: { movie_results: [{ id: 603 }] } });
    if (url.pathname.endsWith('/movie/603')) {
      return route.fulfill({ json: {
        id: 603, title: 'Matrix', original_title: 'The Matrix', release_date: '1999-03-31', runtime: 136,
        overview: 'Um programador descobre que o mundo é uma simulação.', genres: [{ id: 878, name: 'Ficção científica' }],
        vote_average: 8.2, vote_count: 26000,
        images: { backdrops: [] },
        credits: { crew: [{ job: 'Director', name: 'Lana Wachowski' }], cast: [{ name: 'Keanu Reeves' }] },
        videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'vKQi3bBA1y8', official: true, iso_639_1: 'pt', name: 'Trailer' }] },
        'watch/providers': { results: { BR: {
          link: 'https://www.themoviedb.org/movie/603-the-matrix/watch?locale=BR',
          flatrate: [{ provider_name: 'Max', display_priority: 1 }],
          rent: [{ provider_name: 'Apple TV', display_priority: 2 }],
        } } },
      } });
    }
    return route.fulfill({ status: 404, json: {} });
  });
}

/** Responde as buscas da OMDb com 11 filmes em duas páginas. A chave "recusada1" é recusada. */
export async function simularOmdb(page, { ligada = true } = {}) {
  if (ligada) await page.addInitScript(() => localStorage.setItem('cinecartaz.omdb', 'chavefalsa1'));
  const filmes = Array.from({ length: 11 }, (_, i) => ({
    Title: i ? `Matrix ${i + 1}` : 'The Matrix', Year: String(1999 + i), imdbID: i ? `tt100000${i}` : 'tt0133093', Type: 'movie', Poster: 'N/A',
  }));
  await page.route('https://www.omdbapi.com/**', (route) => {
    const { searchParams } = new URL(route.request().url());
    if (searchParams.get('apikey') !== 'chavefalsa1') {
      return route.fulfill({ status: 401, json: { Response: 'False', Error: 'Invalid API key!' } });
    }
    if (searchParams.get('i')) return route.fulfill({ json: { ...filmes[0], Response: 'True' } });
    const pagina = searchParams.get('page') === '2' ? filmes.slice(9) : filmes.slice(0, 10);
    return route.fulfill({ json: { Response: 'True', totalResults: '11', Search: pagina } });
  });
}

/** Falha se o axe-core achar problema sério ou crítico de acessibilidade (WCAG A e AA). */
export async function semErrosGraves(page, onde) {
  // Espera os esmaecimentos de entrada terminarem: no meio do esmaecer o axe
  // mede a cor já misturada com o fundo e acusa contraste baixo que não existe.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity)
    .map((a) => a.finished.catch(() => {}))));
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const graves = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  const resumo = graves.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join('\n  ')}`).join('\n');
  expect(graves, `Acessibilidade em ${onde}:\n${resumo}`).toEqual([]);
}
