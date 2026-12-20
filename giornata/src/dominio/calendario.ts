/**
 * Date, giorni e stagioni. Modulo puro: nessun DOM, nessuno storage.
 *
 * Le stagioni seguono il calendario "pratico" (marzo-maggio primavera e così
 * via), non quello astronomico: a tavola conta quello.
 */
import { GIORNI, STAGIONI } from './tipi.ts';
import type { Giorno, Stagione } from './tipi.ts';

/** Data di oggi in formato ISO locale (`2026-12-09`), non UTC. */
export function dataISO(quando: Date = new Date()): string {
  const anno = quando.getFullYear();
  const mese = String(quando.getMonth() + 1).padStart(2, '0');
  const giorno = String(quando.getDate()).padStart(2, '0');
  return `${anno}-${mese}-${giorno}`;
}

/** `2026-12-09` -> `mercoledi`. */
export function giornoDi(iso: string): Giorno {
  const [anno, mese, giorno] = iso.split('-').map(Number);
  const data = new Date(anno ?? 1970, (mese ?? 1) - 1, giorno ?? 1);
  // getDay(): 0 = domenica. Qui la settimana comincia di lunedì.
  const indice = (data.getDay() + 6) % 7;
  return GIORNI[indice] as Giorno;
}

export function stagioneDi(iso: string): Stagione {
  const mese = Number(iso.split('-')[1] ?? 1);
  if (mese >= 3 && mese <= 5) return 'primavera';
  if (mese >= 6 && mese <= 8) return 'estate';
  if (mese >= 9 && mese <= 11) return 'autunno';
  return 'inverno';
}

export function eStagione(valore: string): valore is Stagione {
  return (STAGIONI as readonly string[]).includes(valore);
}

/** Data lunga in italiano: `mercoledì 9 dicembre`. */
export function dataLunga(iso: string, formatta: Intl.DateTimeFormat): string {
  const [anno, mese, giorno] = iso.split('-').map(Number);
  return formatta.format(new Date(anno ?? 1970, (mese ?? 1) - 1, giorno ?? 1));
}

/** Sposta una data di `quanti` giorni (anche indietro). */
export function spostaGiorni(iso: string, quanti: number): string {
  const [anno, mese, giorno] = iso.split('-').map(Number);
  const data = new Date(anno ?? 1970, (mese ?? 1) - 1, giorno ?? 1);
  data.setDate(data.getDate() + quanti);
  return dataISO(data);
}

/**
 * Il lunedì della settimana di una data: è la chiave con cui si tiene da
 * parte il menù di quella settimana.
 */
export function lunediDi(iso: string): string {
  return spostaGiorni(iso, -GIORNI.indexOf(giornoDi(iso)));
}

/** Gli ultimi `quanti` giorni, dal più recente: serve allo storico. */
export function ultimiGiorni(quanti: number, da: string): string[] {
  const [anno, mese, giorno] = da.split('-').map(Number);
  const base = new Date(anno ?? 1970, (mese ?? 1) - 1, giorno ?? 1);
  const giorni: string[] = [];
  for (let i = 0; i < quanti; i += 1) {
    const data = new Date(base);
    data.setDate(base.getDate() - i);
    giorni.push(dataISO(data));
  }
  return giorni;
}
