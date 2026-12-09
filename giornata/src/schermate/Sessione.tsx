/**
 * La sessione guidata: un passo alla volta, a tutto schermo.
 *
 * Il cronometro vive in `dominio/cronometro.ts` e lavora su istanti
 * assoluti; qui c'è solo un tick da 200 ms che gli chiede quanto manca. Se
 * il telefono si blocca a metà serie, al risveglio il conto è giusto.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Icona } from '../componenti/Icona.tsx';
import { vaiA } from '../rotte.ts';
import { allenamenti, commutaFatto, dati, oggi } from '../stato/negozio.ts';
import { costruisciSessione } from '../dominio/allenamenti.ts';
import { aggiorna, avvia, commuta, creaCrono, frazione, residuo } from '../dominio/cronometro.ts';
import type { Crono } from '../dominio/cronometro.ts';
import type { Passo } from '../dominio/allenamenti.ts';
import { fattoOggi } from '../dominio/allenamenti.ts';
import { bip, preparaSuono } from '../suono.ts';
import { lasciaSchermo, tieniSchermo } from '../schermo.ts';

function mmss(ms: number): string {
  const totale = Math.ceil(ms / 1000);
  const minuti = Math.floor(totale / 60);
  const secondi = totale % 60;
  return `${minuti}:${String(secondi).padStart(2, '0')}`;
}

export function Sessione({ tipo }: { tipo: string }) {
  const scheda = allenamenti.value.find((a) => a.id === tipo);
  const [senzaMobilita, setSenzaMobilita] = useState(false);
  const [indice, setIndice] = useState(0);
  const [crono, setCrono] = useState<Crono>(creaCrono(0));
  const [finita, setFinita] = useState(false);
  const [partita, setPartita] = useState<number | null>(null);
  const [, setOra] = useState(Date.now());
  const ultimoPasso = useRef(-1);

  const passi: readonly Passo[] = scheda === undefined ? [] : costruisciSessione(scheda, { senzaMobilita });
  const passo = passi[indice];

  // Un passo nuovo: cronometro nuovo, e se è a tempo parte da solo.
  useEffect(() => {
    if (passo === undefined || partita === null) return;
    if (ultimoPasso.current === indice) return;
    ultimoPasso.current = indice;
    const fresco = creaCrono(passo.durataSec ?? 0);
    setCrono(passo.durataSec !== undefined ? avvia(fresco, Date.now()) : fresco);
  }, [indice, passo, partita]);

  // Il cronometro corrente, leggibile dal tick senza rimontarlo ogni volta.
  const cronoOra = useRef(crono);
  cronoOra.current = crono;

  // Il tick: ricalcola il residuo e, quando il passo scade, va avanti da solo.
  // Niente effetti dentro l'aggiornatore di stato: prima si decide, poi si scrive.
  useEffect(() => {
    if (partita === null || finita) return undefined;
    const battito = setInterval(() => {
      const ora = Date.now();
      setOra(ora);
      const { crono: nuovo, appenaFinito } = aggiorna(cronoOra.current, ora);
      if (nuovo !== cronoOra.current) setCrono(nuovo);
      if (appenaFinito) {
        bip(true);
        avanti();
      }
    }, 200);
    return () => clearInterval(battito);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partita, finita, indice, passi.length]);

  useEffect(() => {
    if (partita !== null) void tieniSchermo();
    return () => lasciaSchermo();
  }, [partita]);

  function avanti(): void {
    setIndice((corrente) => {
      if (corrente + 1 >= passi.length) {
        setFinita(true);
        return corrente;
      }
      return corrente + 1;
    });
  }

  function indietro(): void {
    ultimoPasso.current = -1;
    setFinita(false);
    setIndice((corrente) => Math.max(0, corrente - 1));
  }

  function parti(): void {
    preparaSuono();
    bip();
    ultimoPasso.current = -1;
    setPartita(Date.now());
  }

  function esci(): void {
    lasciaSchermo();
    vaiA('allenamento', tipo);
  }

  if (scheda === undefined) {
    return (
      <main class="schermata sale" id="contenuto">
        <p class="vuoto">{T.errori.nessunAllenamento}</p>
        <button class="btn btn--grande" type="button" onClick={() => vaiA('allenamento')}>
          {T.stati.indietro}
        </button>
      </main>
    );
  }

  /* --- Prima di partire: le due scelte rapide ----------------------------- */
  if (partita === null) {
    return (
      <main class="schermata sale" id="contenuto">
        <div class="titolo-sezione">
          <h1>{scheda.nome}</h1>
          <button class="btn btn--vuoto" type="button" onClick={esci}>
            {T.sessione.esci}
          </button>
        </div>
        <p class="tenue">{scheda.sottotitolo}</p>
        <p class="micro">{interpola(T.sessione.passo, { indice: 1, totale: passi.length })}</p>

        {scheda.blocchi.some((blocco) => blocco.id === 'mobilita') && (
          <label class="interruttore">
            <input
              type="checkbox"
              checked={senzaMobilita}
              onChange={(e) => setSenzaMobilita((e.target as HTMLInputElement).checked)}
            />
            <span>{T.allenamenti.senzaMobilita}</span>
          </label>
        )}

        <p class="micro">{T.sessione.tieniSchermo}</p>
        <button class="btn btn--grande btn--pieno" type="button" onClick={parti}>
          <Icona nome="play" dimensione={18} />
          {T.sessione.avvia}
        </button>
      </main>
    );
  }

  /* --- Finita ------------------------------------------------------------- */
  if (finita || passo === undefined) {
    const minuti = Math.max(1, Math.round((Date.now() - partita) / 60000));
    const segnata = fattoOggi(dati.sessioni.value, oggi.value, scheda.id);
    return (
      <main class="schermata sale" id="contenuto">
        <h1>{T.sessione.finita}</h1>
        <p class="tenue">{T.sessione.finitaAiuto}</p>
        <p class="micro">{interpola(T.allenamenti.minuti, { n: minuti })}</p>
        <div class="bottoni">
          <button
            class="btn btn--grande btn--pieno"
            type="button"
            disabled={segnata}
            onClick={() => void commutaFatto({ data: oggi.value, impegno: scheda.id, minuti })}
          >
            <Icona nome="spunta" dimensione={18} />
            {segnata ? T.sessione.segnata : T.sessione.segna}
          </button>
          <button class="btn btn--grande" type="button" onClick={esci}>
            {T.sessione.esci}
          </button>
        </div>
      </main>
    );
  }

  /* --- In corso ----------------------------------------------------------- */
  const ora = Date.now();
  const fase = passo.tipo === 'esercizio' ? 'esercizio' : 'riposo';
  const prossimo = passi[indice + 1];

  return (
    <main class="sessione" data-fase={fase} id="contenuto">
      <div class="sessione__testa">
        <div>
          <p class="micro">{passo.blocco}</p>
          <p class="micro">
            {interpola(T.sessione.giro, { giro: passo.giro, totale: passo.giriTotali })} ·{' '}
            {interpola(T.sessione.passo, { indice: indice + 1, totale: passi.length })}
          </p>
        </div>
        <button class="btn btn--vuoto" type="button" onClick={esci}>
          {T.sessione.esci}
        </button>
      </div>

      <div class="sessione__avanzamento" aria-hidden="true">
        <div style={`width:${Math.round(frazione(crono, ora) * 100)}%`} />
      </div>

      <div class="sessione__corpo">
        <p class="micro">
          {passo.tipo === 'pausa-giro'
            ? T.sessione.pausaGiro
            : passo.tipo === 'riposo'
              ? T.sessione.riposoOra
              : ''}
        </p>
        <h1 class="sessione__nome">{passo.nome}</h1>

        {passo.durataSec !== undefined ? (
          <p class="crono" aria-live="off">
            {mmss(residuo(crono, ora))}
          </p>
        ) : (
          <>
            <p class="crono">{interpola(T.allenamenti.ripetizioni, { n: passo.ripetizioni ?? 0 })}</p>
            <p class="micro">{T.sessione.ripetizioniPronto}</p>
          </>
        )}

        {passo.perLato === true && <p class="micro">{T.allenamenti.perLato}</p>}
        {passo.nota !== undefined && <p class="micro">{passo.nota}</p>}
        {passo.video !== undefined && (
          <a class="btn btn--vuoto" href={passo.video} target="_blank" rel="noreferrer noopener">
            <Icona nome="video" dimensione={16} />
            {T.allenamenti.video}
          </a>
        )}
        {/* Durante un riposo il titolo è già il prossimo esercizio: non si ripete. */}
        {passo.tipo === 'esercizio' && prossimo !== undefined && (
          <p class="micro">{interpola(T.sessione.prossimo, { nome: prossimo.nome })}</p>
        )}
      </div>

      <div class="sessione__piede">
        <button class="btn" type="button" onClick={indietro} disabled={indice === 0} aria-label={T.sessione.indietro}>
          <Icona nome="indietro" dimensione={18} />
        </button>
        {passo.durataSec !== undefined && (
          <button
            class="btn btn--grande btn--pieno"
            type="button"
            onClick={() => setCrono((precedente) => commuta(precedente, Date.now()))}
          >
            <Icona nome={crono.stato === 'in-corso' ? 'pausa' : 'play'} dimensione={18} />
            {crono.stato === 'in-corso' ? T.sessione.pausa : T.sessione.riprendi}
          </button>
        )}
        <button
          class={passo.durataSec === undefined ? 'btn btn--grande btn--pieno' : 'btn'}
          type="button"
          onClick={() => {
            bip();
            avanti();
          }}
        >
          {T.sessione.avanti}
          <Icona nome="avanti" dimensione={18} />
        </button>
      </div>
    </main>
  );
}
