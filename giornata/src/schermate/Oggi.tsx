/**
 * Oggi: la giornata come un filo verticale.
 *
 * Non è una pila di sezioni: è l'ordine in cui le cose capitano davvero —
 * colazione, spuntino, pranzo, merenda, allenamento, cena — e in fondo la
 * cosa a cui pensare. Il nodo del momento in cui siamo è acceso.
 */
import { useEffect, useState } from "preact/hooks";
import { T, interpola } from "../i18n";
import { Fascia, momentoDi } from "../componenti/Fascia.tsx";
import { Icona } from "../componenti/Icona.tsx";
import { indirizzo, vaiA } from "../rotte.ts";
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
  ora as oraCorrente,
  piano,
  piattiPerId,
  scegliPiatto,
  stagione,
} from "../stato/negozio.ts";
import { dataLunga } from "../dominio/calendario.ts";
import { SERA, eSera, fasciaDi, pastoDiAdesso } from "../dominio/orari.ts";
import { eTipoAllenamento } from "../dominio/allenamenti.ts";
import {
  candidatiPensiero,
  pensieroDelGiorno,
  voceDelGiorno,
} from "../dominio/progetti.ts";
import { MiniPensiero } from "../componenti/MiniPensiero.tsx";
import type { Pasto } from "../dominio/tipi.ts";

