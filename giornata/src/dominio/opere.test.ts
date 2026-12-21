import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cerca,
  consiglia,
  leggiDettatura,
  lunghezzaDi,
  mondoDi,
  quanteDaFare,
  semePerConsiglio,
} from './opere.ts';
import type { Opera } from './opere.ts';

function opera(parti: Partial<Opera> & { id: string; titolo: string }): Opera {
  return {
    tipo: 'romanzo',
    generi: [],
    stato: 'da-fare',
    aggiuntoIl: '2026-12-21',
    ...parti,
  };
}

const elenco: Opera[] = [
  opera({ id: '1', titolo: 'Dune', tipo: 'romanzo', generi: ['fantascienza'], durata: 700 }),
  opera({ id: '2', titolo: 'Watchmen', tipo: 'graphic-novel', generi: ['supereroi'], durata: 416 }),
  opera({ id: '3', titolo: 'Arrival', tipo: 'film', generi: ['fantascienza'], durata: 116 }),
  opera({ id: '4', titolo: 'Fargo', tipo: 'serie', generi: ['giallo'], durata: 60, stato: 'finito', voto: 5 }),
  opera({ id: '5', titolo: 'Smoke', tipo: 'film', generi: ['drammatico'], durata: 112, autore: 'Wayne Wang' }),
];

test('film e serie stanno sullo schermo, il resto sulla carta', () => {
  assert.equal(mondoDi('film'), 'schermo');
  assert.equal(mondoDi('serie'), 'schermo');
  assert.equal(mondoDi('graphic-novel'), 'carta');
});

test('la lunghezza si misura in minuti sullo schermo e in pagine sulla carta', () => {
  // 116 minuti è un film di durata normale; 700 pagine è un librone.
  assert.equal(lunghezzaDi(elenco[2] as Opera), 'medio');
  assert.equal(lunghezzaDi(elenco[0] as Opera), 'lungo');
  assert.equal(lunghezzaDi(elenco[4] as Opera), 'medio');
  assert.equal(lunghezzaDi(opera({ id: 'x', titolo: 'Senza' })), undefined);
});

test('la ricerca guarda titolo e autore, senza badare a maiuscole', () => {
  assert.deepEqual(cerca(elenco, { testo: 'dune' }).map((o) => o.id), ['1']);
  assert.deepEqual(cerca(elenco, { testo: 'wayne' }).map((o) => o.id), ['5']);
});

test('i generi vanno in oppure, i tipi pure', () => {
  assert.deepEqual(cerca(elenco, { generi: ['fantascienza', 'giallo'] }).map((o) => o.id), ['1', '3', '4']);
  assert.deepEqual(cerca(elenco, { tipi: ['film', 'serie'] }).map((o) => o.id), ['3', '4', '5']);
});

test('chiedere qualcosa di corto lascia fuori chi non ha una lunghezza', () => {
  const con = [...elenco, opera({ id: '6', titolo: 'Boh', tipo: 'film' })];
  assert.ok(!cerca(con, { lunghezze: ['corto'] }).some((o) => o.id === '6'));
});

test('il consiglio pesca solo fra quelli non finiti', () => {
  const seme = semePerConsiglio('2026-12-21', 0);
  const scelti = consiglia(elenco, { tipi: ['film', 'serie'] }, seme, 4);
  assert.ok(!scelti.some((o) => o.stato === 'finito'));
  assert.equal(scelti.length, 2);
});

test('con lo stesso seme il consiglio è lo stesso, con un giro nuovo cambia', () => {
  const a = consiglia(elenco, {}, semePerConsiglio('2026-12-21', 0), 2);
  const b = consiglia(elenco, {}, semePerConsiglio('2026-12-21', 0), 2);
  const c = consiglia(elenco, {}, semePerConsiglio('2026-12-21', 1), 2);
  assert.deepEqual(a.map((o) => o.id), b.map((o) => o.id));
  assert.notDeepEqual(a.map((o) => o.id), c.map((o) => o.id));
});

test('una frase dettata si divide in titolo, tipo e generi', () => {
  const letto = leggiDettatura('il nome della rosa romanzo giallo');
  assert.equal(letto.titolo, 'Il nome della rosa');
  assert.equal(letto.tipo, 'romanzo');
  assert.deepEqual(letto.generi, ['giallo']);
});

test('«serie tv» vale come due parole sole', () => {
  const letto = leggiDettatura('the wire serie tv drammatico');
  assert.equal(letto.tipo, 'serie');
  assert.deepEqual(letto.generi, ['drammatico']);
  assert.equal(letto.titolo, 'The wire');
});

test('una parola di genere dentro al titolo non viene rubata', () => {
  const letto = leggiDettatura('il giallo di via dei fiori');
  assert.equal(letto.titolo, 'Il giallo di via dei fiori');
  assert.deepEqual(letto.generi, []);
});

test('quello che non si riconosce resta nel titolo', () => {
  const letto = leggiDettatura('kafka sulla spiaggia');
  assert.equal(letto.titolo, 'Kafka sulla spiaggia');
  assert.equal(letto.tipo, undefined);
});

test('si contano quelli ancora da fare, divisi per mondo', () => {
  assert.equal(quanteDaFare(elenco, 'carta'), 2);
  assert.equal(quanteDaFare(elenco, 'schermo'), 2);
});
