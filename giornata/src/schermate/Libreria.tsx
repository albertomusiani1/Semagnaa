/**
 * Libri e film: cosa c'è da leggere, cosa c'è da vedere.
 *
 * Tre cose in una schermata: il consigliere («non so cosa guardare»), la
 * ricerca su quello che c'è, e il modo veloce di aggiungere un titolo —
 * dettandolo, che è come viene in mente.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import { eliminaOpera, giroConsiglio, oggi, opere, salvaOpera } from '../stato/negozio.ts';
import { pulisci } from '../dominio/testo.ts';
import {
  GENERI_CARTA,
  GENERI_SCHERMO,
  LUNGHEZZE,
  STATI,
  TIPI_CARTA,
  TIPI_SCHERMO,
  cerca,
  consiglia,
  generiDi,
  leggiDettatura,
  lunghezzaDi,
  mondoDi,
  quanteDaFare,
  semePerConsiglio,
} from '../dominio/opere.ts';
import type { Genere, Lunghezza, Mondo, Opera, Stato, Tipo } from '../dominio/opere.ts';
import { ascolta, voceDisponibile } from '../voce.ts';

function nuovoId(): string {
  return `opera-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Il nome della fascia di lunghezza, detto nel modo giusto per il mondo. */
function nomeLunghezza(lunghezza: Lunghezza, mondo: Mondo): string {
  const chiave = `${lunghezza}${mondo === 'schermo' ? 'Schermo' : 'Carta'}` as const;
  return T.lunghezzeOpera[chiave];
}

export function Libreria() {
  const tutte = opere.value;
  const [mondo, setMondo] = useState<Mondo | 'tutto'>('tutto');
  const [testo, setTesto] = useState('');
  const [generi, setGeneri] = useState<readonly Genere[]>([]);
  const [inModifica, setInModifica] = useState<Opera | null>(null);
  const [consigliere, setConsigliere] = useState(false);

  const tipiDelMondo: readonly Tipo[] =
    mondo === 'tutto' ? [] : mondo === 'schermo' ? TIPI_SCHERMO : TIPI_CARTA;
  const trovate = cerca(tutte, { testo, tipi: tipiDelMondo, generi });
  // I generi fra cui scegliere seguono il mondo che si sta guardando.
  const generiMostrati: readonly Genere[] =
    mondo === 'tutto' ? [...new Set([...GENERI_CARTA, ...GENERI_SCHERMO])] : generiDi(mondo);

  return (
    <>
      <Fascia
        titolo={T.libreria.titolo}
        sotto={interpola(T.libreria.sotto, {
          carta: quanteDaFare(tutte, 'carta'),
          schermo: quanteDaFare(tutte, 'schermo'),
        })}
      />

      <main class="schermata sale" id="contenuto">
        {/* Il consigliere: è la prima cosa, perché è la domanda che ci si fa. */}
        <button class="invito" type="button" onClick={() => setConsigliere(true)}>
          <span class="invito__testo">
            <span class="invito__titolo">{T.libreria.consiglioTitolo}</span>
            <span class="invito__sotto">{T.libreria.consiglioAiuto}</span>
          </span>
          <span class="invito__azione">
            <Icona nome="dadi" dimensione={20} />
          </span>
        </button>

        <div class="bottoni">
          <button
            class="btn btn--vuoto btn--pieno"
            type="button"
            onClick={() =>
              setInModifica({
                id: nuovoId(),
                titolo: '',
                tipo: 'romanzo',
                generi: [],
                stato: 'da-fare',
                aggiuntoIl: oggi.value,
              })
            }
          >
            <Icona nome="piu" dimensione={16} />
            {T.libreria.nuova}
          </button>
        </div>

        <div class="segmenti" role="group" aria-label={T.libreria.titolo}>
          {(['tutto', 'carta', 'schermo'] as const).map((quale) => (
            <button
              class="btn btn--scelta"
              type="button"
              key={quale}
              aria-pressed={mondo === quale}
              onClick={() => {
                setMondo(quale);
                setGeneri([]);
              }}
            >
              <span>{T.libreria[quale]}</span>
            </button>
          ))}
        </div>

        <label class="campo">
          <span class="campo__nome">{T.libreria.cerca}</span>
          <input
            type="search"
            value={testo}
            onInput={(e) => setTesto((e.target as HTMLInputElement).value)}
          />
        </label>

        <details class="piega">
          <summary>
            {T.libreria.generiFiltro}
            {generi.length > 0 ? ` · ${generi.length}` : ''}
          </summary>
          <div class="chip" role="group" aria-label={T.libreria.generiFiltro}>
            {generiMostrati.map((genere) => (
              <button
                class="btn btn--chip"
                type="button"
                key={genere}
                aria-pressed={generi.includes(genere)}
                onClick={() =>
                  setGeneri(
                    generi.includes(genere)
                      ? generi.filter((g) => g !== genere)
                      : [...generi, genere],
                  )
                }
              >
                {T.generiOpera[genere]}
              </button>
            ))}
          </div>
        </details>

        {tutte.length === 0 ? (
          <div class="vuoto">
            <p>{T.libreria.vuoto}</p>
            <p class="micro">{T.libreria.vuotoAiuto}</p>
          </div>
        ) : trovate.length === 0 ? (
          <p class="vuoto">{T.libreria.nessunRisultato}</p>
        ) : (
          <ul class="voci voci--opere">
            {trovate.map((opera) => (
              <Riga key={opera.id} opera={opera} onApri={() => setInModifica(opera)} />
            ))}
          </ul>
        )}
      </main>

      {inModifica !== null && (
        <Modulo
          opera={inModifica}
          esistente={tutte.some((o) => o.id === inModifica.id)}
          onChiudi={() => setInModifica(null)}
          onSalva={(opera) => {
            void salvaOpera(opera);
            setInModifica(null);
          }}
          onElimina={() => {
            void eliminaOpera(inModifica.id);
            setInModifica(null);
          }}
        />
      )}

      {consigliere && <Consigliere opere={tutte} onChiudi={() => setConsigliere(false)} />}
    </>
  );
}

