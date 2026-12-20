/**
 * Impostazioni: aspetto, stagione, pasti da mostrare, e i dati.
 *
 * L'esportazione scrive un JSON con tutto dentro; l'importazione lo rilegge
 * chiave per chiave. È l'unico modo per portare la giornata su un altro
 * telefono, visto che non c'è nessun server.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import { indirizzo } from '../rotte.ts';
import {
  azzeraTutto,
  dati,
  impostaProfilo,
  obiettiviDelGiorno,
  generaPerStagione,
  impostaPastiAttivi,
  impostaStagione,
  impostaTema,
  istantanea,
  ripristina,
} from '../stato/negozio.ts';
import { eStagione } from '../dominio/calendario.ts';
import { PASTI, STAGIONI } from '../dominio/tipi.ts';
import { ATTIVITA, fabbisogno, metabolismoBasale } from '../dominio/nutrizione.ts';
import type { Attivita, Sesso } from '../dominio/nutrizione.ts';
import type { Pasto } from '../dominio/tipi.ts';
import type { Dati } from '../stato/archivio.ts';

/** Spuntino e merenda si possono spegnere; gli altri tre restano. */
const SPEGNIBILI: readonly Pasto[] = ['spuntino', 'merenda'];

const VERSIONE = __VERSIONE__;

/** Legge un numero da un campo, tenendo il vecchio valore se è vuoto o fuori scala. */
function numero(evento: Event, precedente: number, minimo: number, massimo: number): number {
  const letto = Number((evento.target as HTMLInputElement).value);
  if (!Number.isFinite(letto) || letto < minimo || letto > massimo) return precedente;
  return letto;
}

const NOME_ATTIVITA: Record<Attivita, () => string> = {
  bassa: () => T.nutrizione.attivitaBassa,
  media: () => T.nutrizione.attivitaMedia,
  alta: () => T.nutrizione.attivitaAlta,
  'molto-alta': () => T.nutrizione.attivitaMoltoAlta,
};

