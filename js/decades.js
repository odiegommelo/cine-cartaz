// Décadas disponíveis na bilheteria e utilitários puros (sem DOM).

export const DECADES = [
  { id: '70', label: 'Anos 70', start: 1970, end: 1979, motto: 'Tubarões, padrinhos e uma galáxia distante' },
  { id: '80', label: 'Anos 80', start: 1980, end: 1989, motto: 'Viagens no tempo e aventuras de bicicleta' },
  { id: '90', label: 'Anos 90', start: 1990, end: 1999, motto: 'Dinossauros, naufrágios e pílulas vermelhas' },
  { id: '00', label: 'Anos 2000', start: 2000, end: 2009, motto: 'Anéis, cidades e cavaleiros das trevas' },
  { id: '10', label: 'Anos 2010', start: 2010, end: 2019, motto: 'Sonhos dentro de sonhos e estradas de fúria' },
];

export function getDecade(id) {
  return DECADES.find((d) => d.id === String(id)) ?? null;
}

export function yearsOf(decade) {
  const years = [];
  for (let y = decade.start; y <= decade.end; y += 1) years.push(y);
  return years;
}

/** Intervalo de datas para a consulta: a década inteira ou só um ano dela. */
export function dateRange(decade, year = null) {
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
export function currencyFor(year) {
  const y = Number(year);
  if (y < 1986) return { symbol: 'Cr$', name: 'Cruzeiro' };
  if (y < 1989) return { symbol: 'Cz$', name: 'Cruzado' };
  if (y < 1990) return { symbol: 'NCz$', name: 'Cruzado Novo' };
  if (y < 1993) return { symbol: 'Cr$', name: 'Cruzeiro' };
  if (y < 1994) return { symbol: 'CR$', name: 'Cruzeiro Real' };
  return { symbol: 'R$', name: 'Real' };
}

/** Hash simples e estável (FNV-1a) para gerar sala, fileira e poltrona. */
export function stableHash(value) {
  let h = 0x811c9dc5;
  const s = String(value);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Dados do ingresso de um filme: sempre os mesmos para o mesmo filme. */
export function ticketFor(movie) {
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
export function decadaDoAno(ano) {
  const n = Number(ano);
  return DECADES.find((d) => n >= d.start && n <= d.end)?.id ?? null;
}