const FORMATO = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export function Oggi() {
  // In cucina i menù vengono scartati apposta: si rifanno qui, senza chiedere.
  useEffect(() => {
    void assicuraMenu();
  }, [stagione.value, dati.menu.value[stagione.value] === undefined]);

  const ora = oraCorrente.value;
  const adesso = pastoDiAdesso(ora);

  // I nodi della fascia in cui siamo si aprono da soli — la sera sono due,
  // la cena e l'allenamento — e si riaprono quando l'ora cambia. Tutto il
  // resto resta una riga sola, richiudibile e riapribile a mano.
  const diAdesso = (): readonly string[] =>
    eSera(ora) ? [adesso, "allenamento"] : [adesso];
  const [aperti, setAperti] = useState<readonly string[]>(diAdesso);
  const [fasciaVista, setFasciaVista] = useState<Pasto>(adesso);
  if (fasciaVista !== adesso) {
    setFasciaVista(adesso);
    setAperti(diAdesso());
  }
  const eAperto = (chiave: string): boolean => aperti.includes(chiave);
  const commuta = (chiave: string): void =>
    setAperti(
      eAperto(chiave)
        ? aperti.filter((c) => c !== chiave)
        : [...aperti, chiave],
    );

  const [pensieriAperti, setPensieriAperti] = useState(false);
  const voci = giornataDiOggi.value;
  const piatti = piattiPerId.value;
  const fatti = voci.filter((voce) => voce.fatto).length;

  const impegno = piano.value[giornoOggi.value];
  const allenamento = allenamenti.value.find((a) => a.id === impegno);
  const sessioni = dati.sessioni.value;
  const fattoOggi = (quale: string): boolean =>
    sessioni.some((s) => s.data === oggi.value && s.impegno === quale);

  const apribili = candidatiPensiero(dati.progetti.value);
  const progetto = pensieroDelGiorno(
    dati.progetti.value,
    oggi.value,
    giroPensiero.value,
  );
  const voce =
    progetto === undefined
      ? undefined
      : voceDelGiorno(progetto, oggi.value, giroPensiero.value);

  return (
    <>
      <Fascia
        titolo={dataLunga(oggi.value, FORMATO)}
        momento={momentoDi(ora)}
        sotto={`${interpola(T.oggi.stagioneIn, { stagione: T.stagioni[stagione.value].toLowerCase() })} · ${
          voci.length === 0
            ? T.oggi.niente
            : fatti === 1
              ? interpola(T.oggi.pastoFatto, { totale: voci.length })
              : interpola(T.oggi.pastiFatti, { fatti, totale: voci.length })
        }`}
      />

      <main class="schermata sale" id="contenuto">
        {/* Il filo c'è sempre: anche senza menù restano allenamento e pensiero. */}
        <ul class="filo">
          {voci.length === 0 && (
            <li class="nodo" data-tipo="cibo">
              <span class="nodo__punto" aria-hidden="true">
                <Icona nome="forchetta" dimensione={13} />
              </span>
              <div class="carta">
                <p class="nodo__etichetta">{T.oggi.mangiare}</p>
                <p class="nodo__titolo">{T.settimana.nessunMenu}</p>
                <div class="bottoni" style="margin-top:var(--s3)">
                  <button
                    class="btn"
                    type="button"
                    onClick={() => void generaPerStagione(stagione.value)}
                  >
                    {T.settimana.generaOra}
                  </button>
                </div>
              </div>
            </li>
          )}

          {voci.map((riga) => {
            const piatto = piatti.get(riga.scelto);
            const altri = [riga.piattoId, ...riga.alternative].filter(
              (id) => id !== riga.scelto,
            );
            const fascia = fasciaDi(riga.pasto);
            const aperto = eAperto(riga.pasto);
            return (
              <li
                class="nodo"
                key={riga.pasto}
                data-tipo="cibo"
                data-fatto={riga.fatto ? "si" : "no"}
                data-ora={riga.pasto === adesso ? "adesso" : undefined}
                data-aperto={aperto ? "si" : "no"}
              >
                <span class="nodo__punto" aria-hidden="true">
                  {riga.fatto ? (
                    <Icona nome="spunta" dimensione={14} />
                  ) : (
                    <Icona nome="forchetta" dimensione={13} />
                  )}
                </span>
                <div class="carta">
                  <div class="nodo__testa">
                    <button
                      class="nodo__apri"
                      type="button"
                      onClick={() => commuta(riga.pasto)}
                      aria-expanded={aperto}
                    >
                      <span>
                        <span class="nodo__etichetta">
                          {T.pasti[riga.pasto]}
                          {fascia !== undefined && (
                            <span class="nodo__fascia">
                              {interpola(T.oggi.fascia, {
                                da: fascia.da,
                                a: fascia.a,
                              })}
                            </span>
                          )}
                        </span>
                        <span class="nodo__titolo" style="display:block">
                          {piatto?.nome ?? riga.scelto}
                        </span>
                        {aperto && piatto?.nota !== undefined && (
                          <span class="nodo__nota">{piatto.nota}</span>
                        )}
                      </span>
                    </button>
                    <button
                      class="nodo__spunta"
                      type="button"
                      aria-pressed={riga.fatto}
                      aria-label={T.oggi.segnaFatto}
                      onClick={() => void commutaPasto(oggi.value, riga.pasto)}
                    >
                      <Icona
                        nome={riga.fatto ? "spunta" : "cerchio"}
                        dimensione={24}
                      />
                    </button>
                  </div>

                  {aperto && (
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
                              setAperti(aperti.filter((c) => c !== riga.pasto));
                            }}
                          >
                            <span>{piatti.get(id)?.nome ?? id}</span>
                            {piatti.get(id)?.anticipo === true && (
                              <span class="bollino">
                                {T.nutrizione.anticipoBreve}
                              </span>
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}

          {/* L'allenamento sta dentro la sera, subito dopo la cena: si
              accende con lei e, come lei, chiuso è una riga sola. */}
          {(() => {
            const aperto = eAperto("allenamento");
            const eFatto = impegno !== "riposo" && fattoOggi(impegno);
            return (
              <li
                class="nodo"
                data-tipo="allenamento"
                data-fatto={eFatto ? "si" : "no"}
                data-ora={eSera(ora) ? "adesso" : undefined}
                data-aperto={aperto ? "si" : "no"}
              >
                <span class="nodo__punto" aria-hidden="true">
                  {eFatto ? (
                    <Icona nome="spunta" dimensione={14} />
                  ) : (
                    <Icona nome="manubrio" dimensione={13} />
                  )}
                </span>
                <div class="carta">
                  <div class="nodo__testa">
                    <button
                      class="nodo__apri"
                      type="button"
                      onClick={() => commuta("allenamento")}
                      aria-expanded={aperto}
                    >
                      <span>
                        <span class="nodo__etichetta">
                          {T.oggi.allenamento}
                          <span class="nodo__fascia">
                            {interpola(T.oggi.fascia, {
                              da: SERA.da,
                              a: SERA.a,
                            })}
                          </span>
                        </span>
                        <span class="nodo__titolo" style="display:block">
                          {eTipoAllenamento(impegno)
                            ? (allenamento?.nome ?? T.impegni[impegno])
                            : T.impegni[impegno]}
                        </span>
                        {aperto && (
                          <span class="nodo__nota">
                            {eTipoAllenamento(impegno)
                              ? (allenamento?.sottotitolo ?? "")
                              : impegno === "basket"
                                ? T.oggi.basketOggi
                                : T.oggi.riposoAiuto}
                          </span>
                        )}
                      </span>
                    </button>
                    {eTipoAllenamento(impegno) && (
                      <button
                        class="nodo__spunta"
                        type="button"
                        aria-pressed={eFatto}
                        aria-label={T.oggi.allenamentoSpunta}
                        onClick={() =>
                          void commutaFatto({ data: oggi.value, impegno })
                        }
                      >
                        <Icona
                          nome={eFatto ? "spunta" : "cerchio"}
                          dimensione={24}
                        />
                      </button>
                    )}
                  </div>

                  {aperto && (
                    <>
                      {eTipoAllenamento(impegno) && (
                        <div class="bottoni" style="margin-top:var(--s3)">
                          <button
                            class="btn"
                            type="button"
                            onClick={() => vaiA("sessione", impegno)}
                          >
                            <Icona nome="play" dimensione={16} />
                            {T.oggi.avviaSessione}
                          </button>
                          <a
                            class="btn btn--vuoto"
                            href={indirizzo("allenamento", impegno)}
                          >
                            {T.oggi.vediAllenamento}
                          </a>
                        </div>
                      )}

                      {/* La spunta del basket c'è sempre: la partita capita quando capita. */}
                      <label class="interruttore">
                        <input
                          type="checkbox"
                          checked={fattoOggi("basket")}
                          onChange={() =>
                            void commutaFatto({
                              data: oggi.value,
                              impegno: "basket",
                            })
                          }
                        />
                        <span>{T.oggi.basketSpunta}</span>
                      </label>
                    </>
                  )}
                </div>
              </li>
            );
          })()}

          {/* A cosa pensare: una sezione sola, che si apre sulle sue
              mini-sezioni. Chiusa mostra quello pescato per oggi. */}
          <li
            class="nodo"
            data-tipo="pensiero"
            data-aperto={pensieriAperti ? "si" : "no"}
          >
            <span class="nodo__punto" aria-hidden="true">
              <Icona nome="pensieri" dimensione={13} />
            </span>
            <div class="carta">
              <div class="nodo__testa">
                <button
                  class="nodo__apri"
                  type="button"
                  aria-expanded={pensieriAperti}
                  onClick={() => setPensieriAperti(!pensieriAperti)}
                >
                  <span>
                    <span class="nodo__etichetta">{T.oggi.pensiero}</span>
                    <span class="nodo__titolo" style="display:block">
                      {progetto?.titolo ?? T.oggi.nessunPensiero}
                    </span>
                    {pensieriAperti && (
                      <span class="nodo__nota">
                        {progetto === undefined
                          ? T.oggi.nessunPensieroAiuto
                          : (voce?.testo ?? progetto.periodo ?? "")}
                      </span>
                    )}
                  </span>
                </button>
              </div>

              {pensieriAperti && (
                <div class="bottoni" style="margin-top:var(--s3)">
                  {apribili.length > 0 && (
                    <button
                      class="btn btn--vuoto"
                      type="button"
                      onClick={() => setPensieriAperti(!pensieriAperti)}
                    >
                      {T.oggi.tuttiPensieri}
                      <span class="micro">
                        {apribili.length === 1
                          ? T.oggi.unPensiero
                          : interpola(T.oggi.quantiPensieri, {
                              n: apribili.length,
                            })}
                      </span>
                    </button>
                  )}
                  {progetto !== undefined && (
                    <button
                      class="btn btn--vuoto"
                      type="button"
                      onClick={() => void cambiaPensiero()}
                    >
                      <Icona nome="dadi" dimensione={16} />
                      {T.oggi.altroPensiero}
                    </button>
                  )}
                  <a class="btn btn--vuoto" href={indirizzo("pensieri")}>
                    {progetto === undefined
                      ? T.pensieri.aggiungi
                      : T.stati.modifica}
                  </a>
                </div>
              )}

              {pensieriAperti && apribili.length > 0 && (
                <ul class="mini-pensieri">
                  {apribili.map((suo) => (
                    <MiniPensiero
                      progetto={suo}
                      key={suo.id}
                      apertoDiPartenza={suo.id === progetto?.id}
                    />
                  ))}
                </ul>
              )}
            </div>
          </li>
        </ul>
      </main>
    </>
  );
}