export function Impostazioni() {
  const profilo = dati.profilo.value;
  const meta = obiettiviDelGiorno.value;
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const [confermaAzzera, setConfermaAzzera] = useState(false);
  const attivi = dati.pastiAttivi.value;

  function esporta(): void {
    const testo = JSON.stringify(istantanea(), null, 2);
    const indirizzoFile = URL.createObjectURL(new Blob([testo], { type: 'application/json' }));
    const collegamento = document.createElement('a');
    collegamento.href = indirizzoFile;
    collegamento.download = `giornata-${new Date().toISOString().slice(0, 10)}.json`;
    collegamento.click();
    URL.revokeObjectURL(indirizzoFile);
  }

  async function importa(file: File): Promise<void> {
    try {
      await ripristina(JSON.parse(await file.text()) as Record<string, unknown>);
      setMessaggio(T.impostazioni.importato);
    } catch {
      setMessaggio(T.impostazioni.importoFallito);
    }
  }

  return (
    <>
      <Fascia
        titolo={T.impostazioni.titolo}
        azione={
          <a class="fascia__azione" href={indirizzo('oggi')} aria-label={T.stati.indietro}>
            <Icona nome="indietro" dimensione={20} />
          </a>
        }
      />

      <main class="schermata sale" id="contenuto">
        <h2 class="titolo-sezione">{T.impostazioni.aspetto}</h2>
        <label class="campo">
          <span class="campo__nome">{T.impostazioni.tema}</span>
          <select
            value={dati.tema.value}
            onChange={(e) => void impostaTema((e.target as HTMLSelectElement).value as Dati['tema'])}
          >
            <option value="auto">{T.impostazioni.temaAuto}</option>
            <option value="chiaro">{T.impostazioni.temaChiaro}</option>
            <option value="scuro">{T.impostazioni.temaScuro}</option>
          </select>
        </label>

        <h2 class="titolo-sezione">{T.impostazioni.giornata}</h2>
        <label class="campo">
          <span class="campo__nome">{T.impostazioni.stagione}</span>
          <select
            value={dati.stagione.value}
            onChange={(e) => void impostaStagione((e.target as HTMLSelectElement).value as Dati['stagione'])}
          >
            <option value="auto">{T.stagioni.auto}</option>
            {STAGIONI.map((s) => (
              <option value={s} key={s}>
                {T.stagioni[s]}
              </option>
            ))}
          </select>
          <span class="campo__aiuto">{T.impostazioni.stagioneAiuto}</span>
        </label>

        <p class="campo__nome">{T.impostazioni.pasti}</p>
        <div class="bottoni">
          {PASTI.map((pasto) => {
            const spegnibile = SPEGNIBILI.includes(pasto);
            return (
              <button
                class="btn btn--scelta"
                style="width:auto"
                type="button"
                key={pasto}
                disabled={!spegnibile}
                aria-pressed={attivi.includes(pasto)}
                onClick={() =>
                  void impostaPastiAttivi(
                    attivi.includes(pasto)
                      ? attivi.filter((p) => p !== pasto)
                      : PASTI.filter((p) => p === pasto || attivi.includes(p)),
                  )
                }
              >
                {T.pasti[pasto]}
              </button>
            );
          })}
        </div>
        <p class="micro">{T.impostazioni.pastiAiuto}</p>

        <button
          class="btn btn--grande"
          type="button"
          onClick={async () => {
            // Ogni menù tenuto da parte è una settimana a sé: si rifanno
            // tutti, ognuno con la sua chiave.
            for (const chiave of Object.keys(dati.menu.value)) {
              const [quale, lunedi] = chiave.split(':');
              if (quale !== undefined && lunedi !== undefined && eStagione(quale)) {
                await generaPerStagione(quale, lunedi);
              }
            }
            setMessaggio(T.impostazioni.menuRigenerati);
          }}
        >
          {T.impostazioni.rigeneraMenu}
        </button>

        <h2 class="titolo-sezione">{T.nutrizione.profilo}</h2>
        <p class="micro">{T.nutrizione.profiloAiuto}</p>

        <label class="campo">
          <span class="campo__nome">{T.nutrizione.sesso}</span>
          <select
            value={profilo.sesso}
            onChange={(e) =>
              void impostaProfilo({ ...profilo, sesso: (e.target as HTMLSelectElement).value as Sesso })
            }
          >
            <option value="uomo">{T.nutrizione.uomo}</option>
            <option value="donna">{T.nutrizione.donna}</option>
          </select>
        </label>

        <div class="riga">
          <label class="campo">
            <span class="campo__nome">{T.nutrizione.eta}</span>
            <input
              type="number"
              min={14}
              max={100}
              value={profilo.eta}
              onInput={(e) => void impostaProfilo({ ...profilo, eta: numero(e, profilo.eta, 14, 100) })}
            />
          </label>
          <label class="campo">
            <span class="campo__nome">{T.nutrizione.peso}</span>
            <input
              type="number"
              min={35}
              max={200}
              value={profilo.peso}
              onInput={(e) => void impostaProfilo({ ...profilo, peso: numero(e, profilo.peso, 35, 200) })}
            />
          </label>
          <label class="campo">
            <span class="campo__nome">{T.nutrizione.altezza}</span>
            <input
              type="number"
              min={130}
              max={220}
              value={profilo.altezza}
              onInput={(e) => void impostaProfilo({ ...profilo, altezza: numero(e, profilo.altezza, 130, 220) })}
            />
          </label>
        </div>

        <label class="campo">
          <span class="campo__nome">{T.nutrizione.attivita}</span>
          <select
            value={profilo.attivita}
            onChange={(e) =>
              void impostaProfilo({ ...profilo, attivita: (e.target as HTMLSelectElement).value as Attivita })
            }
          >
            {ATTIVITA.map((livello) => (
              <option value={livello} key={livello}>
                {NOME_ATTIVITA[livello]()}
              </option>
            ))}
          </select>
        </label>

        <div class="riga">
          <label class="campo">
            <span class="campo__nome">{T.nutrizione.proteinePerKg}</span>
            <input
              type="number"
              min={0.8}
              max={2.5}
              step={0.1}
              value={profilo.proteinePerKg}
              onInput={(e) =>
                void impostaProfilo({ ...profilo, proteinePerKg: numero(e, profilo.proteinePerKg, 0.8, 2.5) })
              }
            />
            <span class="campo__aiuto">{T.nutrizione.proteinePerKgAiuto}</span>
          </label>
          <label class="campo">
            <span class="campo__nome">{T.nutrizione.quotaGrassi}</span>
            <input
              type="number"
              min={20}
              max={40}
              step={1}
              value={Math.round(profilo.quotaGrassi * 100)}
              onInput={(e) =>
                void impostaProfilo({
                  ...profilo,
                  quotaGrassi: numero(e, profilo.quotaGrassi * 100, 20, 40) / 100,
                })
              }
            />
            <span class="campo__aiuto">{T.nutrizione.quotaGrassiAiuto}</span>
          </label>
        </div>

        <ul class="voci">
          <li class="voce">
            <p class="voce__sotto">{interpola(T.nutrizione.basale, { n: metabolismoBasale(profilo) })}</p>
          </li>
          <li class="voce">
            <p class="voce__nome">{interpola(T.nutrizione.fabbisogno, { n: fabbisogno(profilo) })}</p>
            <p class="voce__sotto">
              {T.nutrizione.proteine} {meta.proteine} g · {T.nutrizione.carboidrati} {meta.carboidrati} g ·{' '}
              {T.nutrizione.grassi} {meta.grassi} g · {T.nutrizione.fibra} {meta.fibra} g
            </p>
          </li>
        </ul>
        <p class="micro">{T.nutrizione.comeSiCalcola}</p>
        <p class="micro">{T.nutrizione.fonti}</p>

        <h2 class="titolo-sezione">{T.impostazioni.dati}</h2>
        <button class="btn btn--grande" type="button" onClick={esporta}>
          {T.impostazioni.esporta}
        </button>
        <p class="micro">{T.impostazioni.esportaAiuto}</p>

        <label class="campo">
          <span class="campo__nome">{T.impostazioni.importa}</span>
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (file !== undefined) void importa(file);
            }}
          />
        </label>

        <button class="btn btn--grande btn--pericolo" type="button" onClick={() => setConfermaAzzera(true)}>
          {T.impostazioni.azzera}
        </button>
        <p class="micro">{T.impostazioni.azzeraAiuto}</p>

        <h2 class="titolo-sezione">{T.info.titolo}</h2>
        <ul class="voci">
          <li class="voce">
            <p class="voce__sotto">{T.info.offline}</p>
          </li>
          <li class="voce">
            <p class="voce__sotto">{T.info.dieta}</p>
          </li>
          <li class="voce">
            <p class="voce__sotto">{T.info.allenamenti}</p>
          </li>
          <li class="voce">
            <p class="voce__sotto">{T.info.daFare}</p>
          </li>
        </ul>
        <p class="micro">{interpola(T.impostazioni.versione, { versione: VERSIONE })}</p>
      </main>

      {messaggio !== null && (
        <div class="avviso" role="status">
          <p>{messaggio}</p>
          <button class="btn btn--vuoto" type="button" onClick={() => setMessaggio(null)}>
            {T.stati.chiudi}
          </button>
        </div>
      )}

      {confermaAzzera && (
        <Pannello titolo={T.impostazioni.azzera} onChiudi={() => setConfermaAzzera(false)}>
          <p>{T.impostazioni.confermaAzzera}</p>
          <p class="micro">{T.impostazioni.azzeraAiuto}</p>
          <div class="bottoni">
            <button
              class="btn btn--grande btn--pericolo"
              type="button"
              onClick={async () => {
                await azzeraTutto();
                setConfermaAzzera(false);
                setMessaggio(T.impostazioni.azzerato);
              }}
            >
              {T.impostazioni.azzera}
            </button>
            <button class="btn btn--grande" type="button" onClick={() => setConfermaAzzera(false)}>
              {T.stati.annulla}
            </button>
          </div>
        </Pannello>
      )}
    </>
  );
}
