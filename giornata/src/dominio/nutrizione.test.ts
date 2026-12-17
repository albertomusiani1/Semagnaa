import { strict as assert } from 'node:assert';
import test from 'node:test';
import {
  PAL,
  PROFILO_PREDEFINITO,
  QUOTE,
  fabbisogno,
  giudizio,
  kcalDa,
  metabolismoBasale,
  obiettivi,
  obiettivoPasto,
  quotePasti,
  senzaValori,
  sommaValori,
  valoriDi,
} from './nutrizione.ts';
import { PASTI } from './tipi.ts';
import type { Piatto } from './tipi.ts';

test('le calorie vengono dai macronutrienti, non da un numero a parte', () => {
  assert.equal(kcalDa({ proteine: 10, carboidrati: 20, grassi: 5 }), 40 + 80 + 45);
});

test('il metabolismo basale segue Mifflin-St Jeor', () => {
  // Uomo 30 anni, 75 kg, 178 cm: 10*75 + 6.25*178 - 5*30 + 5 = 1717,5
  assert.equal(metabolismoBasale(PROFILO_PREDEFINITO), 1718);
  // La stessa persona, donna: 166 kcal in meno.
  assert.equal(metabolismoBasale({ ...PROFILO_PREDEFINITO, sesso: 'donna' }), 1718 - 166);
});

test('il fabbisogno è il basale moltiplicato per il livello di attività', () => {
  const atteso = Math.round((metabolismoBasale(PROFILO_PREDEFINITO) * PAL.alta) / 10) * 10;
  assert.equal(fabbisogno(PROFILO_PREDEFINITO), atteso);
  assert.ok(fabbisogno({ ...PROFILO_PREDEFINITO, attivita: 'bassa' }) < fabbisogno(PROFILO_PREDEFINITO));
});

test('gli obiettivi tornano con le calorie del fabbisogno', () => {
  const o = obiettivi(PROFILO_PREDEFINITO);
  assert.equal(o.proteine, Math.round(75 * 1.6));
  assert.ok(Math.abs(kcalDa(o) - o.kcal) <= 10, `kcal dai macro ${kcalDa(o)} contro ${o.kcal}`);
  assert.ok(o.carboidrati > 0);
});

test('più peso e più attività chiedono più calorie e più proteine', () => {
  const piccolo = obiettivi({ ...PROFILO_PREDEFINITO, peso: 60, attivita: 'bassa' });
  const grande = obiettivi({ ...PROFILO_PREDEFINITO, peso: 90, attivita: 'molto-alta' });
  assert.ok(grande.kcal > piccolo.kcal);
  assert.ok(grande.proteine > piccolo.proteine);
});

test('le quote dei pasti fanno uno, anche spegnendone qualcuno', () => {
  const tutte = quotePasti(PASTI);
  assert.ok(Math.abs(PASTI.reduce((s, p) => s + tutte[p], 0) - 1) < 1e-9);

  const senzaSpuntini = quotePasti(['colazione', 'pranzo', 'cena']);
  assert.equal(senzaSpuntini.spuntino, 0);
  assert.ok(Math.abs(senzaSpuntini.colazione + senzaSpuntini.pranzo + senzaSpuntini.cena - 1) < 1e-9);
  // Spegnendo gli spuntini, gli altri pasti crescono.
  assert.ok(senzaSpuntini.pranzo > QUOTE.pranzo);
});

test('l’obiettivo di un pasto è la sua fetta della giornata', () => {
  const giorno = obiettivi(PROFILO_PREDEFINITO);
  const pranzo = obiettivoPasto(giorno, 0.3);
  assert.equal(pranzo.kcal, Math.round(giorno.kcal * 0.3));
});

test('i valori si sommano e i piatti senza valori si contano', () => {
  const con = (id: string, valori: Piatto['valori']): Piatto => ({
    id,
    nome: id,
    pasti: ['cena'],
    ingredienti: [],
    famiglia: 'misto',
    ...(valori === undefined ? {} : { valori }),
  });
  const piatti = [
    con('a', { proteine: 10, carboidrati: 20, grassi: 5, fibra: 3 }),
    con('b', { proteine: 5, carboidrati: 10, grassi: 5, fibra: 4 }),
    con('c', undefined),
    undefined,
  ];
  assert.deepEqual(valoriDi(piatti), { proteine: 15, carboidrati: 30, grassi: 10, fibra: 7 });
  assert.equal(senzaValori(piatti), 2);
  assert.deepEqual(sommaValori([]), { proteine: 0, carboidrati: 0, grassi: 0, fibra: 0 });
});

test('il giudizio ha una tolleranza, perché sono linee guida', () => {
  assert.equal(giudizio(100, 100), 'ok');
  assert.equal(giudizio(90, 100), 'ok');
  assert.equal(giudizio(70, 100), 'sotto');
  assert.equal(giudizio(130, 100), 'sopra');
  assert.equal(giudizio(0, 0), 'sotto');
});
