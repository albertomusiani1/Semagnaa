/**
 * Logica degli allenamenti: piano della settimana, costruzione della
 * sessione guidata, storico. Modulo puro e testato: nessun DOM, nessuno
 * storage, nessuna stringa di interfaccia.
 */
import { GIORNI, TIPI_ALLENAMENTO } from './tipi.ts';
import type {
  Allenamento,
  Blocco,
  Esercizio,
  Giorno,
  Impegno,
  Sessione,
  Stagione,
  TipoAllenamento,
} from './tipi.ts';

/** Cosa c'è in ogni giorno della settimana. */
export type Piano = Readonly<Record<Giorno, Impegno>>;

/**
 * Piano di partenza: lunedì basket, poi tre allenamenti distribuiti.
 * In primavera e in estate il sabato diventa corsa.
 */
export const PIANO_PREDEFINITO: Piano = {
  lunedi: 'basket',
  martedi: 'classico',
  mercoledi: 'riposo',
  giovedi: 'animal',
  venerdi: 'riposo',
  sabato: 'hiit',
  domenica: 'riposo',
};

export function eTipoAllenamento(valore: string): valore is TipoAllenamento {
  return (TIPI_ALLENAMENTO as readonly string[]).includes(valore);
}

/** Quanti allenamenti veri prevede il piano (il basket non si conta qui). */
export function allenamentiPrevisti(piano: Piano): number {
  return GIORNI.filter((giorno) => eTipoAllenamento(piano[giorno])).length;
}

/**
 * Un allenamento è proponibile in questa stagione?
 * La corsa, per scelta del proprietario, esiste solo in primavera e estate.
 */
export function inStagione(allenamento: Allenamento, stagione: Stagione): boolean {
  return allenamento.soloStagioni === undefined || allenamento.soloStagioni.includes(stagione);
}

/**
 * Il piano, letto per una stagione precisa: ciò che è fuori stagione viene
 * sostituito dall'allenamento classico, invece di sparire.
 */
export function pianoDiStagione(
  piano: Piano,
  allenamenti: readonly Allenamento[],
  stagione: Stagione,
): Piano {
  const perId = new Map(allenamenti.map((a) => [a.id, a]));
  const corretto: Record<Giorno, Impegno> = { ...piano };
  for (const giorno of GIORNI) {
    const impegno = piano[giorno];
    if (!eTipoAllenamento(impegno)) continue;
    const allenamento = perId.get(impegno);
    if (allenamento !== undefined && !inStagione(allenamento, stagione)) corretto[giorno] = 'classico';
  }
  return corretto;
}

/* --- Sessione guidata ----------------------------------------------------- */

export type TipoPasso = 'esercizio' | 'riposo' | 'pausa-giro';

export interface Passo {
  tipo: TipoPasso;
  /** Nome dell'esercizio, o dell'esercizio che arriva dopo la pausa. */
  nome: string;
  blocco: string;
  /** Giro corrente e giri totali del blocco: "giro 2 di 3". */
  giro: number;
  giriTotali: number;
  durataSec?: number;
  ripetizioni?: number;
  perLato?: boolean;
  video?: string;
  nota?: string;
}

export interface OpzioniSessione {
  /** Si può saltare la mobilità quando si è di corsa. */
  senzaMobilita?: boolean;
  /** Blocchi da saltare, per id. */
  bloccoEscluso?: readonly string[];
}

function passoEsercizio(esercizio: Esercizio, blocco: Blocco, giro: number): Passo {
  const passo: Passo = {
    tipo: 'esercizio',
    nome: esercizio.nome,
    blocco: blocco.nome,
    giro,
    giriTotali: blocco.giri,
  };
  if (esercizio.durataSec !== undefined) passo.durataSec = esercizio.durataSec;
  if (esercizio.ripetizioni !== undefined) passo.ripetizioni = esercizio.ripetizioni;
  if (esercizio.perLato === true) passo.perLato = true;
  if (esercizio.video !== undefined) passo.video = esercizio.video;
  if (esercizio.nota !== undefined) passo.nota = esercizio.nota;
  return passo;
}

/**
 * Srotola l'allenamento in una fila di passi: esercizio, riposo, esercizio...
 * L'ultimo riposo di ogni giro diventa la pausa fra i giri, e alla fine non
 * si resta mai in pausa: l'ultimo passo è sempre un esercizio.
 */
