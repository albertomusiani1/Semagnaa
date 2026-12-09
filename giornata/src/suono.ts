/**
 * Un bip corto quando il cronometro finisce. WebAudio, niente file da
 * scaricare: l'app resta senza risorse esterne e funziona offline.
 *
 * Il contesto audio si crea solo al primo tocco (i browser lo bloccano
 * finché non c'è un gesto), e se non si può fare non succede niente: il
 * suono è un di più, non una funzione.
 */
let contesto: AudioContext | null = null;

export function preparaSuono(): void {
  if (contesto !== null) return;
  try {
    contesto = new AudioContext();
  } catch {
    contesto = null;
  }
}

export function bip(acuto = false): void {
  preparaSuono();
  if (contesto === null) return;
  try {
    void contesto.resume();
    const oscillatore = contesto.createOscillator();
    const volume = contesto.createGain();
    oscillatore.frequency.value = acuto ? 880 : 620;
    oscillatore.type = 'sine';
    volume.gain.setValueAtTime(0.0001, contesto.currentTime);
    volume.gain.exponentialRampToValueAtTime(0.2, contesto.currentTime + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.0001, contesto.currentTime + 0.25);
    oscillatore.connect(volume).connect(contesto.destination);
    oscillatore.start();
    oscillatore.stop(contesto.currentTime + 0.3);
  } catch {
    /* il suono non è indispensabile */
  }
}
