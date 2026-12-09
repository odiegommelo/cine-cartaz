import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { empacotar, DESTINO } from '../scripts/empacotar.mjs';

test('js/cine-cartaz.js está em dia com os módulos (rode npm run empacotar)', () => {
  assert.equal(readFileSync(DESTINO, 'utf8'), empacotar());
});

test('o pacote não tem import nem export, para rodar como script comum', () => {
  const pacote = empacotar();
  assert.doesNotMatch(pacote, /^\s*(import|export)\s/m);
});
