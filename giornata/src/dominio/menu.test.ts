import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_RIPETIZIONE,
  copertura,
  generaMenu,
  ingredienteAttivo,
  ingredientiAttivi,
  piattoDisponibile,
} from './menu.ts';
import { INGREDIENTI_SEED } from './ingredienti-seed.ts';
import { PIATTI_SEED, PIATTI_PER_ID } from './piatti-seed.ts';
import { GIORNI, PASTI, STAGIONI } from './tipi.ts';
import { PROFILO_PREDEFINITO, kcalDa, obiettivi, obiettiviPasti } from './nutrizione.ts';
import type { Famiglia, Ingrediente, Piatto, Stagione } from './tipi.ts';

const zucca: Ingrediente = { id: 'zucca', nome: 'Zucca', ruolo: 'verdura', stagioni: ['autunno', 'inverno'] };
const pasta: Ingrediente = { id: 'pasta', nome: 'Pasta', ruolo: 'carboidrato', stagioni: [...STAGIONI] };

test('un ingrediente fuori stagione non è attivo', () => {
  assert.equal(ingredienteAttivo(zucca, 'autunno', {}), true);
  assert.equal(ingredienteAttivo(zucca, 'estate', {}), false);
});

test('lo spegnimento del proprietario vince sulla stagione prevista', () => {
  assert.equal(ingredienteAttivo(zucca, 'inverno', { zucca: ['inverno'] }), false);
  assert.equal(ingredienteAttivo(zucca, 'autunno', { zucca: ['inverno'] }), true);
});

test('un piatto è disponibile solo con tutti gli ingredienti attivi', () => {
  const piatto: Piatto = {
    id: 'pasta-zucca',
    nome: 'Pasta con la zucca',
    pasti: ['pranzo'],
    famiglia: 'vegetale',
    ingredienti: ['pasta', 'zucca'],
  };
  const inAutunno = ingredientiAttivi([pasta, zucca], 'autunno', {});
  const inEstate = ingredientiAttivi([pasta, zucca], 'estate', {});
  assert.equal(piattoDisponibile(piatto, inAutunno), true);
  assert.equal(piattoDisponibile(piatto, inEstate), false);
});

test('ogni stagione del catalogo copre tutti i pasti', () => {
  for (const stagione of STAGIONI) {
    const conti = copertura(PIATTI_SEED, INGREDIENTI_SEED, stagione);
    for (const pasto of PASTI) {
      assert.ok(conti[pasto] >= 5, `${stagione}/${pasto}: solo ${conti[pasto]} piatti`);
    }
  }
});

function menuDi(stagione: Stagione, seme = 7) {
  return generaMenu(PIATTI_SEED, INGREDIENTI_SEED, stagione, seme);
}

test('il menù copre sette giorni e cinque pasti', () => {
  const menu = menuDi('inverno');
  assert.equal(menu.giorni.length, GIORNI.length);
  for (const giorno of menu.giorni) {
    assert.equal(giorno.voci.length, PASTI.length);
  }
});

test('a parità di seme il menù è identico', () => {
  assert.deepEqual(menuDi('primavera', 42), menuDi('primavera', 42));
});

test('semi diversi danno menù diversi', () => {
  assert.notDeepEqual(menuDi('primavera', 1), menuDi('primavera', 999));
});

test('ogni piatto proposto è di stagione', () => {
  for (const stagione of STAGIONI) {
    const attivi = ingredientiAttivi(INGREDIENTI_SEED, stagione, {});
    for (const giorno of menuDi(stagione).giorni) {
      for (const voce of giorno.voci) {
        const piatto = PIATTI_PER_ID.get(voce.piattoId);
        assert.ok(piatto, `piatto sconosciuto: ${voce.piattoId}`);
        assert.ok(piattoDisponibile(piatto, attivi), `${piatto.nome} non è di ${stagione}`);
        assert.ok(piatto.pasti.includes(voce.pasto), `${piatto.nome} non va a ${voce.pasto}`);
      }
    }
  }
});

test('le alternative stanno nello stesso pasto e non ripetono il piatto scelto', () => {
  for (const giorno of menuDi('estate').giorni) {
    for (const voce of giorno.voci) {
      assert.ok(voce.alternative.length >= 1);
      assert.ok(!voce.alternative.includes(voce.piattoId));
      for (const id of voce.alternative) {
        assert.ok(PIATTI_PER_ID.get(id)?.pasti.includes(voce.pasto));
      }
    }
  }
});

test('pranzo e cena non ripetono la stessa famiglia nello stesso giorno', () => {
  for (const stagione of STAGIONI) {
    for (const giorno of menuDi(stagione).giorni) {
      const pranzo = giorno.voci.find((v) => v.pasto === 'pranzo');
      const cena = giorno.voci.find((v) => v.pasto === 'cena');
      const famigliaPranzo = PIATTI_PER_ID.get(pranzo?.piattoId ?? '')?.famiglia;
      const famigliaCena = PIATTI_PER_ID.get(cena?.piattoId ?? '')?.famiglia;
      assert.notEqual(famigliaPranzo, famigliaCena, `${stagione}/${giorno.giorno}: ${String(famigliaPranzo)} due volte`);
    }
  }
});

