/**
 * La sessione guidata: un passo alla volta, a tutto schermo.
 *
 * Il funzionamento è quello delle app di allenamento serie: conto alla
 * rovescia prima di partire, il passo a tempo che scorre da solo e passa
 * al successivo, il riposo che dice già cosa arriva dopo e si può saltare,
 * i bip negli ultimi tre secondi, un riepilogo alla fine.
 *
 * Il cronometro vive in `dominio/cronometro.ts` e lavora su istanti
 * assoluti; qui c'è solo un tick da 200 ms che gli chiede quanto manca. Se
 * il telefono si blocca a metà serie, al risveglio il conto è giusto.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Icona } from '../componenti/Icona.tsx';
import { Video } from '../componenti/Video.tsx';
import { Anello } from '../componenti/Anello.tsx';
import { vaiA } from '../rotte.ts';
import { allenamenti, commutaFatto, dati, oggi } from '../stato/negozio.ts';
import { costruisciSessione, durataStimataMinuti } from '../dominio/allenamenti.ts';
import { aggiorna, avvia, commuta, creaCrono, frazione, residuo } from '../dominio/cronometro.ts';
import type { Crono } from '../dominio/cronometro.ts';
import type { Passo } from '../dominio/allenamenti.ts';
import { fattoOggi } from '../dominio/allenamenti.ts';
import { bip, preparaSuono } from '../suono.ts';
import { lasciaSchermo, tieniSchermo } from '../schermo.ts';

/** Secondi di «pronti?» prima del primo esercizio. */
const PREPARAZIONE = 3;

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
  const [preparazione, setPreparazione] = useState<number | null>(null);
  const [, setOra] = useState(Date.now());
  const ultimoPasso = useRef(-1);
  const ultimoBip = useRef(-1);

  const passi: readonly Passo[] = scheda === undefined ? [] : costruisciSessione(scheda, { senzaMobilita });
  const passo = passi[indice];
  const esercizi = passi.filter((uno) => uno.tipo === 'esercizio');

  // Un passo nuovo: cronometro nuovo, e se è a tempo parte da solo.
  useEffect(() => {
    if (passo === undefined || partita === null) return;
    if (ultimoPasso.current === indice) return;
    ultimoPasso.current = indice;
    ultimoBip.current = -1;
    const fresco = creaCrono(passo.durataSec ?? 0);
    setCrono(passo.durataSec !== undefined ? avvia(fresco, Date.now()) : fresco);
  }, [indice, passo, partita]);

  // Il cronometro corrente, leggibile dal tick senza rimontarlo ogni volta.
  const cronoOra = useRef(crono);
  cronoOra.current = crono;

  // Il tick: ricalcola il residuo, bippa negli ultimi tre secondi e, quando
  // il passo scade, va avanti da solo.
  useEffect(() => {
    if (partita === null || finita) return undefined;
    const battito = setInterval(() => {
      const ora = Date.now();
      setOra(ora);
      const { crono: nuovo, appenaFinito } = aggiorna(cronoOra.current, ora);
      if (nuovo !== cronoOra.current) setCrono(nuovo);
      if (nuovo.stato === 'in-corso') {
        const manca = Math.ceil(residuo(nuovo, ora) / 1000);
        if (manca <= 3 && manca >= 1 && ultimoBip.current !== manca) {
          ultimoBip.current = manca;
          bip();
        }
      }
      if (appenaFinito) {
        bip(true);
        avanti();
      }
    }, 200);
    return () => clearInterval(battito);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partita, finita, indice, passi.length]);

  // Il «pronti?»: tre secondi con un bip ciascuno, poi si parte.
  useEffect(() => {
    if (preparazione === null) return undefined;
    if (preparazione <= 0) {
      setPreparazione(null);
      bip(true);
      ultimoPasso.current = -1;
      setPartita(Date.now());
      return undefined;
    }
    const fra = setTimeout(() => {
      bip();
      setPreparazione(preparazione - 1);
    }, 1000);
    return () => clearTimeout(fra);
  }, [preparazione]);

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
    setPreparazione(PREPARAZIONE);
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

  /* --- Il «pronti?» ------------------------------------------------------- */
  if (preparazione !== null) {
    return (
      <main
        class="sessione sessione--pronti"
        id="contenuto"
        onClick={() => setPreparazione(0)}
        role="presentation"
      >
        <div class="sessione__corpo">
          <p class="sessione__occhiello">{T.sessione.pronti}</p>
          <p class="conto">{preparazione}</p>
          <p class="sessione__nome">{passi[0]?.nome ?? scheda.nome}</p>
          <p class="micro">{T.sessione.prontiAiuto}</p>
        </div>
      </main>
    );
  }

  /* --- Prima di partire: anteprima e due scelte rapide -------------------- */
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
        <p class="micro">
          {interpola(T.sessione.quantiEsercizi, { n: esercizi.length })} ·{' '}
          {interpola(T.allenamenti.minuti, { n: durataStimataMinuti(passi) })}
        </p>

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

        <section class="anteprima">
          <p class="nodo__etichetta">{T.sessione.anteprima}</p>
          <ol class="anteprima__lista">
            {esercizi.map((uno, posto) => (
              <li key={`${uno.nome}-${String(posto)}`}>
                <span class="anteprima__numero">{posto + 1}</span>
                <span>{uno.nome}</span>
                <span class="micro">
                  {uno.durataSec !== undefined
                    ? `${String(uno.durataSec)}″`
                    : interpola(T.allenamenti.ripetizioni, { n: uno.ripetizioni ?? 0 })}
                </span>
              </li>
            ))}
          </ol>
        </section>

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
        <div class="finita">
          <span class="finita__segno" aria-hidden="true">
            <Icona nome="spunta" dimensione={34} />
          </span>
          <h1>{T.sessione.finita}</h1>
          <p class="tenue">{interpola(T.sessione.riepilogo, { esercizi: esercizi.length, minuti })}</p>
        </div>
        <p class="tenue">{T.sessione.finitaAiuto}</p>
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
          <button class="btn btn--grande btn--vuoto" type="button" onClick={esci}>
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
  const quanti = esercizi.length;
  const numero = esercizi.indexOf(passo) + 1;
  const inPausa = passo.durataSec !== undefined && crono.stato !== 'in-corso';

  return (
    <main class="sessione" data-fase={fase} id="contenuto">
      <div class="sessione__testa">
        <div>
          <p class="micro">{passo.blocco}</p>
          <p class="micro">
            {interpola(T.sessione.giro, { giro: passo.giro, totale: passo.giriTotali })}
            {numero > 0 && ` · ${interpola(T.sessione.esercizioSu, { indice: numero, totale: quanti })}`}
          </p>
        </div>
        <button class="btn btn--vuoto" type="button" onClick={esci}>
          {T.sessione.esci}
        </button>
      </div>

      <div class="sessione__avanzamento" aria-hidden="true">
        <div style={`width:${Math.round(((indice + 1) / passi.length) * 100)}%`} />
      </div>

      <div class="sessione__corpo">
        {fase === 'riposo' && (
          <p class="sessione__occhiello">
            {passo.tipo === 'pausa-giro' ? T.sessione.pausaGiro : T.sessione.riposoOra}
          </p>
        )}
        <h1 class="sessione__nome">{passo.nome}</h1>

        {passo.durataSec !== undefined ? (
          <button
            class="sessione__anello"
            type="button"
            aria-label={crono.stato === 'in-corso' ? T.sessione.pausa : T.sessione.riprendi}
            onClick={() => setCrono((precedente) => commuta(precedente, Date.now()))}
          >
            <Anello
              parte={1 - frazione(crono, ora)}
              valore={mmss(residuo(crono, ora))}
              {...(inPausa ? { sotto: T.sessione.inPausa } : {})}
              colore={fase === 'riposo' ? 'var(--proteine)' : 'var(--primario)'}
              dimensione={200}
            />
          </button>
        ) : (
          <>
            <p class="crono">{interpola(T.allenamenti.ripetizioni, { n: passo.ripetizioni ?? 0 })}</p>
            <p class="micro">{T.sessione.avantiAiuto}</p>
          </>
        )}

        {passo.perLato === true && <p class="micro">{T.allenamenti.perLato}</p>}
        {passo.nota !== undefined && <p class="micro">{passo.nota}</p>}
        {passo.video !== undefined && passo.tipo === 'esercizio' && (
          <Video indirizzo={passo.video} nome={passo.nome} apertoDiPartenza />
        )}
        {/* Durante un riposo il titolo è già il prossimo esercizio: non si ripete. */}
        {passo.tipo === 'esercizio' && prossimo !== undefined && (
          <p class="micro">{interpola(T.sessione.prossimo, { nome: prossimo.nome })}</p>
        )}
      </div>

      <div class="sessione__piede">
        <button
          class="btn btn--vuoto"
          type="button"
          onClick={indietro}
          disabled={indice === 0}
          aria-label={T.sessione.indietro}
        >
          <Icona nome="indietro" dimensione={18} />
        </button>
        <button
          class="btn btn--grande btn--pieno"
          type="button"
          onClick={() => {
            bip();
            avanti();
          }}
        >
          {fase === 'riposo'
            ? T.sessione.saltaRiposo
            : passo.durataSec === undefined
              ? T.sessione.fatto
              : T.sessione.avanti}
          <Icona nome="avanti" dimensione={18} />
        </button>
      </div>
    </main>
  );
}
