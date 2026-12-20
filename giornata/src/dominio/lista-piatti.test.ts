import test from 'node:test';
import assert from 'node:assert/strict';
import { listaPiatti } from './lista-piatti.ts';
import type { MenuStagionale, Piatto } from './tipi.ts';

function piatto(id: string, nome: string): Piatto {
  return { id, nome, pasti: ['pranzo'], famiglia: 'vegetale', ingredienti: [] };
}

const catalogo = new Map([
  ['a', piatto('a', 'Zuppa di lenticchie')],
  ['b', piatto('b', 'Pasta e ceci')],
  ['c', piatto('c', 'Porridge')],
]);

const menu: MenuStagionale = {
  stagione: 'inverno',
  seme: 1,
  generatoIl: '2026-12-14',
  giorni: [
    {
      giorno: 'lunedi',
      voci: [
        { pasto: 'colazione', piattoId: 'c', alternative: [] },
        { pasto: 'pranzo', piattoId: 'b', alternative: [] },
      ],
    },
    {
      giorno: 'martedi',
      voci: [
        { pasto: 'colazione', piattoId: 'c', alternative: [] },
        { pasto: 'pranzo', piattoId: 'a', alternative: [] },
        { pasto: 'cena', piattoId: 'manca-dal-catalogo', alternative: [] },
      ],
    },
  ],
};

test('i piatti ripetuti si contano una volta sola, col numero', () => {
  const lista = listaPiatti(menu, catalogo);
  assert.deepEqual(
    lista.map((v) => [v.piatto.nome, v.quante]),
    [
      ['Porridge', 2],
      ['Pasta e ceci', 1],
      ['Zuppa di lenticchie', 1],
    ],
  );
});

test('un piatto che non è in catalogo non entra nella lista', () => {
  assert.ok(!listaPiatti(menu, catalogo).some((v) => v.piatto.id === 'manca-dal-catalogo'));
});

test('l’ordine è per pasto e poi per nome', () => {
  const lista = listaPiatti(menu, catalogo);
  assert.equal(lista[0]?.pasto, 'colazione');
  assert.equal(lista[1]?.pasto, 'pranzo');
});
