/**
 * La settimana: cosa si mangia e cosa si allena, nello stesso posto.
 *
 * È il cambio di impianto rispetto alla prima versione: dieta e allenamenti
 * non sono due sezioni che non si parlano, sono sette giorni visti insieme.
 */
import { useEffect, useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import { indirizzo } from '../rotte.ts';
import {
  allenamenti,
  assicuraMenu,
  dati,
  oggi as dataOggi,
  generaPerStagione,
  giornoOggi,
  impostaImpegno,
  chiaveMenu,
  lunediDiOggi,
  menuDi,
  obiettiviDelGiorno,
  piano,
  piattiPerId,
  stagione,
} from '../stato/negozio.ts';
import { vociDelGiorno } from '../dominio/menu.ts';
import { kcalDa, senzaValori, valoriDi } from '../dominio/nutrizione.ts';
import { Bilancio } from '../componenti/Bilancio.tsx';
import { dataLunga, giornoDi, spostaGiorni, ultimiGiorni } from '../dominio/calendario.ts';
import { listaPiatti } from '../dominio/lista-piatti.ts';
import { eTipoAllenamento } from '../dominio/allenamenti.ts';
import { GIORNI, IMPEGNI } from '../dominio/tipi.ts';
import type { Giorno, MenuStagionale, Piatto } from '../dominio/tipi.ts';

const FORMATO_DATA = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' });
const FORMATO_GIORNO = new Intl.DateTimeFormat('it-IT', { day: 'numeric' });

/** «Questa settimana», «Settimana prossima», o quante ne mancano. */
function nomeSettimana(salto: number): string {
  if (salto === 0) return T.settimana.questa;
  if (salto === 1) return T.settimana.prossima;
  if (salto === -1) return T.settimana.scorsa;
  return T.settimana.titolo;
}

/**
 * La lista dei piatti della settimana come file di testo: i ripetuti una
 * volta sola, con il «×2». Dove si può si passa dalla condivisione del
 * telefono, se no si scarica.
 */
function scaricaLista(
  menu: MenuStagionale,
  catalogo: ReadonlyMap<string, Piatto>,
  lunedi: string,
): void {
  const righe = listaPiatti(menu, catalogo).map(
    ({ piatto, quante }) => `- ${piatto.nome}${quante > 1 ? ` ×${quante}` : ''}`,
  );
  const testo = `${T.settimana.listaTitolo} (${lunedi})\n\n${righe.join('\n')}\n`;
  if (typeof navigator.share === 'function') {
    void navigator.share({ title: T.settimana.listaTitolo, text: testo }).catch(() => salvaFile(testo, lunedi));
    return;
  }
  salvaFile(testo, lunedi);
}

function salvaFile(testo: string, lunedi: string): void {
  const indirizzoFile = URL.createObjectURL(new Blob([testo], { type: 'text/plain' }));
  const collegamento = document.createElement('a');
  collegamento.href = indirizzoFile;
  collegamento.download = `piatti-${lunedi}.txt`;
  collegamento.click();
  URL.revokeObjectURL(indirizzoFile);
}

export function Settimana({ giorno: dallaRotta = '' }: { giorno?: string }) {
  // Di quante settimane siamo avanti o indietro rispetto a questa.
  const [salto, setSalto] = useState(0);
  const lunedi = spostaGiorni(lunediDiOggi.value, salto * 7);

  // Dopo un giro in cucina i menù sono scartati: si rifanno aprendo la
  // settimana. Vale anche per una settimana che non è ancora stata vista.
  useEffect(() => {
    void assicuraMenu(lunedi);
  }, [stagione.value, lunedi, dati.menu.value[chiaveMenu(stagione.value, lunedi)] === undefined]);

  const oggi = giornoOggi.value;
  // Il giorno scelto nella striscia in cima arriva dall'indirizzo
  // (#/settimana/giovedi): così da Oggi si salta dritti a quel giorno.
  const dallIndirizzo = GIORNI.find((g) => g === dallaRotta);
  const [aperto, setAperto] = useState<Giorno>(dallIndirizzo ?? oggi);
  const [vistoDallaRotta, setVistoDallaRotta] = useState(dallaRotta);
  if (vistoDallaRotta !== dallaRotta) {
    setVistoDallaRotta(dallaRotta);
    if (dallIndirizzo !== undefined) setAperto(dallIndirizzo);
  }
  const [daCambiare, setDaCambiare] = useState<Giorno | null>(null);

  const menu = menuDi(stagione.value, lunedi);
  const piatti = piattiPerId.value;
  const schede = allenamenti.value;
  const settimana = piano.value;
  const sessioni = dati.sessioni.value;
  // Gli ultimi sette giorni, per dire quali impegni sono già stati fatti.
  const dateSettimana = new Map(ultimiGiorni(7, dataOggi.value).map((data) => [giornoDi(data), data]));

  const nomeImpegno = (giorno: Giorno): string => {
    const impegno = settimana[giorno];
    if (!eTipoAllenamento(impegno)) return T.impegni[impegno];
    return schede.find((scheda) => scheda.id === impegno)?.nome ?? T.impegni[impegno];
  };

  // I piatti della settimana che si cucinano prima, con i giorni in cui tornano.
  const daPreparare: { piatto: Piatto; giorni: Giorno[] }[] = [];
  if (menu !== undefined) {
    const indice = new Map<string, { piatto: Piatto; giorni: Giorno[] }>();
    for (const giorno of GIORNI) {
      for (const voce of vociDelGiorno(menu, giorno)) {
        const piatto = piatti.get(voce.piattoId);
        if (piatto?.anticipo !== true) continue;
        const gia = indice.get(piatto.id);
        if (gia === undefined) indice.set(piatto.id, { piatto, giorni: [giorno] });
        else gia.giorni.push(giorno);
      }
    }
    daPreparare.push(...indice.values());
  }

  return (
    <>
      <Fascia
        giorni={salto === 0 ? { oggi, scelto: aperto } : { scelto: aperto }}
        titolo={nomeSettimana(salto)}
        sotto={interpola(T.settimana.intervallo, {
          da: dataLunga(lunedi, FORMATO_GIORNO),
          a: dataLunga(spostaGiorni(lunedi, 6), FORMATO_DATA),
        })}
        azione={
          <div class="frecce">
            <button
              class="btn btn--vuoto btn--tondo"
              type="button"
              aria-label={T.settimana.indietro}
              onClick={() => setSalto(salto - 1)}
            >
              <Icona nome="indietro" dimensione={18} />
            </button>
            <button
              class="btn btn--vuoto btn--tondo"
              type="button"
              aria-label={T.settimana.avanti}
              onClick={() => setSalto(salto + 1)}
            >
              <Icona nome="avanti" dimensione={18} />
            </button>
          </div>
        }
      />

      <main class="schermata sale" id="contenuto">
        <div class="bottoni" style="margin-bottom:var(--s5)">
          <button class="btn" type="button" onClick={() => void generaPerStagione(stagione.value, lunedi)}>
            <Icona nome="dadi" dimensione={16} />
            {menu === undefined ? T.settimana.generaOra : T.settimana.rigenera}
          </button>
          <a class="btn btn--vuoto" href={indirizzo('cucina')}>
            <Icona nome="forchetta" dimensione={16} />
            {T.settimana.cucina}
          </a>
          {menu !== undefined && (
            <button
              class="btn btn--vuoto"
              type="button"
              onClick={() => scaricaLista(menu, piatti, lunedi)}
            >
              <Icona nome="lista" dimensione={16} />
              {T.settimana.listaPiatti}
            </button>
          )}
        </div>

        {/* Il meal prep della settimana: cosa conviene cucinare prima. */}
        {menu !== undefined && (
          <section class="gruppo">
            <div class="gruppo__testa">
              <h2>{T.nutrizione.daPreparare}</h2>
              <span class="micro">{daPreparare.length}</span>
            </div>
            {daPreparare.length === 0 ? (
              <p class="micro">{T.nutrizione.daPrepararePochi}</p>
            ) : (
              <ul class="voci">
                {daPreparare.map(({ piatto, giorni }) => (
                  <li class="voce" key={piatto.id}>
                    <div class="voce__testo">
                      <p class="voce__nome">{piatto.nome}</p>
                      <p class="voce__sotto">{giorni.map((g) => T.giorni[g]).join(', ')}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <ul class="giorni">
          {GIORNI.map((giorno) => {
            const voci = menu === undefined ? [] : vociDelGiorno(menu, giorno);
            const impegno = settimana[giorno];
            const data = dateSettimana.get(giorno);
            const fatto =
              data !== undefined && sessioni.some((s) => s.impegno === impegno && s.data === data);
            return (
              <li class="giorno" key={giorno} data-oggi={giorno === oggi ? 'si' : 'no'}>
                <button
                  class="giorno__testa"
                  type="button"
                  aria-expanded={aperto === giorno}
                  onClick={() => setAperto(aperto === giorno ? ('' as Giorno) : giorno)}
                >
                  <span>
                    <span class="giorno__nome">{T.giorni[giorno]}</span>
                    {giorno === oggi && <span class="pillola pillola--momento" style="margin-left:var(--s2)">{T.settimana.oggiQui}</span>}
                  </span>
                  <span class="giorno__impegno" data-riposo={impegno === 'riposo' ? 'si' : 'no'}>
                    {nomeImpegno(giorno)}
                    {fatto && impegno !== 'riposo' ? ' ✓' : ''}
                  </span>
                </button>

                {aperto === giorno && (
                  <div class="giorno__corpo">
                    {voci.length === 0 ? (
                      <p class="tenue piccolo" style="padding-top:var(--s3)">
                        {T.settimana.vuoto}
                      </p>
                    ) : (
                      voci.map((voce) => (
                        <div class="pasto-riga" key={voce.pasto}>
                          <span class="pasto-riga__nome">{T.pasti[voce.pasto]}</span>
                          <span class="pasto-riga__piatto">
                            <span style="font-weight:500">{piatti.get(voce.piattoId)?.nome ?? voce.piattoId}</span>
                            {(() => {
                              const piatto = piatti.get(voce.piattoId);
                              if (piatto?.valori === undefined) return null;
                              return (
                                <span class="valori" style="display:block">
                                  {interpola(T.nutrizione.kcal, { n: kcalDa(piatto.valori) })}
                                  {piatto.anticipo === true ? ` · ${T.nutrizione.anticipoBreve}` : ''}
                                </span>
                              );
                            })()}
                            {voce.alternative.length > 0 && (
                              <span class="voce__sotto" style="display:block">
                                {T.settimana.alternative}:{' '}
                                {voce.alternative.map((id) => piatti.get(id)?.nome ?? id).join(', ')}
                              </span>
                            )}
                          </span>
                        </div>
                      ))
                    )}

                    {/* Le calorie stanno qui, nella gestione del cibo: la
                        home non ne parla, lì serve solo cosa si mangia. */}
                    {voci.length > 0 && (
                      <Bilancio
                        titolo={T.nutrizione.bilancio}
                        avuto={valoriDi(voci.map((voce) => piatti.get(voce.piattoId)))}
                        obiettivo={obiettiviDelGiorno.value}
                        senza={senzaValori(voci.map((voce) => piatti.get(voce.piattoId)))}
                      />
                    )}

                    <div class="bottoni" style="margin-top:var(--s4)">
                      <button class="btn btn--vuoto" type="button" onClick={() => setDaCambiare(giorno)}>
                        <Icona nome="manubrio" dimensione={16} />
                        {nomeImpegno(giorno)}
                      </button>
                      {eTipoAllenamento(impegno) && (
                        <a class="btn btn--vuoto" href={indirizzo('allenamento', impegno)}>
                          {T.oggi.vediAllenamento}
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </main>

      {daCambiare !== null && (
        <Pannello
          titolo={interpola(T.settimana.cambiaImpegno, { giorno: T.giorni[daCambiare].toLowerCase() })}
          onChiudi={() => setDaCambiare(null)}
        >
          <div style="display:grid;gap:var(--s2)">
            {IMPEGNI.map((impegno) => (
              <button
                class="btn btn--scelta"
                type="button"
                key={impegno}
                aria-pressed={settimana[daCambiare] === impegno}
                onClick={() => {
                  void impostaImpegno(daCambiare, impegno);
                  setDaCambiare(null);
                }}
              >
                {T.impegni[impegno]}
              </button>
            ))}
          </div>
        </Pannello>
      )}
    </>
  );
}
