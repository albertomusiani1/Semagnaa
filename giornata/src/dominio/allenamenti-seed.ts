/**
 * I quattro allenamenti di partenza, più il blocco di mobilità condiviso.
 *
 * Tempi, pause e numero di giri sono una prima proposta ragionevole: si
 * correggono dall'app (Allenamenti → Modifica) senza toccare il codice, e le
 * modifiche vivono nell'archivio locale.
 *
 * I link ai video sono gli short indicati dal proprietario, ripuliti dai
 * parametri di condivisione. L'app non li carica mai da sola: si aprono in
 * un'altra scheda solo quando si tocca il bottone "video", così l'app resta
 * utilizzabile offline e non parla con nessun dominio terzo da sola.
 *
 * I nomi degli esercizi presi dai video sono segnaposto numerati: i video non
 * sono stati guardati da chi ha scritto questo file, quindi si rinominano
 * dall'app una volta visti.
 */
import type { Allenamento, Blocco, Esercizio } from './tipi.ts';

const YT = 'https://www.youtube.com/shorts/';

function es(
  id: string,
  nome: string,
  carico: { durataSec?: number; ripetizioni?: number; perLato?: boolean },
  riposoSec: number,
  extra: { video?: string; nota?: string } = {},
): Esercizio {
  const base: Esercizio = { id, nome, riposoSec };
  if (carico.durataSec !== undefined) base.durataSec = carico.durataSec;
  if (carico.ripetizioni !== undefined) base.ripetizioni = carico.ripetizioni;
  if (carico.perLato === true) base.perLato = true;
  if (extra.video !== undefined) base.video = extra.video;
  if (extra.nota !== undefined) base.nota = extra.nota;
  return base;
}

/** Mobilità: tre video, si usano come riscaldamento o come defaticamento. */
export const MOBILITA: Blocco = {
  id: 'mobilita',
  nome: 'Mobilità',
  giri: 1,
  riposoTraGiriSec: 0,
  esercizi: [
    es('mob-1', 'Mobilità 1', { durataSec: 60 }, 15, {
      video: `${YT}m3f6eA9_xak`,
      nota: 'Rinomina l’esercizio dopo aver visto il video.',
    }),
    es('mob-2', 'Mobilità 2', { durataSec: 60 }, 15, {
      video: `${YT}tsmX6-ImIcI`,
      nota: 'Rinomina l’esercizio dopo aver visto il video.',
    }),
    es('mob-3', 'Mobilità 3', { durataSec: 60 }, 15, {
      video: `${YT}1CgBsA7hRJM`,
      nota: 'Rinomina l’esercizio dopo aver visto il video.',
    }),
  ],
};

const VIDEO_ANIMAL: readonly string[] = [
  'JtAaQYipUqQ',
  'sG0NKF6gtvw',
  '8h_N2MGQgGs',
  'S_hog1FcuNQ',
  'EeSYQJDIiwo',
  'wKpHnlOVQlM',
  'P_AFwLq52GI',
  'QjOv8l9TzmE',
  'kDiwrjT2wHg',
];

/** Nove movimenti, divisi in tre terzine per non fare un blocco infinito. */
function blocchiAnimal(): Blocco[] {
  const esercizi = VIDEO_ANIMAL.map((codice, indice) =>
    es(`animal-${indice + 1}`, `Movimento ${indice + 1}`, { durataSec: 40 }, 20, {
      video: `${YT}${codice}`,
      nota: 'Rinomina l’esercizio dopo aver visto il video.',
    }),
  );
  return [0, 1, 2].map((gruppo) => ({
    id: `animal-blocco-${gruppo + 1}`,
    nome: `Serie ${gruppo + 1}`,
    giri: 2,
    riposoTraGiriSec: 60,
    esercizi: esercizi.slice(gruppo * 3, gruppo * 3 + 3),
  }));
}

