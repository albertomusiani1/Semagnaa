/**
 * Oggi: la giornata come un filo verticale.
 *
 * Non è una pila di sezioni: è l'ordine in cui le cose capitano davvero —
 * colazione, spuntino, pranzo, merenda, allenamento, cena — e in fondo la
 * cosa a cui pensare. Il nodo del momento in cui siamo è acceso.
 */
import { useEffect, useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia, momentoDi } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { indirizzo, vaiA } from '../rotte.ts';
import {
  allenamenti,
  assicuraMenu,
  cambiaPensiero,
  commutaFatto,
  commutaPasto,
  dati,
  generaPerStagione,
  giornataDiOggi,
  giroPensiero,
  giornoOggi,
  oggi,
  piano,
  piattiPerId,
  scegliPiatto,
  stagione,
} from '../stato/negozio.ts';
import { dataLunga } from '../dominio/calendario.ts';
import { eTipoAllenamento } from '../dominio/allenamenti.ts';
import { pensieroDelGiorno, voceDelGiorno } from '../dominio/progetti.ts';
import type { Pasto } from '../dominio/tipi.ts';

const FORMATO = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });

/** Il pasto che tocca adesso, guardando l'orologio. */
function pastoDiAdesso(ora: number): Pasto {
  if (ora < 10) return 'colazione';
  if (ora < 12) return 'spuntino';
  if (ora < 15) return 'pranzo';
  if (ora < 18) return 'merenda';
  return 'cena';
}