export function costruisciSessione(allenamento: Allenamento, opzioni: OpzioniSessione = {}): Passo[] {
  const esclusi = new Set(opzioni.bloccoEscluso ?? []);
  if (opzioni.senzaMobilita === true) esclusi.add('mobilita');

  const passi: Passo[] = [];
  const blocchi = allenamento.blocchi.filter((blocco) => !esclusi.has(blocco.id) && blocco.esercizi.length > 0);

  blocchi.forEach((blocco, indiceBlocco) => {
    for (let giro = 1; giro <= Math.max(1, blocco.giri); giro += 1) {
      blocco.esercizi.forEach((esercizio, indiceEsercizio) => {
        passi.push(passoEsercizio(esercizio, blocco, giro));

        const ultimoDelGiro = indiceEsercizio === blocco.esercizi.length - 1;
        const ultimoGiro = giro === Math.max(1, blocco.giri);
        const ultimoBlocco = indiceBlocco === blocchi.length - 1;

        if (ultimoDelGiro && ultimoGiro && ultimoBlocco) return; // fine: niente pausa finale
        if (ultimoDelGiro && ultimoGiro) {
          const prossimo = blocchi[indiceBlocco + 1];
          const nome = prossimo?.esercizi[0]?.nome ?? '';
          if (blocco.riposoTraGiriSec > 0) {
            passi.push({
              tipo: 'pausa-giro',
              nome,
              blocco: prossimo?.nome ?? blocco.nome,
              giro: 1,
              giriTotali: prossimo?.giri ?? 1,
              durataSec: blocco.riposoTraGiriSec,
            });
          }
          return;
        }
        if (ultimoDelGiro) {
          if (blocco.riposoTraGiriSec > 0) {
            passi.push({
              tipo: 'pausa-giro',
              nome: blocco.esercizi[0]?.nome ?? '',
              blocco: blocco.nome,
              giro: giro + 1,
              giriTotali: blocco.giri,
              durataSec: blocco.riposoTraGiriSec,
            });
          }
          return;
        }
        if (esercizio.riposoSec > 0) {
          passi.push({
            tipo: 'riposo',
            nome: blocco.esercizi[indiceEsercizio + 1]?.nome ?? '',
            blocco: blocco.nome,
            giro,
            giriTotali: blocco.giri,
            durataSec: esercizio.riposoSec,
          });
        }
      });
    }
  });

  return passi;
}

/**
 * Durata stimata in minuti. Gli esercizi a ripetizioni non hanno un tempo:
 * si contano tre secondi a ripetizione, che è una stima onesta e serve solo
 * a dire "sono venti minuti", non a cronometrare.
 */
export const SECONDI_PER_RIPETIZIONE = 3;

export function durataStimataMinuti(passi: readonly Passo[]): number {
  const secondi = passi.reduce((totale, passo) => {
    if (passo.durataSec !== undefined) return totale + passo.durataSec;
    if (passo.ripetizioni !== undefined) {
      const lati = passo.perLato === true ? 2 : 1;
      return totale + passo.ripetizioni * lati * SECONDI_PER_RIPETIZIONE;
    }
    return totale;
  }, 0);
  return Math.max(1, Math.round(secondi / 60));
}

/** Quanti esercizi veri contiene la sessione (le pause non si contano). */
export function quantiEsercizi(passi: readonly Passo[]): number {
  return passi.filter((passo) => passo.tipo === 'esercizio').length;
}

/**
 * Quanti esercizi diversi contiene la scheda: i giri ripetono gli stessi
 * movimenti, e contarli tutti gonfierebbe il numero senza dire niente.
 */
export function quantiEserciziDistinti(passi: readonly Passo[]): number {
  return new Set(passi.filter((passo) => passo.tipo === 'esercizio').map((passo) => passo.nome)).size;
}

/* --- Storico -------------------------------------------------------------- */

/** Le sessioni di una data, dalla più recente in cima. */
export function sessioniDi(sessioni: readonly Sessione[], data: string): Sessione[] {
  return sessioni.filter((sessione) => sessione.data === data);
}

export function fattoOggi(sessioni: readonly Sessione[], data: string, impegno: Impegno): boolean {
  return sessioni.some((sessione) => sessione.data === data && sessione.impegno === impegno);
}

/** Aggiunge o toglie la spunta di un impegno in una data: è un interruttore. */
export function commutaSessione(
  sessioni: readonly Sessione[],
  nuova: Sessione,
): Sessione[] {
  const giaFatto = fattoOggi(sessioni, nuova.data, nuova.impegno);
  if (giaFatto) {
    return sessioni.filter((s) => !(s.data === nuova.data && s.impegno === nuova.impegno));
  }
  return [...sessioni, nuova].sort((a, b) => b.data.localeCompare(a.data));
}

/** Quante sessioni (allenamenti + basket) negli ultimi giorni indicati. */
export function conteggioPeriodo(sessioni: readonly Sessione[], giorni: readonly string[]): number {
  const dentro = new Set(giorni);
  return sessioni.filter((sessione) => dentro.has(sessione.data)).length;
}
