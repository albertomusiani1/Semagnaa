/**
 * Service worker: registrazione e avviso quando c'è una versione nuova.
 *
 * L'app non si aggiorna sotto i piedi: quando il worker nuovo è pronto
 * compare un avviso e si ricarica solo quando lo si tocca. In mezzo a una
 * sessione di allenamento un ricaricamento a sorpresa sarebbe odioso.
 */
import { signal } from '@preact/signals';

export const aggiornamentoPronto = signal(false);

let inAttesa: ServiceWorker | null = null;

export function registraServiceWorker(): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  addEventListener('load', () => {
    void navigator.serviceWorker
      .register(new URL('sw.js', location.href).href, { scope: './' })
      .then((registrazione) => {
        if (registrazione.waiting !== null) segnala(registrazione.waiting);
        // Il browser controlla il worker di rado: glielo chiediamo noi
        // all'avvio e ogni volta che si torna sull'app, se no una versione
        // nuova può restare invisibile per giorni.
        void registrazione.update();
        addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void registrazione.update();
        });
        registrazione.addEventListener('updatefound', () => {
          const nuovo = registrazione.installing;
          if (nuovo === null) return;
          nuovo.addEventListener('statechange', () => {
            if (nuovo.state === 'installed' && navigator.serviceWorker.controller !== null) segnala(nuovo);
          });
        });
      })
      .catch(() => {
        /* senza service worker l'app funziona lo stesso, solo non offline */
      });
  });
}

function segnala(worker: ServiceWorker): void {
  inAttesa = worker;
  aggiornamentoPronto.value = true;
}

export function ricarica(): void {
  inAttesa?.postMessage({ tipo: 'salta-attesa' });
  location.reload();
}
