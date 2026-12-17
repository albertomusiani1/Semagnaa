/**
 * Avvio: carica i dati dal telefono, applica il tema, accende le rotte e
 * disegna. Tutto il resto vive nei segnali.
 */
import { render } from 'preact';
import { App } from './app.tsx';
import './stile/global.css';
import { registraServiceWorker } from './aggiornamento.ts';
import { momentoDi } from './componenti/Fascia.tsx';
import { ascoltaRotte } from './rotte.ts';
import { aggiornaOggi, aggiornaOra, applicaTema, carica, dati } from './stato/negozio.ts';

/** Il colore dell'app segue l'ora: mattina arancio, giorno blu, sera viola. */
function applicaMomento(): void {
  document.documentElement.dataset['momento'] = momentoDi(new Date().getHours());
  aggiornaOra();
}

async function avvia(): Promise<void> {
  await carica();
  applicaTema(dati.tema.value);
  applicaMomento();
  ascoltaRotte();

  // Il momento cambia da solo mentre l'app resta aperta.
  setInterval(applicaMomento, 60_000);

  // Tornando sull'app dopo mezzanotte la data deve essere quella giusta.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return;
    aggiornaOggi();
    applicaMomento();
  });

  registraServiceWorker();
}

const radice = document.getElementById('app');
if (radice !== null) render(<App />, radice);
void avvia();
