import test from 'node:test';
import assert from 'node:assert/strict';
import { FAMIGLIE, contaPerFamiglia, diFamiglia, famigliaDi, tagCanonico } from './famiglie.ts';
import { normalizzaNome } from './testo.ts';
import { ricettaFinta } from './fixtures-test.ts';

const pollo = ricettaFinta({ id: 'pollo', titolo: 'Pollo al limone', tags: ['forno', 'carne'] });
const branzino = ricettaFinta({ id: 'branzino', titolo: 'Branzino al sale', tags: ['pesce', 'ospiti'] });
const tonno = ricettaFinta({ id: 'tonno', titolo: 'Tonno e cipolle', tags: ['Tonno'] });
const frittata = ricettaFinta({ id: 'frittata', titolo: 'Frittata', tags: ['uova', 'veloce'] });
const insalata = ricettaFinta({ id: 'insalata', titolo: 'Insalata', tags: ['vegano', 'crudo'] });
const risotto = ricettaFinta({ id: 'risotto', titolo: 'Risotto allo zafferano', tags: ['classico'] });

const ARCHIVIO = [pollo, branzino, tonno, frittata, insalata, risotto];

test('la famiglia si legge dai tag', () => {
  assert.equal(famigliaDi(pollo, normalizzaNome), 'carne');
  assert.equal(famigliaDi(branzino, normalizzaNome), 'pesce');
  assert.equal(famigliaDi(frittata, normalizzaNome), 'uova-formaggi');
  assert.equal(famigliaDi(insalata, normalizzaNome), 'verdure');
});

test('i sinonimi e le maiuscole non contano', () => {
  assert.equal(famigliaDi(tonno, normalizzaNome), 'pesce');
  const maiale = ricettaFinta({ id: 'maiale', titolo: 'Arista', tags: ['MAIALE'] });
  assert.equal(famigliaDi(maiale, normalizzaNome), 'carne');
});

test('senza tag di famiglia la ricetta non ha famiglia', () => {
  assert.equal(famigliaDi(risotto, normalizzaNome), null);
});

test('con piu tag vince il piu specifico', () => {
  // "vegetariano" sta su mezza dispensa: non deve battere "pollo".
  const doppio = ricettaFinta({ id: 'doppio', titolo: 'Doppio', tags: ['vegetariano', 'pollo'] });
  assert.equal(famigliaDi(doppio, normalizzaNome), 'carne');
});

test('il conteggio salta le famiglie vuote e mette Altro in fondo', () => {
  const gruppi = contaPerFamiglia(ARCHIVIO, normalizzaNome);
  assert.deepEqual(gruppi, [
    { famiglia: 'carne', quante: 1 },
    { famiglia: 'pesce', quante: 2 },
    { famiglia: 'uova-formaggi', quante: 1 },
    { famiglia: 'verdure', quante: 1 },
    { famiglia: null, quante: 1 },
  ]);
  assert.deepEqual(contaPerFamiglia([], normalizzaNome), []);
  // Nessun gruppo "Altro" se tutte le ricette sono classificate.
  const tutte = contaPerFamiglia([pollo, insalata], normalizzaNome);
  assert.equal(tutte.some((g) => g.famiglia === null), false);
});

test('diFamiglia pesca il gruppo giusto, Altro compreso', () => {
  assert.deepEqual(diFamiglia(ARCHIVIO, 'pesce', normalizzaNome).map((r) => r.id), ['branzino', 'tonno']);
  assert.deepEqual(diFamiglia(ARCHIVIO, null, normalizzaNome).map((r) => r.id), ['risotto']);
});

test('ogni famiglia ha un tag canonico da proporre nell editor', () => {
  for (const famiglia of FAMIGLIE) {
    const tag = tagCanonico(famiglia);
    assert.equal(tag.length > 0, true);
    // Il tag canonico deve riportare davvero alla sua famiglia.
    assert.equal(famigliaDi(ricettaFinta({ id: famiglia, titolo: famiglia, tags: [tag] }), normalizzaNome), famiglia);
  }
});
