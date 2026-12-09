/** Normalizzazioni di testo: ricerca e confronti senza accenti né maiuscole. */
export function normalizza(valore: string): string {
  return valore
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Taglia e compatta gli spazi: i campi liberi non devono sporcare i dati. */
export function pulisci(valore: string): string {
  return valore.replace(/\s+/g, ' ').trim();
}

/** `90` -> `1:30`, `45` -> `0:45`. Per i timer e le durate degli esercizi. */
export function minutiSecondi(secondi: number): string {
  const totali = Math.max(0, Math.round(secondi));
  const min = Math.floor(totali / 60);
  const sec = totali % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}
