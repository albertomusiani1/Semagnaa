import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PIANO_PREDEFINITO,
  allenamentiPrevisti,
  commutaSessione,
  conteggioPeriodo,
  costruisciSessione,
  durataStimataMinuti,
  fattoOggi,
  inStagione,
  pianoDiStagione,
  quantiEsercizi,
} from './allenamenti.ts';
import { ALLENAMENTI_SEED, ALLENAMENTI_PER_ID } from './allenamenti-seed.ts';
import type { Allenamento } from './tipi.ts';

const classico = ALLENAMENTI_PER_ID.get('classico') as Allenamento;
const animal = ALLENAMENTI_PER_ID.get('animal') as Allenamento;
const corsa = ALLENAMENTI_PER_ID.get('corsa') as Allenamento;

test('il piano predefinito prevede tre allenamenti più il basket', () => {
  assert.equal(allenamentiPrevisti(PIANO_PREDEFINITO), 3);
  assert.equal(PIANO_PREDEFINITO.lunedi, 'basket');
});

test('la corsa esiste solo in primavera e in estate', () => {
  assert.equal(inStagione(corsa, 'primavera'), true);
  assert.equal(inStagione(corsa, 'estate'), true);
  assert.equal(inStagione(corsa, 'autunno'), false);
  assert.equal(inStagione(classico, 'inverno'), true);
});

test('un piano con la corsa d’inverno ricade sul classico', () => {
  const piano = { ...PIANO_PREDEFINITO, sabato: 'corsa' as const };
  assert.equal(pianoDiStagione(piano, ALLENAMENTI_SEED, 'estate').sabato, 'corsa');
  assert.equal(pianoDiStagione(piano, ALLENAMENTI_SEED, 'inverno').sabato, 'classico');
  assert.equal(pianoDiStagione(piano, ALLENAMENTI_SEED, 'inverno').lunedi, 'basket');
});

test('la sessione alterna esercizi e pause e non finisce in pausa', () => {
  const passi = costruisciSessione(classico);
  assert.ok(passi.length > 10);
  assert.equal(passi[0]?.tipo, 'esercizio');
  assert.equal(passi[passi.length - 1]?.tipo, 'esercizio');
  for (let i = 1; i < passi.length; i += 1) {
    if (passi[i]?.tipo !== 'esercizio') assert.equal(passi[i - 1]?.tipo, 'esercizio');
  }
});

test('ogni giro di ogni blocco viene srotolato', () => {
  const passi = costruisciSessione(animal, { senzaMobilita: true });
  // Tre blocchi da tre movimenti, due giri ciascuno.
  assert.equal(quantiEsercizi(passi), 3 * 3 * 2);
  assert.deepEqual(
    [...new Set(passi.filter((p) => p.tipo === 'esercizio').map((p) => p.giro))].sort(),
    [1, 2],
  );
});

test('la mobilità si può saltare', () => {
  const con = costruisciSessione(classico);
  const senza = costruisciSessione(classico, { senzaMobilita: true });
  assert.ok(quantiEsercizi(con) - quantiEsercizi(senza) === 3);
  assert.ok(!senza.some((passo) => passo.blocco === 'Mobilità'));
});

test('le pause annunciano l’esercizio che arriva', () => {
  const passi = costruisciSessione(animal, { senzaMobilita: true });
  for (const [indice, passo] of passi.entries()) {
    if (passo.tipo === 'esercizio') continue;
    assert.equal(passo.nome, passi[indice + 1]?.nome, 'la pausa deve annunciare il passo successivo');
    assert.ok((passo.durataSec ?? 0) > 0);
  }
});

test('la durata stimata è nell’ordine di grandezza giusto', () => {
  for (const allenamento of ALLENAMENTI_SEED) {
    const minuti = durataStimataMinuti(costruisciSessione(allenamento));
    assert.ok(minuti >= 10 && minuti <= 90, `${allenamento.nome}: ${minuti} minuti`);
  }
});

test('ogni video degli esercizi è uno short di YouTube senza parametri', () => {
  for (const allenamento of ALLENAMENTI_SEED) {
    for (const blocco of allenamento.blocchi) {
      for (const esercizio of blocco.esercizi) {
        if (esercizio.video === undefined) continue;
        assert.match(esercizio.video, /^https:\/\/www\.youtube\.com\/shorts\/[A-Za-z0-9_-]+$/);
      }
    }
  }
});

test('la spunta di un impegno è un interruttore', () => {
  const vuoto: never[] = [];
  const conBasket = commutaSessione(vuoto, { data: '2026-12-07', impegno: 'basket' });
  assert.equal(fattoOggi(conBasket, '2026-12-07', 'basket'), true);
  const senza = commutaSessione(conBasket, { data: '2026-12-07', impegno: 'basket' });
  assert.equal(senza.length, 0);
});

test('basket e allenamento possono convivere nello stesso giorno', () => {
  let sessioni = commutaSessione([], { data: '2026-12-07', impegno: 'basket' });
  sessioni = commutaSessione(sessioni, { data: '2026-12-07', impegno: 'classico', minuti: 35 });
  assert.equal(sessioni.length, 2);
  assert.equal(conteggioPeriodo(sessioni, ['2026-12-07']), 2);
  assert.equal(conteggioPeriodo(sessioni, ['2026-12-06']), 0);
});