/* --- Una riga dell'elenco -------------------------------------------------- */

function Riga({ opera, onApri }: { opera: Opera; onApri: () => void }) {
  const mondo = mondoDi(opera.tipo);
  const lunghezza = lunghezzaDi(opera);
  return (
    <li class="voce voce--opera" data-stato={opera.stato}>
      <button class="voce__apri" type="button" onClick={onApri}>
        <span class="voce__nome">{opera.titolo}</span>
        <span class="voce__sotto">
          {T.tipiOpera[opera.tipo]}
          {opera.autore !== undefined ? ` · ${opera.autore}` : ''}
          {opera.anno !== undefined ? ` · ${opera.anno}` : ''}
          {lunghezza !== undefined ? ` · ${nomeLunghezza(lunghezza, mondo)}` : ''}
        </span>
        {opera.generi.length > 0 && (
          <span class="voce__generi">
            {opera.generi.map((genere) => (
              <span class="bollino--genere" key={genere}>
                {T.generiOpera[genere]}
              </span>
            ))}
          </span>
        )}
      </button>
      <span class="voce__stato">
        {opera.stato === 'finito' && opera.voto !== undefined
          ? '★'.repeat(opera.voto)
          : T.statiOpera[opera.stato]}
      </span>
    </li>
  );
}

/* --- I chip dei generi ----------------------------------------------------- */

