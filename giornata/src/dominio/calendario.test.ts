import test from 'node:test';
import assert from 'node:assert/strict';
import {
  lunediDi,
  spostaGiorni, dataISO, eStagione, giornoDi, stagioneDi, ultimiGiorni } from './calendario.ts';

test('la data ISO è quella locale, non UTC', () => {
  // 23:30 del 9 dicembre in Italia è ancora il 9, anche se a Londra no.
  assert.equal(dataISO(new Date(2026, 11, 9, 23, 30)), '2026-12-09');
  assert.equal(dataISO(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
});

test('la settimana comincia di lunedì', () => {
  assert.equal(giornoDi('2026-12-07'), 'lunedi');
  assert.equal(giornoDi('2026-12-09'), 'mercoledi');
  assert.equal(giornoDi('2026-12-13'), 'domenica');
});

test('le stagioni seguono il calendario pratico', () => {
  assert.equal(stagioneDi('2026-03-21'), 'primavera');
  assert.equal(stagioneDi('2026-05-31'), 'primavera');
  assert.equal(stagioneDi('2026-07-04'), 'estate');
  assert.equal(stagioneDi('2026-10-15'), 'autunno');
  assert.equal(stagioneDi('2026-12-09'), 'inverno');
  assert.equal(stagioneDi('2027-02-01'), 'inverno');
});

test('riconosce una stagione scritta a mano', () => {
  assert.equal(eStagione('estate'), true);
  assert.equal(eStagione('mezza-stagione'), false);
});

test('gli ultimi giorni partono da oggi e vanno indietro', () => {
  assert.deepEqual(ultimiGiorni(3, '2026-03-02'), ['2026-03-02', '2026-03-01', '2026-02-28']);
});

test('il lunedì della settimana è lo stesso per tutti i giorni di quella settimana', () => {
  // 2026-12-20 è una domenica: il suo lunedì è il 14.
  assert.equal(lunediDi('2026-12-20'), '2026-12-14');
  assert.equal(lunediDi('2026-12-14'), '2026-12-14');
  assert.equal(lunediDi('2026-12-17'), '2026-12-14');
  // La settimana dopo cambia chiave.
  assert.equal(lunediDi('2026-12-21'), '2026-12-21');
});

test('spostare i giorni passa i confini di mese e di anno', () => {
  assert.equal(spostaGiorni('2026-12-31', 1), '2027-01-01');
  assert.equal(spostaGiorni('2027-01-01', -1), '2026-12-31');
  assert.equal(spostaGiorni('2026-12-14', 7), '2026-12-21');
});
