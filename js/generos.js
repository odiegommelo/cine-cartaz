// Gêneros do filtro do saguão. Cada um sabe o id no TMDB e os nomes usados
// no catálogo de demonstração, para o filtro valer com e sem chave.

export const GENEROS = [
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

export function getGenero(slug) {
  return GENEROS.find((g) => g.slug === slug) ?? null;
}

function nomesDoGenero(genero) {
  return genero.nomesDemo ?? [genero.nome];
}

/** Filmes do catálogo de demonstração que pertencem ao gênero. */
export function filtrarPorGenero(filmes, slug) {
  const genero = getGenero(slug);
  if (!genero) return filmes;
  const nomes = nomesDoGenero(genero);
  return filmes.filter((filme) => (filme.genres ?? []).some((n) => nomes.includes(n)));
}

/** Gêneros que têm pelo menos um filme na lista (para não oferecer filtro vazio). */
export function generosPresentes(filmes) {
  return GENEROS.filter((g) => filtrarPorGenero(filmes, g.slug).length > 0);
}
