import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FILEIRA_CHAVE, FILEIRA_MAX, lerFileira, salvarFileira, naFileira, alternarNaFileira,
  removerDaFileira, resumoFilme, formatarHora, formatarDuracao, programarMaratona, hashMaratona, sortear,
} from '../js/fileira.js';

function armazenamentoFalso(inicial = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k) => (k in dados ? dados[k] : null),
    setItem: (k, v) => { dados[k] = String(v); },
  };
}

const iluminado = resumoFilme({ id: 'demo-80-4', title: 'O Iluminado', year: 1980, runtime: 144, overview: 'x' }, '80');
const matrix = resumoFilme({ id: 603, title: 'Matrix', year: 1999, runtime: 136 }, '90');

test('resumo guarda só o necessário', () => {
  assert.deepEqual(iluminado, { id: 'demo-80-4', title: 'O Iluminado', year: 1980, decade: '80', runtime: 144 });
  assert.equal(matrix.id, '603');
});

test('guardar, tirar e o limite de 12 lugares', () => {
  let lista = alternarNaFileira([], iluminado);
  assert.ok(naFileira(lista, 'demo-80-4'));
  lista = alternarNaFileira(lista, iluminado);
  assert.equal(lista.length, 0);

  const cheia = Array.from({ length: FILEIRA_MAX }, (_, i) => ({ ...matrix, id: String(i) }));
  assert.equal(alternarNaFileira(cheia, iluminado).length, FILEIRA_MAX);
  assert.equal(removerDaFileira(cheia, '0').length, FILEIRA_MAX - 1);
});

test('lê e salva no armazenamento, descartando lixo', () => {
  const st = armazenamentoFalso();
  assert.deepEqual(lerFileira(st), []);
  assert.ok(salvarFileira(st, [iluminado, matrix]));
  assert.deepEqual(lerFileira(st), [iluminado, matrix]);

  const sujo = armazenamentoFalso({ [FILEIRA_CHAVE]: JSON.stringify([iluminado, { id: '<x>', title: 'a' }, null, { id: '1' }]) });
  assert.deepEqual(lerFileira(sujo), [iluminado]);
  assert.deepEqual(lerFileira(armazenamentoFalso({ [FILEIRA_CHAVE]: '{quebrado' })), []);
  assert.deepEqual(lerFileira(null), []);
});

test('horas e durações no formato do cinema', () => {
  assert.equal(formatarHora(19 * 60), '19h00');
  assert.equal(formatarHora(24 * 60 + 40), '00h40');
  assert.equal(formatarDuracao(136), '2h16');
  assert.equal(formatarDuracao(120), '2h');
  assert.equal(formatarDuracao(45), '45 min');
});

test('maratona encadeia as sessões com intervalo', () => {
  const m = programarMaratona([iluminado, matrix]);
  assert.equal(m.sessoes[0].comeca, '19h00');
  assert.equal(m.sessoes[0].termina, '21h24');
  assert.equal(m.sessoes[1].comeca, '21h39');
  assert.equal(m.termina, '23h55');
  assert.equal(m.totalMinutos, 144 + 15 + 136);
  assert.equal(m.viraNoite, false);

  const semDuracao = programarMaratona([{ ...matrix, runtime: null }, iluminado], { inicio: 22 * 60 });
  assert.equal(semDuracao.sessoes[0].estimada, true);
  assert.equal(semDuracao.viraNoite, true);
  assert.deepEqual(programarMaratona([]).sessoes, []);
});

test('link da maratona só leva ids válidos', () => {
  assert.equal(hashMaratona(['603', 'demo-80-4']), '#/maratona/603,demo-80-4');
  assert.equal(hashMaratona(['<script>']), '#/fileira');
});

test('sorteio usa o gerador injetado e lida com lista vazia', () => {
  const lista = ['a', 'b', 'c'];
  assert.equal(sortear(lista, () => 0), 'a');
  assert.equal(sortear(lista, () => 0.99), 'c');
  assert.equal(sortear(lista, () => 1), 'c');
  assert.equal(sortear([]), null);
});
