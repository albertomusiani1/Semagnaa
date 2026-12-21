/**
 * Dettatura: si tiene premuto, si dice il titolo, l'app scrive.
 *
 * Usa il riconoscimento vocale del browser (niente servizi nostri, niente
 * chiavi). Non c'è ovunque — su iOS e su Firefox spesso manca — quindi
 * `voceDisponibile()` dice se vale la pena mostrare il microfono: dove non
 * c'è, si scrive a mano e basta.
 */
interface Riconoscitore extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
}

type CostruttoreRiconoscitore = new () => Riconoscitore;

function costruttore(): CostruttoreRiconoscitore | undefined {
  const finestra = globalThis as unknown as {
    SpeechRecognition?: CostruttoreRiconoscitore;
    webkitSpeechRecognition?: CostruttoreRiconoscitore;
  };
  return finestra.SpeechRecognition ?? finestra.webkitSpeechRecognition;
}

export function voceDisponibile(): boolean {
  return costruttore() !== undefined;
}

export interface Dettato {
  /** Quello che il browser ha capito, già unito in una frase sola. */
  frase: string;
}

/**
 * Ascolta una frase sola e la restituisce. Si ferma da sola quando si
 * smette di parlare; `annulla()` la interrompe prima.
 */
export function ascolta(
  suDetto: (frase: string, definitivo: boolean) => void,
  suFine: (errore?: string) => void,
): { annulla: () => void } {
  const Classe = costruttore();
  if (Classe === undefined) {
    suFine('non-disponibile');
    return { annulla: () => undefined };
  }

  const riconoscitore = new Classe();
  riconoscitore.lang = 'it-IT';
  riconoscitore.continuous = false;
  // Le parziali servono a far vedere che sta ascoltando davvero.
  riconoscitore.interimResults = true;

  riconoscitore.addEventListener('result', (evento) => {
    const risultati = (evento as unknown as { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> })
      .results;
    let frase = '';
    let definitivo = false;
    for (let i = 0; i < risultati.length; i += 1) {
      const risultato = risultati[i];
      if (risultato === undefined) continue;
      frase += risultato[0]?.transcript ?? '';
      if (risultato.isFinal) definitivo = true;
    }
    suDetto(frase.trim(), definitivo);
  });

  riconoscitore.addEventListener('error', (evento) => {
    suFine((evento as unknown as { error?: string }).error ?? 'errore');
  });
  riconoscitore.addEventListener('end', () => suFine());

  try {
    riconoscitore.start();
  } catch {
    suFine('errore');
  }

  return { annulla: () => riconoscitore.abort() };
}