test('nessun piatto principale si ripete nella stessa settimana', () => {
  for (const stagione of STAGIONI) {
    const visti: string[] = [];
    for (const giorno of menuDi(stagione).giorni) {
      for (const voce of giorno.voci) {
        if (voce.pasto !== 'pranzo' && voce.pasto !== 'cena') continue;
        assert.ok(!visti.includes(voce.piattoId), `${voce.piattoId} ripetuto in ${stagione}`);
        visti.push(voce.piattoId);
      }
    }
  }
});

test('la settimana resta varia: almeno quattro famiglie diverse nei piatti principali', () => {
  for (const stagione of STAGIONI) {
    const famiglie = new Set<Famiglia>();
    for (const giorno of menuDi(stagione).giorni) {
      for (const voce of giorno.voci) {
        if (voce.pasto !== 'pranzo' && voce.pasto !== 'cena') continue;
        const famiglia = PIATTI_PER_ID.get(voce.piattoId)?.famiglia;
        if (famiglia !== undefined) famiglie.add(famiglia);
      }
    }
    assert.ok(famiglie.size >= 4, `${stagione}: solo ${famiglie.size} famiglie`);
  }
});

test('spegnere un ingrediente toglie di mezzo i piatti che lo usano', () => {
  const menu = generaMenu(PIATTI_SEED, INGREDIENTI_SEED, 'inverno', 3, {}, { pasta: [...STAGIONI] });
  const usati = menu.giorni.flatMap((g) => g.voci.flatMap((v) => [v.piattoId, ...v.alternative]));
  for (const id of usati) {
    assert.ok(!(PIATTI_PER_ID.get(id)?.ingredienti.includes('pasta') ?? false), `${id} usa ancora la pasta`);
  }
});

test('si possono spegnere spuntino e merenda', () => {
  const menu = generaMenu(PIATTI_SEED, INGREDIENTI_SEED, 'autunno', 5, {
    pasti: ['colazione', 'pranzo', 'cena'],
  });
  for (const giorno of menu.giorni) {
    assert.deepEqual(
      giorno.voci.map((v) => v.pasto),
      ['colazione', 'pranzo', 'cena'],
    );
  }
});

test('senza piatti disponibili il menù resta vuoto invece di inventare', () => {
  const menu = generaMenu([], INGREDIENTI_SEED, 'estate', 1);
  assert.equal(menu.giorni.length, GIORNI.length);
  assert.equal(menu.giorni.every((g) => g.voci.length === 0), true);
});

test('con gli obiettivi calorici le giornate si avvicinano al fabbisogno', () => {
  const giorno = obiettivi(PROFILO_PREDEFINITO);
  const perPasto = obiettiviPasti(giorno, PASTI);
  const mire = Object.fromEntries(
    PASTI.map((p) => [p, { kcal: perPasto[p].kcal, proteine: perPasto[p].proteine }]),
  );

  const totali = (opzioni: Parameters<typeof generaMenu>[4]) =>
    generaMenu(PIATTI_SEED, INGREDIENTI_SEED, 'inverno', 42, opzioni).giorni.map((g) =>
      g.voci.reduce((somma, voce) => {
        const valori = PIATTI_PER_ID.get(voce.piattoId)?.valori;
        return somma + (valori === undefined ? 0 : kcalDa(valori));
      }, 0),
    );

  const senza = totali({});
  const con = totali({ mire });
  const media = (n: readonly number[]) => n.reduce((a, b) => a + b, 0) / n.length;
  // Non arriva al bersaglio (le porzioni non le decide l'app) ma ci va più vicino.
  assert.ok(media(con) > media(senza), `${media(con)} non supera ${media(senza)}`);
  for (const totale of con) assert.ok(totale > 1800, `giornata da ${totale} kcal`);
});

test('a pranzo e a cena non torna lo stesso ingrediente', () => {
  for (const stagione of STAGIONI) {
    for (const seme of [1, 7, 42]) {
      const menu = generaMenu(PIATTI_SEED, INGREDIENTI_SEED, stagione, seme);
      for (const giorno of menu.giorni) {
        const pranzo = giorno.voci.find((v) => v.pasto === 'pranzo');
        const cena = giorno.voci.find((v) => v.pasto === 'cena');
        if (pranzo === undefined || cena === undefined) continue;
        const uno = PIATTI_PER_ID.get(pranzo.piattoId);
        const due = PIATTI_PER_ID.get(cena.piattoId);
        if (uno === undefined || due === undefined) continue;
        const comuni = uno.ingredienti.filter(
          (id) => due.ingredienti.includes(id) && !BASE_RIPETIZIONE.has(id),
        );
        assert.deepEqual(comuni, [], `${stagione}/${seme} ${giorno.giorno}: ${uno.nome} + ${due.nome}`);
      }
    }
  }
});
