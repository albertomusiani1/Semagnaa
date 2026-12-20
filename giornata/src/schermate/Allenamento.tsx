/**
 * Le schede: senza parametro l'elenco delle quattro, con il tipo nella rotta
 * la scheda aperta, modificabile riga per riga.
 *
 * Le schede nascono dal catalogo in `allenamenti-seed.ts`; quello che si
 * cambia qui finisce in `dati.allenamenti` e copre il catalogo. "Rimetti la
 * scheda com'era" cancella la copia e torna l'originale: così i nomi e i
 * tempi messi a occhio si correggono senza rischiare di perdere tutto.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Video } from '../componenti/Video.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import { indirizzo, vaiA } from '../rotte.ts';
import {
  allenamenti,
  dati,
  oggi,
  ripristinaAllenamento,
  salvaAllenamento,
  stagione,
} from '../stato/negozio.ts';
import {
  conteggioPeriodo,
  costruisciSessione,
  durataStimataMinuti,
  inStagione,
  quantiEserciziDistinti,
} from '../dominio/allenamenti.ts';
import { dataLunga, ultimiGiorni } from '../dominio/calendario.ts';
import { pulisci } from '../dominio/testo.ts';

/** Le date dello storico in italiano: `20 dicembre`, non `2026-12-20`. */
const FORMATO_DATA = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
import type { Allenamento as Scheda, Blocco, Esercizio } from '../dominio/tipi.ts';

export function Allenamento({ tipo }: { tipo: string }) {
  const scheda = allenamenti.value.find((a) => a.id === tipo);
  if (tipo !== '' && scheda !== undefined) return <SchedaAperta scheda={scheda} />;
  return <Elenco />;
}

/* --- Elenco delle schede e storico --------------------------------------- */