function ChipGeneri({
  elenco,
  scelti,
  onCambia,
  etichetta,
}: {
  elenco: readonly Genere[];
  scelti: readonly Genere[];
  onCambia: (generi: readonly Genere[]) => void;
  etichetta: string;
}) {
  return (
    <div class="campo">
      <span class="campo__nome">{etichetta}</span>
      <div class="chip" role="group" aria-label={etichetta}>
        {elenco.map((genere) => (
          <button
            class="btn btn--chip"
            type="button"
            key={genere}
            aria-pressed={scelti.includes(genere)}
            onClick={() =>
              onCambia(
                scelti.includes(genere)
                  ? scelti.filter((g) => g !== genere)
                  : [...scelti, genere],
              )
            }
          >
            {T.generiOpera[genere]}
          </button>
        ))}
      </div>
    </div>
  );
}

/* --- Il consigliere -------------------------------------------------------- */

function Consigliere({ opere: tutte, onChiudi }: { opere: readonly Opera[]; onChiudi: () => void }) {
  const [mondo, setMondo] = useState<Mondo | null>(null);
  const [tipi, setTipi] = useState<readonly Tipo[]>([]);
  const [generi, setGeneri] = useState<readonly Genere[]>([]);
  const [lunghezze, setLunghezze] = useState<readonly Lunghezza[]>([]);
  const [fatto, setFatto] = useState(false);

  const giro = giroConsiglio.value;
  const proposte =
    mondo === null || !fatto
      ? []
      : consiglia(
          tutte,
          {
            tipi: tipi.length > 0 ? tipi : mondo === 'schermo' ? TIPI_SCHERMO : TIPI_CARTA,
            generi,
            lunghezze,
          },
          semePerConsiglio(oggi.value, giro),
          3,
        );

  return (
    <Pannello titolo={T.libreria.consiglioTitolo} onChiudi={onChiudi}>
      {!fatto ? (
        <div class="consigliere">
          <p class="occhiello">{T.libreria.passoMondo}</p>
          <div class="chip">
            {(['carta', 'schermo'] as const).map((quale) => (
              <button
                class="btn btn--chip"
                type="button"
                key={quale}
                aria-pressed={mondo === quale}
                onClick={() => {
                  setMondo(quale);
                  setTipi([]);
                  setGeneri([]);
                  setLunghezze([]);
                }}
              >
                {quale === 'carta' ? T.libreria.mondoCarta : T.libreria.mondoSchermo}
              </button>
            ))}
          </div>

          {mondo !== null && (
            <>
              <p class="occhiello">{T.libreria.passoTipo}</p>
              <div class="chip">
                {(mondo === 'schermo' ? TIPI_SCHERMO : TIPI_CARTA).map((tipo) => (
                  <button
                    class="btn btn--chip"
                    type="button"
                    key={tipo}
                    aria-pressed={tipi.includes(tipo)}
                    onClick={() =>
                      setTipi(tipi.includes(tipo) ? tipi.filter((t) => t !== tipo) : [...tipi, tipo])
                    }
                  >
                    {T.tipiOpera[tipo]}
                  </button>
                ))}
              </div>

              <ChipGeneri
                elenco={generiDi(mondo)}
                scelti={generi}
                onCambia={setGeneri}
                etichetta={T.libreria.passoGenere}
              />

              <p class="occhiello">{T.libreria.passoDurata}</p>
              <div class="chip">
                {LUNGHEZZE.map((lunghezza) => (
                  <button
                    class="btn btn--chip"
                    type="button"
                    key={lunghezza}
                    aria-pressed={lunghezze.includes(lunghezza)}
                    onClick={() =>
                      setLunghezze(
                        lunghezze.includes(lunghezza)
                          ? lunghezze.filter((l) => l !== lunghezza)
                          : [...lunghezze, lunghezza],
                      )
                    }
                  >
                    {nomeLunghezza(lunghezza, mondo)}
                  </button>
                ))}
              </div>

              <button
                class="btn btn--grande btn--pieno"
                type="button"
                onClick={() => {
                  giroConsiglio.value = giro + 1;
                  setFatto(true);
                }}
              >
                {T.libreria.consiglioAzione}
              </button>
            </>
          )}
        </div>
      ) : (
        <div class="consigliere">
          <p class="occhiello">{T.libreria.proposte}</p>
          {proposte.length === 0 ? (
            <p class="vuoto">{T.libreria.nienteDaProporre}</p>
          ) : (
            <ul class="voci">
              {proposte.map((opera) => (
                <li class="voce" key={opera.id}>
                  <div class="voce__testo">
                    <p class="voce__nome">{opera.titolo}</p>
                    <p class="voce__sotto">
                      {T.tipiOpera[opera.tipo]}
                      {opera.autore !== undefined ? ` · ${opera.autore}` : ''}
                      {opera.generi.length > 0
                        ? ` · ${opera.generi.map((g) => T.generiOpera[g]).join(', ')}`
                        : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div class="bottoni">
            <button
              class="btn btn--pieno"
              type="button"
              onClick={() => (giroConsiglio.value = giro + 1)}
            >
              <Icona nome="dadi" dimensione={16} />
              {T.libreria.altraProposta}
            </button>
            <button class="btn btn--vuoto" type="button" onClick={() => setFatto(false)}>
              {T.libreria.ricomincia}
            </button>
          </div>
        </div>
      )}
    </Pannello>
  );
}

/* --- Il modulo di un titolo ------------------------------------------------ */

function Modulo({
  opera,
  esistente,
  onChiudi,
  onSalva,
  onElimina,
}: {
  opera: Opera;
  esistente: boolean;
  onChiudi: () => void;
  onSalva: (opera: Opera) => void;
  onElimina: () => void;
}) {
  const [titolo, setTitolo] = useState(opera.titolo);
  const [tipo, setTipo] = useState<Tipo>(opera.tipo);
  const [autore, setAutore] = useState(opera.autore ?? '');
  const [anno, setAnno] = useState(opera.anno?.toString() ?? '');
  const [generi, setGeneri] = useState<readonly Genere[]>(opera.generi);
  const [durata, setDurata] = useState(opera.durata?.toString() ?? '');
  const [stato, setStato] = useState<Stato>(opera.stato);
  const [voto, setVoto] = useState(opera.voto ?? 0);
  const [nota, setNota] = useState(opera.nota ?? '');
  const [inAscolto, setInAscolto] = useState(false);
  const [sentito, setSentito] = useState('');

  const mondo = mondoDi(tipo);

  function detta(): void {
    setInAscolto(true);
    setSentito('');
    ascolta(
      (frase, definitivo) => {
        setSentito(frase);
        if (!definitivo) return;
        const letto = leggiDettatura(frase);
        if (letto.titolo !== '') setTitolo(letto.titolo);
        if (letto.tipo !== undefined) setTipo(letto.tipo);
        if (letto.generi.length > 0) setGeneri(letto.generi);
      },
      () => setInAscolto(false),
    );
  }

  return (
    <Pannello titolo={esistente ? T.libreria.modifica : T.libreria.nuova} onChiudi={onChiudi}>
      <div class="campo">
        <span class="campo__nome">{T.libreria.campoTitolo}</span>
        <div class="riga riga--aggiungi">
          <input
            type="text"
            value={titolo}
            maxLength={160}
            onInput={(e) => setTitolo((e.target as HTMLInputElement).value)}
          />
          {voceDisponibile() && (
            <button
              class="btn btn--tondo"
              type="button"
              aria-label={T.libreria.vocePerDettare}
              aria-pressed={inAscolto}
              onClick={detta}
            >
              <Icona nome="microfono" dimensione={18} />
            </button>
          )}
        </div>
        {inAscolto && (
          <p class="ascolto" role="status">
            <span class="ascolto__punto" aria-hidden="true" />
            {sentito === '' ? T.libreria.ascolto : sentito}
          </p>
        )}
        {!voceDisponibile() && <span class="campo__aiuto">{T.libreria.voceNo}</span>}
        {voceDisponibile() && !inAscolto && <span class="campo__aiuto">{T.libreria.ascoltoAiuto}</span>}
      </div>

      <p class="campo__nome">{T.libreria.campoTipo}</p>
      <div class="chip">
        {[...TIPI_CARTA, ...TIPI_SCHERMO].map((quale) => (
          <button
            class="btn btn--chip"
            type="button"
            key={quale}
            aria-pressed={tipo === quale}
            onClick={() => {
              setTipo(quale);
              // Cambiando mondo i generi dell'altro scaffale non valgono più.
              const buoni = generiDi(mondoDi(quale));
              setGeneri(generi.filter((g) => buoni.includes(g)));
            }}
          >
            {T.tipiOpera[quale]}
          </button>
        ))}
      </div>

      <div class="riga">
        <label class="campo">
          <span class="campo__nome">{T.libreria.campoAutore}</span>
          <input
            type="text"
            value={autore}
            maxLength={120}
            onInput={(e) => setAutore((e.target as HTMLInputElement).value)}
          />
        </label>
        <label class="campo">
          <span class="campo__nome">{T.libreria.campoAnno}</span>
          <input
            type="number"
            min={1400}
            max={2100}
            value={anno}
            onInput={(e) => setAnno((e.target as HTMLInputElement).value)}
          />
        </label>
      </div>

      <ChipGeneri
        elenco={generiDi(mondo)}
        scelti={generi}
        onCambia={setGeneri}
        etichetta={T.libreria.campoGeneri}
      />

      <label class="campo">
        <span class="campo__nome">
          {mondo === 'schermo' ? T.libreria.campoDurataSchermo : T.libreria.campoDurataCarta}
        </span>
        <input
          type="number"
          min={1}
          max={5000}
          value={durata}
          onInput={(e) => setDurata((e.target as HTMLInputElement).value)}
        />
      </label>

      <p class="campo__nome">{T.libreria.campoStato}</p>
      <div class="chip">
        {STATI.map((quale) => (
          <button
            class="btn btn--chip"
            type="button"
            key={quale}
            aria-pressed={stato === quale}
            onClick={() => setStato(quale)}
          >
            {T.statiOpera[quale]}
          </button>
        ))}
      </div>

      {stato === 'finito' && (
        <>
          <p class="campo__nome">{T.libreria.campoVoto}</p>
          <div class="stelle" role="group" aria-label={T.libreria.campoVoto}>
            {[1, 2, 3, 4, 5].map((quante) => (
              <button
                class="stella"
                type="button"
                key={quante}
                aria-pressed={voto >= quante}
                aria-label={`${quante}`}
                onClick={() => setVoto(voto === quante ? 0 : quante)}
              >
                ★
              </button>
            ))}
          </div>
        </>
      )}

      <label class="campo">
        <span class="campo__nome">{T.libreria.campoNota}</span>
        <textarea
          rows={2}
          maxLength={400}
          value={nota}
          onInput={(e) => setNota((e.target as HTMLTextAreaElement).value)}
        />
      </label>

      <div class="bottoni bottoni--affiancati">
        {esistente && (
          <button
            class="btn btn--vuoto btn--tondo btn--tondo-pericolo"
            type="button"
            aria-label={T.libreria.elimina}
            onClick={onElimina}
          >
            <Icona nome="cestino" dimensione={18} />
          </button>
        )}
        <button
          class="btn btn--grande btn--pieno"
          type="button"
          disabled={pulisci(titolo) === ''}
          onClick={() =>
            onSalva({
              id: opera.id,
              titolo: pulisci(titolo),
              tipo,
              generi,
              stato,
              aggiuntoIl: opera.aggiuntoIl,
              ...(pulisci(autore) !== '' ? { autore: pulisci(autore) } : {}),
              ...(anno !== '' ? { anno: Number(anno) } : {}),
              ...(durata !== '' ? { durata: Number(durata) } : {}),
              ...(stato === 'finito' && voto > 0 ? { voto } : {}),
              ...(pulisci(nota) !== '' ? { nota: pulisci(nota) } : {}),
            })
          }
        >
          {T.libreria.salva}
        </button>
      </div>
    </Pannello>
  );
}