export function Oggi() {
  // In cucina i menù vengono scartati apposta: si rifanno qui, senza chiedere.
  useEffect(() => {
    void assicuraMenu();
  }, [stagione.value, dati.menu.value[stagione.value] === undefined]);

  const [aperto, setAperto] = useState<Pasto | null>(null);
  const ora = new Date().getHours();
  const voci = giornataDiOggi.value;
  const piatti = piattiPerId.value;
  const adesso = pastoDiAdesso(ora);
  const fatti = voci.filter((voce) => voce.fatto).length;

  const impegno = piano.value[giornoOggi.value];
  const allenamento = allenamenti.value.find((a) => a.id === impegno);
  const sessioni = dati.sessioni.value;
  const fattoOggi = (quale: string): boolean =>
    sessioni.some((s) => s.data === oggi.value && s.impegno === quale);

  const progetto = pensieroDelGiorno(dati.progetti.value, oggi.value, giroPensiero.value);
  const voce = progetto === undefined ? undefined : voceDelGiorno(progetto, oggi.value, giroPensiero.value);

  return (
    <>
      <Fascia
        titolo={dataLunga(oggi.value, FORMATO)}
        momento={momentoDi(ora)}
        sotto={`${interpola(T.oggi.stagioneIn, { stagione: T.stagioni[stagione.value].toLowerCase() })} · ${
          voci.length === 0 ? T.oggi.niente : interpola(T.oggi.pastiFatti, { fatti, totale: voci.length })
        }`}
      />

      <main class="schermata sale" id="contenuto">
        {/* Il filo c'è sempre: anche senza menù restano allenamento e pensiero. */}
        <ul class="filo">
          {voci.length === 0 && (
            <li class="nodo">
              <span class="nodo__punto" aria-hidden="true">
                <Icona nome="forchetta" dimensione={13} />
              </span>
              <div class="carta">
                <p class="nodo__etichetta">{T.oggi.mangiare}</p>
                <p class="nodo__titolo">{T.settimana.nessunMenu}</p>
                <div class="bottoni" style="margin-top:var(--s3)">
                  <button class="btn" type="button" onClick={() => void generaPerStagione(stagione.value)}>
                    {T.settimana.generaOra}
                  </button>
                </div>
              </div>
            </li>
          )}

          {voci.map((riga) => {
            const piatto = piatti.get(riga.scelto);
            const altri = [riga.piattoId, ...riga.alternative].filter((id) => id !== riga.scelto);
            return (
              <li
                class="nodo"
                key={riga.pasto}
                data-fatto={riga.fatto ? 'si' : 'no'}
                data-ora={riga.pasto === adesso ? 'adesso' : undefined}
              >
                <span class="nodo__punto" aria-hidden="true">
                  {riga.fatto ? <Icona nome="spunta" dimensione={14} /> : <Icona nome="forchetta" dimensione={13} />}
                </span>
                <div class="carta">
                  <div class="nodo__testa">
                    <button
                      class="nodo__apri"
                      type="button"
                      onClick={() => setAperto(aperto === riga.pasto ? null : riga.pasto)}
                      aria-expanded={aperto === riga.pasto}
                    >
                      <span>
                        <span class="nodo__etichetta">{T.pasti[riga.pasto]}</span>
                        <span class="nodo__titolo" style="display:block">
                          {piatto?.nome ?? riga.scelto}
                        </span>
                        {piatto?.nota !== undefined && <span class="nodo__nota">{piatto.nota}</span>}
                      </span>
                    </button>
                    <button
                      class="nodo__spunta"
                      type="button"
                      aria-pressed={riga.fatto}
                      aria-label={T.oggi.segnaFatto}
                      onClick={() => void commutaPasto(oggi.value, riga.pasto)}
                    >
                      <Icona nome={riga.fatto ? 'spunta' : 'cerchio'} dimensione={24} />
                    </button>
                  </div>

                  {aperto === riga.pasto && (
                    <div class="scelte">
                      {altri.length === 0 ? (
                        <p class="piccolo tenue" style="margin:0">
                          {T.settimana.nessunaAlternativa}
                        </p>
                      ) : (
                        altri.map((id) => (
                          <button
                            class="btn btn--scelta"
                            type="button"
                            key={id}
                            onClick={() => {
                              void scegliPiatto(oggi.value, riga.pasto, id);
                              setAperto(null);
                            }}
                          >
                            {piatti.get(id)?.nome ?? id}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}

          {/* L'allenamento sta nel filo, al suo posto: nel tardo pomeriggio. */}
          <li class="nodo" data-fatto={impegno !== 'riposo' && fattoOggi(impegno) ? 'si' : 'no'}>
            <span class="nodo__punto" aria-hidden="true">
              <Icona nome="manubrio" dimensione={13} />
            </span>
            <div class="carta">
              <p class="nodo__etichetta">{T.oggi.allenamento}</p>
              <p class="nodo__titolo">
                {eTipoAllenamento(impegno) ? (allenamento?.nome ?? T.impegni[impegno]) : T.impegni[impegno]}
              </p>
              {eTipoAllenamento(impegno) ? (
                <>
                  <p class="nodo__nota">{allenamento?.sottotitolo}</p>
                  <div class="bottoni" style="margin-top:var(--s3)">
                    <button class="btn" type="button" onClick={() => vaiA('sessione', impegno)}>
                      <Icona nome="play" dimensione={16} />
                      {T.oggi.avviaSessione}
                    </button>
                    <a class="btn btn--vuoto" href={indirizzo('allenamento', impegno)}>
                      {T.oggi.vediAllenamento}
                    </a>
                  </div>
                  <label class="interruttore" style="margin-top:var(--s2)">
                    <input
                      type="checkbox"
                      checked={fattoOggi(impegno)}
                      onChange={() => void commutaFatto({ data: oggi.value, impegno })}
                    />
                    <span>{T.oggi.allenamentoSpunta}</span>
                  </label>
                </>
              ) : (
                <p class="nodo__nota">{T.oggi.riposoAiuto}</p>
              )}

              {/* La spunta del basket c'è sempre: la partita capita quando capita. */}
              <label class="interruttore">
                <input
                  type="checkbox"
                  checked={fattoOggi('basket')}
                  onChange={() => void commutaFatto({ data: oggi.value, impegno: 'basket' })}
                />
                <span>{T.oggi.basketSpunta}</span>
              </label>
            </div>
          </li>

          <li class="nodo">
            <span class="nodo__punto" aria-hidden="true">
              <Icona nome="pensieri" dimensione={13} />
            </span>
            {progetto === undefined ? (
              <div class="carta">
                <p class="nodo__etichetta">{T.oggi.pensiero}</p>
                <p class="nodo__titolo">{T.oggi.nessunPensiero}</p>
                <p class="nodo__nota">{T.oggi.nessunPensieroAiuto}</p>
                <div class="bottoni" style="margin-top:var(--s3)">
                  <a class="btn btn--vuoto" href={indirizzo('pensieri')}>
                    {T.pensieri.aggiungi}
                  </a>
                </div>
              </div>
            ) : (
              <div class="pensiero">
                <p class="nodo__etichetta">{T.oggi.pensiero}</p>
                <p class="pensiero__titolo">{progetto.titolo}</p>
                <p class="tenue piccolo">{voce?.testo ?? progetto.periodo ?? ''}</p>
                <div class="bottoni">
                  <a class="btn btn--vuoto" href={`${indirizzo('pensieri')}/${progetto.id}`}>
                    {T.oggi.apri}
                  </a>
                  <button class="btn btn--vuoto" type="button" onClick={() => void cambiaPensiero()}>
                    <Icona nome="dadi" dimensione={16} />
                    {T.oggi.altroPensiero}
                  </button>
                </div>
              </div>
            )}
          </li>
        </ul>
      </main>
    </>
  );
}