function Elenco() {
  const sessioni = dati.sessioni.value;
  const trenta = conteggioPeriodo(sessioni, ultimiGiorni(30, oggi.value));
  const sette = conteggioPeriodo(sessioni, ultimiGiorni(7, oggi.value));

  return (
    <>
      <Fascia titolo={T.allenamenti.titolo} sotto={T.allenamenti.sottotitolo} />

      <main class="schermata sale" id="contenuto">
        <h2 class="titolo-sezione">{T.allenamenti.schede}</h2>
        <div class="lista-pensieri">
          {allenamenti.value.map((scheda) => {
            const passi = costruisciSessione(scheda);
            const disponibile = inStagione(scheda, stagione.value);
            return (
              <article class="carta" key={scheda.id}>
                <div class="scheda-pensiero__testa">
                  <div>
                    <h3 class="scheda-pensiero__titolo">{scheda.nome}</h3>
                    <p class="piccolo tenue">{scheda.sottotitolo}</p>
                  </div>
                </div>
                <p class="micro">
                  {interpola(T.allenamenti.esercizi, { n: quantiEserciziDistinti(passi) })} ·{' '}
                  {interpola(T.allenamenti.minuti, { n: durataStimataMinuti(passi) })}
                  {!disponibile ? ` · ${T.allenamenti.fuoriStagione}` : ''}
                </p>
                <div class="bottoni bottoni--affiancati">
                  <a class="btn btn--vuoto" href={indirizzo('allenamento', scheda.id)}>
                    <Icona nome="matita" dimensione={16} />
                    {T.allenamenti.modifica}
                  </a>
                  <a class="btn btn--pieno" href={indirizzo('sessione', scheda.id)}>
                    <Icona nome="play" dimensione={16} />
                    {T.allenamenti.avvia}
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <h2 class="titolo-sezione">{T.allenamenti.storico}</h2>
        {sessioni.length === 0 ? (
          <p class="vuoto">{T.allenamenti.storicoVuoto}</p>
        ) : (
          <>
            <p class="micro">
              {trenta === 1 ? T.allenamenti.ultimiGiorniUna : interpola(T.allenamenti.ultimiGiorni, { n: trenta })} ·{' '}
              {interpola(T.allenamenti.settimanaCorrente, { n: sette })}
            </p>
            <ul class="voci">
              {[...sessioni]
                .sort((a, b) => b.data.localeCompare(a.data))
                .slice(0, 30)
                .map((sessione) => (
                  <li class="voce" key={`${sessione.data}-${sessione.impegno}`}>
                    <div class="voce__testo">
                      <p class="voce__nome">{T.impegni[sessione.impegno]}</p>
                      <p class="voce__sotto">
                        {dataLunga(sessione.data, FORMATO_DATA)}
                        {sessione.minuti !== undefined ? ` · ${sessione.minuti}′` : ''}
                      </p>
                    </div>
                  </li>
                ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

/* --- Una scheda, modificabile -------------------------------------------- */

function SchedaAperta({ scheda }: { scheda: Scheda }) {
  const [inModifica, setInModifica] = useState<{ blocco: string; esercizio: string } | null>(null);
  const [bloccoInModifica, setBloccoInModifica] = useState<string | null>(null);
  const passi = costruisciSessione(scheda);
  const personalizzata = dati.allenamenti.value[scheda.id] !== undefined;

  /** Riscrive un esercizio dentro la scheda e salva tutto. */
  function aggiornaEsercizio(idBlocco: string, esercizio: Esercizio): void {
    void salvaAllenamento({
      ...scheda,
      blocchi: scheda.blocchi.map((blocco) =>
        blocco.id !== idBlocco
          ? blocco
          : { ...blocco, esercizi: blocco.esercizi.map((e) => (e.id === esercizio.id ? esercizio : e)) },
      ),
    });
  }

  function aggiornaBlocco(modificato: Blocco): void {
    void salvaAllenamento({
      ...scheda,
      blocchi: scheda.blocchi.map((blocco) => (blocco.id === modificato.id ? modificato : blocco)),
    });
  }

  const apertoBlocco = scheda.blocchi.find((b) => b.id === bloccoInModifica);
  const apertoEsercizio =
    inModifica === null
      ? undefined
      : scheda.blocchi.find((b) => b.id === inModifica.blocco)?.esercizi.find((e) => e.id === inModifica.esercizio);

  return (
    <>
      <Fascia
        titolo={scheda.nome}
        sotto={scheda.sottotitolo}
        azione={
          <a class="fascia__azione" href={indirizzo('allenamento')} aria-label={T.stati.indietro}>
            <Icona nome="indietro" dimensione={20} />
          </a>
        }
      />

      <main class="schermata sale" id="contenuto">
        <p class="micro">
          {interpola(T.allenamenti.esercizi, { n: quantiEserciziDistinti(passi) })} ·{' '}
          {interpola(T.allenamenti.minuti, { n: durataStimataMinuti(passi) })}
        </p>

        <div class="bottoni" style="margin-bottom:var(--s5)">
          <button class="btn btn--pieno" type="button" onClick={() => vaiA('sessione', scheda.id)}>
            <Icona nome="play" dimensione={16} />
            {T.allenamenti.avvia}
          </button>
          {personalizzata && (
            <button class="btn" type="button" onClick={() => void ripristinaAllenamento(scheda.id)}>
              {T.allenamenti.ripristina}
            </button>
          )}
        </div>

        {scheda.blocchi.map((blocco) => (
          <section class="gruppo" key={blocco.id}>
            <div class="gruppo__testa">
              <h2>{blocco.nome}</h2>
              <button class="btn btn--vuoto" type="button" onClick={() => setBloccoInModifica(blocco.id)}>
                {blocco.giri === 1 ? T.allenamenti.giroUno : interpola(T.allenamenti.giri, { n: blocco.giri })}
                <Icona nome="matita" dimensione={14} />
              </button>
            </div>
            <ul class="esercizi">
              {blocco.esercizi.map((esercizio) => (
                <li class="esercizio" key={esercizio.id}>
                  <div class="voce__testo">
                    <p class="voce__nome">{esercizio.nome}</p>
                    <p class="voce__sotto">{descrizione(esercizio)}</p>
                    {esercizio.nota !== undefined && <p class="micro">{esercizio.nota}</p>}
                  </div>
                  {esercizio.video !== undefined && (
                    <Video indirizzo={esercizio.video} nome={esercizio.nome} compatto />
                  )}
                  <button
                    class="btn btn--vuoto"
                    type="button"
                    aria-label={`${T.stati.modifica}: ${esercizio.nome}`}
                    onClick={() => setInModifica({ blocco: blocco.id, esercizio: esercizio.id })}
                  >
                    <Icona nome="matita" dimensione={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p class="micro">{T.allenamenti.videoAiuto}</p>
      </main>

      {apertoEsercizio !== undefined && inModifica !== null && (
        <ModuloEsercizio
          esercizio={apertoEsercizio}
          onChiudi={() => setInModifica(null)}
          onSalva={(modificato) => {
            aggiornaEsercizio(inModifica.blocco, modificato);
            setInModifica(null);
          }}
        />
      )}

      {apertoBlocco !== undefined && (
        <ModuloBlocco
          blocco={apertoBlocco}
          onChiudi={() => setBloccoInModifica(null)}
          onSalva={(modificato) => {
            aggiornaBlocco(modificato);
            setBloccoInModifica(null);
          }}
        />
      )}
    </>
  );
}

function descrizione(esercizio: Esercizio): string {
  const pezzi: string[] = [];
  if (esercizio.durataSec !== undefined) pezzi.push(`${esercizio.durataSec}″`);
  if (esercizio.ripetizioni !== undefined)
    pezzi.push(interpola(T.allenamenti.ripetizioni, { n: esercizio.ripetizioni }));
  if (esercizio.perLato === true) pezzi.push(T.allenamenti.perLato);
  pezzi.push(interpola(T.allenamenti.riposo, { secondi: `${esercizio.riposoSec}″` }));
  return pezzi.join(' · ');
}

function ModuloEsercizio({
  esercizio,
  onChiudi,
  onSalva,
}: {
  esercizio: Esercizio;
  onChiudi: () => void;
  onSalva: (esercizio: Esercizio) => void;
}) {
  const [nome, setNome] = useState(esercizio.nome);
  const [aTempo, setATempo] = useState(esercizio.durataSec !== undefined);
  const [durata, setDurata] = useState(esercizio.durataSec ?? 40);
  const [ripetizioni, setRipetizioni] = useState(esercizio.ripetizioni ?? 10);
  const [riposo, setRiposo] = useState(esercizio.riposoSec);
  const [perLato, setPerLato] = useState(esercizio.perLato === true);
  const [video, setVideo] = useState(esercizio.video ?? '');
  const [nota, setNota] = useState(esercizio.nota ?? '');

  function salva(): void {
    const modificato: Esercizio = {
      id: esercizio.id,
      nome: pulisci(nome) === '' ? esercizio.nome : pulisci(nome),
      riposoSec: Math.max(0, riposo),
    };
    if (aTempo) modificato.durataSec = Math.max(5, durata);
    else modificato.ripetizioni = Math.max(1, ripetizioni);
    if (perLato) modificato.perLato = true;
    if (pulisci(video) !== '') modificato.video = pulisci(video);
    if (pulisci(nota) !== '') modificato.nota = pulisci(nota);
    onSalva(modificato);
  }

  return (
    <Pannello titolo={T.stati.modifica} onChiudi={onChiudi}>
      <label class="campo">
        <span class="campo__nome">{T.allenamenti.nomeEsercizio}</span>
        <input type="text" value={nome} maxLength={80} onInput={(e) => setNome((e.target as HTMLInputElement).value)} />
      </label>

      <div class="bottoni" style="margin-bottom:var(--s4)">
        <button class="btn btn--scelta" style="width:auto" type="button" aria-pressed={aTempo} onClick={() => setATempo(true)}>
          {T.allenamenti.aTempo}
        </button>
        <button
          class="btn btn--scelta"
          style="width:auto"
          type="button"
          aria-pressed={!aTempo}
          onClick={() => setATempo(false)}
        >
          {T.allenamenti.aRipetizioni}
        </button>
      </div>

      {aTempo ? (
        <label class="campo">
          <span class="campo__nome">{T.allenamenti.durata}</span>
          <input
            type="number"
            min={5}
            max={600}
            value={durata}
            onInput={(e) => setDurata(Number((e.target as HTMLInputElement).value))}
          />
        </label>
      ) : (
        <label class="campo">
          <span class="campo__nome">{T.allenamenti.ripetizioniCampo}</span>
          <input
            type="number"
            min={1}
            max={200}
            value={ripetizioni}
            onInput={(e) => setRipetizioni(Number((e.target as HTMLInputElement).value))}
          />
        </label>
      )}

      <label class="campo">
        <span class="campo__nome">{T.allenamenti.riposoCampo}</span>
        <input
          type="number"
          min={0}
          max={600}
          value={riposo}
          onInput={(e) => setRiposo(Number((e.target as HTMLInputElement).value))}
        />
      </label>

      <label class="interruttore">
        <input type="checkbox" checked={perLato} onChange={(e) => setPerLato((e.target as HTMLInputElement).checked)} />
        <span>{T.allenamenti.perLato}</span>
      </label>

      <label class="campo">
        <span class="campo__nome">{T.allenamenti.videoCampo}</span>
        <input type="url" value={video} onInput={(e) => setVideo((e.target as HTMLInputElement).value)} />
      </label>

      <label class="campo">
        <span class="campo__nome">{T.allenamenti.notaCampo}</span>
        <input type="text" value={nota} maxLength={140} onInput={(e) => setNota((e.target as HTMLInputElement).value)} />
      </label>

      <button class="btn btn--grande btn--pieno" type="button" onClick={salva}>
        {T.stati.salva}
      </button>
    </Pannello>
  );
}

function ModuloBlocco({
  blocco,
  onChiudi,
  onSalva,
}: {
  blocco: Blocco;
  onChiudi: () => void;
  onSalva: (blocco: Blocco) => void;
}) {
  const [giri, setGiri] = useState(blocco.giri);
  const [riposo, setRiposo] = useState(blocco.riposoTraGiriSec);

  return (
    <Pannello titolo={blocco.nome} onChiudi={onChiudi}>
      <label class="campo">
        <span class="campo__nome">{T.allenamenti.giriCampo}</span>
        <input
          type="number"
          min={1}
          max={10}
          value={giri}
          onInput={(e) => setGiri(Number((e.target as HTMLInputElement).value))}
        />
      </label>
      <label class="campo">
        <span class="campo__nome">{T.allenamenti.riposoGiriCampo}</span>
        <input
          type="number"
          min={0}
          max={600}
          value={riposo}
          onInput={(e) => setRiposo(Number((e.target as HTMLInputElement).value))}
        />
      </label>
      <button
        class="btn btn--grande btn--pieno"
        type="button"
        onClick={() => onSalva({ ...blocco, giri: Math.max(1, giri), riposoTraGiriSec: Math.max(0, riposo) })}
      >
        {T.stati.salva}
      </button>
    </Pannello>
  );
}
