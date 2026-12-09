import test from 'node:test';
import assert from 'node:assert/strict';
import { aggiorna, avvia, azzera, commuta, creaCrono, frazione, pausa, residuo } from './cronometro.ts';

const T0 = 1_765_000_000_000;

test('un passo a ripetizioni nasce già finito: non c’è nulla da contare', () => {
  const crono = creaCrono(0);
  assert.equal(crono.stato, 'finito');
  assert.equal(avvia(crono, T0).stato, 'finito');
});

test('il residuo si calcola dall’orologio, non dai tick', () => {
  const crono = avvia(creaCrono(40), T0);
  assert.equal(residuo(crono, T0 + 10_000), 30_000);
  // Schermo bloccato per un minuto: al ritorno il tempo è finito davvero.
  assert.equal(residuo(crono, T0 + 60_000), 0);
});

test('la pausa congela il residuo e la ripresa riparte da lì', () => {
  const inCorso = avvia(creaCrono(40), T0);
  const fermo = pausa(inCorso, T0 + 15_000);
  assert.equal(fermo.stato, 'in-pausa');
  assert.equal(residuo(fermo, T0 + 60_000), 25_000);
  const ripreso = avvia(fermo, T0 + 60_000);
  assert.equal(residuo(ripreso, T0 + 70_000), 15_000);
});

test('commuta fa partire e fermare lo stesso cronometro', () => {
  const uno = commuta(creaCrono(30), T0);
  assert.equal(uno.stato, 'in-corso');
  assert.equal(commuta(uno, T0 + 1000).stato, 'in-pausa');
});

test('il passaggio a finito si annuncia una volta sola', () => {
  const crono = avvia(creaCrono(10), T0);
  const primo = aggiorna(crono, T0 + 10_000);
  assert.equal(primo.appenaFinito, true);
  assert.equal(primo.crono.stato, 'finito');
  assert.equal(aggiorna(primo.crono, T0 + 20_000).appenaFinito, false);
});

test('azzerare riporta il cronometro alla durata del passo', () => {
  const usato = avvia(creaCrono(45), T0);
  assert.equal(residuo(azzera(usato), T0 + 99_000), 45_000);
});

test('la frazione passata va da zero a uno', () => {
  const crono = avvia(creaCrono(60), T0);
  assert.equal(frazione(crono, T0), 0);
  assert.equal(frazione(crono, T0 + 30_000), 0.5);
  assert.equal(frazione(crono, T0 + 120_000), 1);
  assert.equal(frazione(creaCrono(0), T0), 0);
});
