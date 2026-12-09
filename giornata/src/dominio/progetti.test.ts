import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggiungiVoce,
  aperte,
  avanzamento,
  candidatiPensiero,
  commutaVoce,
  completato,
  ordinaProgetti,
  pensieroDelGiorno,
  rimuoviVoce,
  voceDelGiorno,
} from './progetti.ts';
import type { Progetto } from './tipi.ts';

function progetto(parziale: Partial<Progetto> & { id: string; titolo: string }): Progetto {
  return {
    pensiero: true,
    archiviato: false,
    voci: [],
    creatoIl: '2026-11-01T10:00:00.000Z',
    aggiornatoIl: '2026-11-01T10:00:00.000Z',
    ...parziale,
  };
}

const viaggio = progetto({
  id: 'viaggio-marzo',
  titolo: 'Dove andare a marzo',
  periodo: 'marzo',
  voci: [
    { id: 'v1', testo: 'Guardare i voli', fatta: false },
    { id: 'v2', testo: 'Chiedere le ferie', fatta: true },
  ],
});

const regali = progetto({
  id: 'regali-natale',
  titolo: 'Regali di Natale',
  voci: [{ id: 'r1', testo: 'Lista delle persone', fatta: false }],
  aggiornatoIl: '2026-12-01T10:00:00.000Z',
});

const fatto = progetto({
  id: 'gomme',
  titolo: 'Cambio gomme',
  voci: [{ id: 'g1', testo: 'Prendere appuntamento', fatta: true }],
});

test('conta le voci aperte e l’avanzamento', () => {
  assert.equal(aperte(viaggio), 1);
  assert.equal(avanzamento(viaggio), 50);
  assert.equal(completato(viaggio), false);
  assert.equal(completato(fatto), true);
  assert.equal(avanzamento(progetto({ id: 'vuoto', titolo: 'Vuoto' })), 0);
});

test('spuntare una voce non tocca le altre e aggiorna la data', () => {
  const dopo = commutaVoce(viaggio, 'v1', '2026-12-09T08:00:00.000Z');
  assert.equal(dopo.voci[0]?.fatta, true);
  assert.equal(dopo.voci[1]?.fatta, true);
  assert.equal(dopo.aggiornatoIl, '2026-12-09T08:00:00.000Z');
  // L'originale resta intatto: niente mutazioni sotto il naso di nessuno.
  assert.equal(viaggio.voci[0]?.fatta, false);
});

test('si aggiungono e si tolgono voci', () => {
  const piu = aggiungiVoce(viaggio, { id: 'v3', testo: 'Cercare case', fatta: false }, '2026-12-09T08:00:00.000Z');
  assert.equal(piu.voci.length, 3);
  const meno = rimuoviVoce(piu, 'v1', '2026-12-09T09:00:00.000Z');
  assert.deepEqual(meno.voci.map((v) => v.id), ['v2', 'v3']);
});

test('l’ordine mette in cima i progetti vivi e non finiti', () => {
  const ordinati = ordinaProgetti([fatto, progetto({ ...viaggio, id: 'archiviato', archiviato: true }), regali, viaggio]);
  assert.deepEqual(ordinati.map((p) => p.id), ['regali-natale', 'viaggio-marzo', 'gomme', 'archiviato']);
});

test('nel pensiero del giorno finiscono solo i progetti vivi, segnati e non finiti', () => {
  const candidati = candidatiPensiero([
    viaggio,
    regali,
    fatto,
    progetto({ id: 'archiviato', titolo: 'Vecchio', archiviato: true }),
    progetto({ id: 'muto', titolo: 'Non pensarci', pensiero: false, voci: [{ id: 'm', testo: 'x', fatta: false }] }),
  ]);
  assert.deepEqual(candidati.map((p) => p.id), ['regali-natale', 'viaggio-marzo']);
});

test('un progetto senza righe dentro è comunque una cosa a cui pensare', () => {
  const appena = progetto({ id: 'appena-creato', titolo: 'Dove andare a marzo' });
  assert.deepEqual(candidatiPensiero([appena]).map((p) => p.id), ['appena-creato']);
  assert.equal(pensieroDelGiorno([appena], '2026-12-09')?.id, 'appena-creato');
  assert.equal(voceDelGiorno(appena, '2026-12-09'), undefined);
});

test('il pensiero resta lo stesso dentro la giornata e cambia col giro', () => {
  const elenco = [viaggio, regali];
  const oggi = pensieroDelGiorno(elenco, '2026-12-09');
  assert.equal(pensieroDelGiorno(elenco, '2026-12-09')?.id, oggi?.id);
  const giri = new Set([0, 1, 2, 3, 4, 5].map((g) => pensieroDelGiorno(elenco, '2026-12-09', g)?.id));
  assert.ok(giri.size > 1, 'il bottone "un’altra cosa" deve poter cambiare pensiero');
});

test('senza candidati non si inventa nessun pensiero', () => {
  assert.equal(pensieroDelGiorno([fatto], '2026-12-09'), undefined);
  assert.equal(pensieroDelGiorno([], '2026-12-09'), undefined);
});

test('la voce del giorno è sempre una voce ancora aperta', () => {
  const voce = voceDelGiorno(viaggio, '2026-12-09');
  assert.equal(voce?.id, 'v1');
  assert.equal(voceDelGiorno(fatto, '2026-12-09'), undefined);
});
