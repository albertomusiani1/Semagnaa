import { strict as assert } from 'node:assert';
import test from 'node:test';
import { FASCE, fasceCoerenti, fasciaDi, giaPassato, pastoDiAdesso, eOraAllenamento } from './orari.ts';

test('le fasce coprono tutti i pasti senza accavallarsi', () => {
  assert.equal(fasceCoerenti(), true);
});

test('ogni ora cade nel pasto giusto', () => {
  assert.equal(pastoDiAdesso(8), 'colazione');
  assert.equal(pastoDiAdesso(10), 'colazione');
  assert.equal(pastoDiAdesso(11), 'spuntino');
  assert.equal(pastoDiAdesso(12), 'pranzo');
  assert.equal(pastoDiAdesso(14), 'pranzo');
  assert.equal(pastoDiAdesso(15), 'merenda');
  assert.equal(pastoDiAdesso(17), 'merenda');
  assert.equal(pastoDiAdesso(18), 'cena');
  assert.equal(pastoDiAdesso(23), 'cena');
});

test('prima delle otto vale la colazione', () => {
  assert.equal(pastoDiAdesso(0), 'colazione');
  assert.equal(pastoDiAdesso(7), 'colazione');
});

test('la fascia di un pasto si può leggere', () => {
  assert.deepEqual(fasciaDi('spuntino'), { pasto: 'spuntino', da: 11, a: 12 });
  assert.equal(FASCE.length, 5);
});

test('un pasto è passato solo dopo la sua fascia', () => {
  assert.equal(giaPassato('colazione', 10), false);
  assert.equal(giaPassato('colazione', 11), true);
  assert.equal(giaPassato('cena', 23), false);
});

test('l’ora dell’allenamento sta prima della cena', () => {
  assert.equal(eOraAllenamento(16), false);
  assert.equal(eOraAllenamento(17), true);
  assert.equal(eOraAllenamento(19), true);
  assert.equal(eOraAllenamento(20), false);
});
