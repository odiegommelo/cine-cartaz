// Minha fileira: filmes guardados no navegador e a maratona montada com eles.
// Também o sorteio da bilheteria. Nada aqui toca o DOM, para dar para testar.

export const FILEIRA_CHAVE = 'cinecartaz.fileira';
export const FILEIRA_MAX = 12;
export const DURACAO_PADRAO = 110; // minutos, quando o filme não informa
export const ID_VALIDO = /^[\w-]{1,40}$/;

/** Só o necessário para listar o filme e montar a maratona. */
export function resumoFilme(filme, decada) {
  return {
    id: String(filme.id),
    title: String(filme.title ?? 'Sem título'),
    year: filme.year ?? null,
    decade: decada ?? filme.decade ?? null,
    runtime: filme.runtime ?? null,
  };
}

export function lerFileira(storage) {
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

export function salvarFileira(storage, lista) {
  try {
    storage?.setItem(FILEIRA_CHAVE, JSON.stringify(lista.slice(0, FILEIRA_MAX)));
    return true;
  } catch {
    return false; // navegador sem armazenamento: vale só nesta visita
  }
}

export function naFileira(lista, id) {
  return lista.some((f) => f.id === String(id));
}

/** Guarda ou tira o filme. Devolve uma lista nova; a fileira tem lugar para 12. */
export function alternarNaFileira(lista, resumo) {
  if (naFileira(lista, resumo.id)) return lista.filter((f) => f.id !== resumo.id);
  if (lista.length >= FILEIRA_MAX) return lista;
  return [...lista, resumo];
}

export function removerDaFileira(lista, id) {
  return lista.filter((f) => f.id !== String(id));
}

/** 19h05, 00h40: o relógio dá a volta depois da meia-noite. */
export function formatarHora(minutos) {
  const m = ((Math.round(minutos) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}`;
}

export function formatarDuracao(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

/**
 * Sessões em sequência, com intervalo entre um filme e outro.
 * Começa às 19h por padrão, como uma soirée.
 */
export function programarMaratona(filmes, { inicio = 19 * 60, intervalo = 15 } = {}) {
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

export function hashMaratona(ids) {
  const validos = ids.map(String).filter((id) => ID_VALIDO.test(id)).slice(0, FILEIRA_MAX);
  return validos.length ? `#/maratona/${validos.join(',')}` : '#/fileira';
}

/** Um item ao acaso; rng é injetável para os testes. */
export function sortear(lista, rng = Math.random) {
  if (!lista?.length) return null;
  const i = Math.min(lista.length - 1, Math.floor(rng() * lista.length));
  return lista[i];
}