export const ALLENAMENTI_SEED: readonly Allenamento[] = [
  {
    id: 'classico',
    nome: 'Allenamento classico',
    sottotitolo: 'Corpo libero: spinta, gambe, core',
    blocchi: [
      MOBILITA,
      {
        id: 'classico-gambe',
        nome: 'Gambe',
        giri: 3,
        riposoTraGiriSec: 90,
        esercizi: [
          es('affondi', 'Affondi', { ripetizioni: 12, perLato: true }, 45),
          es('squat', 'Squat', { ripetizioni: 20 }, 45),
          es('ponte', 'Ponte', { ripetizioni: 15 }, 60, { nota: 'Glutei, spinta dai talloni.' }),
        ],
      },
      {
        id: 'classico-spinta',
        nome: 'Spinta e trazione',
        giri: 3,
        riposoTraGiriSec: 90,
        esercizi: [
          es('flessioni', 'Flessioni normali', { ripetizioni: 12 }, 45),
          es('flessioni-diamante', 'Flessioni diamante o a lato', { ripetizioni: 10 }, 45),
          es('flessioni-allungate', 'Flessioni allungate', { ripetizioni: 10 }, 45),
          es('flessioni-aperte', 'Flessioni aperte o manubri: bicipiti, spalle, tirate', { ripetizioni: 12 }, 60),
          es('verticale', 'Verticale contro il muro', { durataSec: 40 }, 60, { nota: 'Tenuta, non salti.' }),
        ],
      },
      {
        id: 'classico-core',
        nome: 'Core',
        giri: 3,
        riposoTraGiriSec: 60,
        esercizi: [
          es('addominali', 'Addominali', { ripetizioni: 20 }, 30),
          es('dorsali', 'Dorsali', { ripetizioni: 15 }, 30),
          es('ginocchia-braccia', 'Ginocchia alle braccia, rapide', { durataSec: 30 }, 30),
          es('plank', 'Plank o L-sit sulle braccia', { durataSec: 45 }, 45),
        ],
      },
    ],
  },
  {
    id: 'animal',
    nome: 'Animal movement',
    sottotitolo: 'Nove movimenti a terra, fluidi e lenti',
    blocchi: [MOBILITA, ...blocchiAnimal()],
  },
  {
    id: 'hiit',
    nome: 'HIIT',
    sottotitolo: '40 secondi di lavoro, 20 di pausa',
    blocchi: [
      MOBILITA,
      {
        id: 'hiit-blocco',
        nome: 'Giro HIIT',
        giri: 4,
        riposoTraGiriSec: 90,
        esercizi: [
          es('burpees', 'Burpees', { durataSec: 40 }, 20),
          es('ginocchia-alte', 'Corsa sul posto a ginocchia alte', { durataSec: 40 }, 20),
          es('jump-squat', 'Squat saltato', { durataSec: 40 }, 20),
          es('mountain-climber', 'Mountain climber', { durataSec: 40 }, 20),
          es('affondi-saltati', 'Affondi saltati', { durataSec: 40 }, 20),
          es('plank-jack', 'Plank jack', { durataSec: 40 }, 20),
        ],
      },
    ],
  },
  {
    id: 'corsa',
    nome: 'Corsa',
    sottotitolo: 'Solo primavera ed estate, fuori',
    soloStagioni: ['primavera', 'estate'],
    blocchi: [
      {
        id: 'corsa-riscaldamento',
        nome: 'Riscaldamento',
        giri: 1,
        riposoTraGiriSec: 0,
        esercizi: [es('corsa-cammino', 'Cammino veloce', { durataSec: 300 }, 0)],
      },
      {
        id: 'corsa-centrale',
        nome: 'Corsa continua',
        giri: 1,
        riposoTraGiriSec: 0,
        esercizi: [
          es('corsa-facile', 'Corsa facile', { durataSec: 1500 }, 60, {
            nota: 'Ritmo da conversazione: si deve poter parlare.',
          }),
        ],
      },
      {
        id: 'corsa-allunghi',
        nome: 'Allunghi',
        giri: 5,
        riposoTraGiriSec: 0,
        esercizi: [es('allungo', 'Allungo', { durataSec: 20 }, 40)],
      },
      {
        id: 'corsa-defaticamento',
        nome: 'Defaticamento',
        giri: 1,
        riposoTraGiriSec: 0,
        esercizi: [es('corsa-cammino-finale', 'Cammino', { durataSec: 300 }, 0)],
      },
      MOBILITA,
    ],
  },
];

export const ALLENAMENTI_PER_ID: ReadonlyMap<string, Allenamento> = new Map(
  ALLENAMENTI_SEED.map((allenamento) => [allenamento.id, allenamento]),
);
