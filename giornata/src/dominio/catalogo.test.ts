import { strict as assert } from 'node:assert';
import test from 'node:test';
import { INGREDIENTI_SEED } from './ingredienti-seed.ts';
import { PIATTI_SEED } from './piatti-seed.ts';
import { ANTICIPO, VALORI } from './piatti-valori.ts';
import { kcalDa } from './nutrizione.ts';
import { fibraDi } from './fibra.ts';
import { PASTI } from './tipi.ts';

const IDS = new Set(PIATTI_SEED.map((piatto) => piatto.id));

test('ogni piatto ha ingredienti che esistono davvero', () => {
  const ingredienti = new Set(INGREDIENTI_SEED.map((i) => i.id));
  for (const piatto of PIATTI_SEED) {
    for (const id of piatto.ingredienti) {
      assert.ok(ingredienti.has(id), `${piatto.id} usa l'ingrediente sconosciuto ${id}`);
    }
  }
});

test('nessun piatto doppio', () => {
  assert.equal(IDS.size, PIATTI_SEED.length);
});

test('ogni piatto del catalogo ha i valori della porzione', () => {
  const senza = PIATTI_SEED.filter((piatto) => piatto.valori === undefined).map((piatto) => piatto.id);
  assert.deepEqual(senza, []);
});

test('valori e anticipo non parlano di piatti che non esistono', () => {
  assert.deepEqual(Object.keys(VALORI).filter((id) => !IDS.has(id)), []);
  assert.deepEqual([...ANTICIPO].filter((id) => !IDS.has(id)), []);
});

test('le porzioni stanno in un intervallo sensato per il loro pasto', () => {
  // Non è una bilancia: serve solo a scoprire uno zero o uno zero di troppo.
  const limiti: Record<string, [number, number]> = {
    colazione: [250, 700],
    spuntino: [80, 400],
    merenda: [80, 400],
    pranzo: [350, 950],
    // La soglia bassa della cena è volutamente permissiva: qualche piatto
    // leggero (finocchi e arance) esiste, e l'app lo segnala come «sotto».
    cena: [200, 900],
  };
  for (const piatto of PIATTI_SEED) {
    const kcal = kcalDa(piatto.valori ?? { proteine: 0, carboidrati: 0, grassi: 0 });
    for (const pasto of piatto.pasti) {
      const [minimo, massimo] = limiti[pasto] ?? [0, 2000];
      assert.ok(
        kcal >= minimo && kcal <= massimo,
        `${piatto.id}: ${kcal} kcal fuori da ${minimo}-${massimo} per ${pasto}`,
      );
    }
  }
});

test('ogni pasto ha abbastanza varianti da non annoiare', () => {
  for (const pasto of PASTI) {
    const quanti = PIATTI_SEED.filter((piatto) => piatto.pasti.includes(pasto)).length;
    assert.ok(quanti >= 10, `${pasto}: solo ${quanti} piatti`);
  }
});

test('ci sono piatti da preparare in anticipo in ogni pasto principale', () => {
  for (const pasto of ['colazione', 'pranzo', 'cena'] as const) {
    const quanti = PIATTI_SEED.filter((p) => p.pasti.includes(pasto) && p.anticipo === true).length;
    assert.ok(quanti >= 3, `${pasto}: solo ${quanti} piatti preparabili in anticipo`);
  }
});

test('a pranzo e a cena ogni piatto ha una proteina e una verdura', () => {
  const ruoli = new Map(INGREDIENTI_SEED.map((i) => [i.id, i.ruolo]));
  for (const piatto of PIATTI_SEED) {
    if (!piatto.pasti.includes('pranzo') && !piatto.pasti.includes('cena')) continue;
    const dentro = piatto.ingredienti.map((id) => ruoli.get(id));
    assert.ok(dentro.includes('proteina'), `${piatto.nome}: nessuna fonte proteica`);
    assert.ok(dentro.includes('verdura'), `${piatto.nome}: nessuna verdura`);
  }
});

test('la fibra dei piatti esce dagli ingredienti ed è plausibile', () => {
  for (const piatto of PIATTI_SEED) {
    if (piatto.valori === undefined) continue;
    assert.equal(piatto.valori.fibra, fibraDi(piatto.ingredienti), piatto.id);
    if (piatto.pasti.includes('pranzo') || piatto.pasti.includes('cena')) {
      assert.ok(piatto.valori.fibra >= 3, `${piatto.nome}: solo ${piatto.valori.fibra} g di fibra`);
    }
    assert.ok(piatto.valori.fibra <= 25, `${piatto.nome}: ${piatto.valori.fibra} g di fibra, troppi`);
  }
});
