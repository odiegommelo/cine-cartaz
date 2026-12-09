import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECADES, getDecade, yearsOf, dateRange, currencyFor, ticketFor } from '../js/decades.js';

test('cada década tem dez anos, em ordem', () => {
  for (const d of DECADES) {
    assert.equal(d.end - d.start, 9);
    assert.equal(yearsOf(d).length, 10);
  }
  assert.deepEqual(DECADES.map((d) => d.id), ['70', '80', '90', '00', '10']);
});

test('getDecade aceita texto ou número e devolve null para o resto', () => {
  assert.equal(getDecade('80').start, 1980);
  assert.equal(getDecade(90).start, 1990);
  assert.equal(getDecade('60'), null);
});

test('dateRange cobre a década inteira ou um ano só', () => {
  const d = getDecade('80');
  assert.deepEqual(dateRange(d), { from: '1980-01-01', to: '1989-12-31' });
  assert.deepEqual(dateRange(d, 1984), { from: '1984-01-01', to: '1984-12-31' });
  assert.throws(() => dateRange(d, 1994), RangeError);
});

test('currencyFor segue as moedas brasileiras', () => {
  assert.equal(currencyFor(1977).symbol, 'Cr$');
  assert.equal(currencyFor(1986).symbol, 'Cz$');
  assert.equal(currencyFor(1989).symbol, 'NCz$');
  assert.equal(currencyFor(1991).symbol, 'Cr$');
  assert.equal(currencyFor(1993).symbol, 'CR$');
  assert.equal(currencyFor(1994).symbol, 'R$');
  assert.equal(currencyFor(2015).symbol, 'R$');
});

test('ticketFor é estável para o mesmo filme e respeita os limites', () => {
  const a = ticketFor({ id: '105', year: 1985 });
  const b = ticketFor({ id: '105', year: 1985 });
  assert.deepEqual(a, b);
  assert.ok(a.sala >= 1 && a.sala <= 4);
  assert.ok(a.poltrona >= 1 && a.poltrona <= 24);
  assert.match(a.fileira, /^[A-N]$/);
  assert.match(a.valor, /^Cr\$ \d+,00$/);
  assert.equal(a.numero.length, 6);
});

test('decadaDoAno acha a década de um ano', async () => {
  const { decadaDoAno } = await import('../js/decades.js');
  assert.equal(decadaDoAno(1984), '80');
  assert.equal(decadaDoAno(2009), '00');
  assert.equal(decadaDoAno(1950), null);
  assert.equal(decadaDoAno(null), null);
});
