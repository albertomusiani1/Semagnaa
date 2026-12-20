/**
 * Le cose a cui pensare: elenchi che si aprono solo quando servono.
 *
 * Una scheda per pensiero ("dove andare a marzo"), dentro le righe con la
 * spunta. Quelle segnate «può uscire nella home» entrano nel giro del
 * pensiero del giorno.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import { rotta } from '../rotte.ts';
import { dati, eliminaProgetto, oggi, salvaProgetto } from '../stato/negozio.ts';
import { aggiungiVoce, aperte, avanzamento, commutaVoce, ordinaProgetti, rimuoviVoce } from '../dominio/progetti.ts';
import { pulisci } from '../dominio/testo.ts';
import type { Progetto } from '../dominio/tipi.ts';

function nuovoId(prefisso: string): string {
  return `${prefisso}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function Pensieri() {
  const [mostraArchiviati, setMostraArchiviati] = useState(false);
  const [inModifica, setInModifica] = useState<Progetto | null>(null);
  const [daEliminare, setDaEliminare] = useState<Progetto | null>(null);
  // Arrivando dalla home (#/pensieri/<id>) la scheda giusta parte aperta.
  const [aperto, setAperto] = useState<string>(rotta.value.parametro);

  const tutti = ordinaProgetti(dati.progetti.value);
  const visibili = tutti.filter((progetto) => mostraArchiviati || !progetto.archiviato);
  const archiviati = tutti.filter((progetto) => progetto.archiviato).length;

  function nuovo(): Progetto {
    const adesso = oggi.value;
    return {
      id: nuovoId('pensiero'),
      titolo: '',
      pensiero: true,
      archiviato: false,
      voci: [],
      creatoIl: adesso,
      aggiornatoIl: adesso,
    };
  }

  return (
    <>
      <Fascia titolo={T.pensieri.titolo} sotto={T.pensieri.sottotitolo} />

      <main class="schermata sale" id="contenuto">
        <div class="titolo-sezione">
          <p class="micro" style="margin:0">
            {visibili.length === 1 ? T.pensieri.contaUna : interpola(T.pensieri.conta, { n: visibili.length })}
          </p>
          <button class="btn btn--vuoto" type="button" onClick={() => setInModifica(nuovo())}>
            <Icona nome="piu" dimensione={16} />
            {T.pensieri.aggiungi}
          </button>
        </div>

        {visibili.length === 0 ? (
          <div class="vuoto">
            <p>{T.pensieri.vuoto}</p>
            <p class="micro">{T.pensieri.vuotoAiuto}</p>
          </div>
        ) : (
          <div class="lista-pensieri">
            {visibili.map((progetto) => (
              <Scheda
                progetto={progetto}
                key={progetto.id}
                aperto={aperto === progetto.id}
                onApri={() => setAperto(aperto === progetto.id ? '' : progetto.id)}
                onModifica={() => setInModifica(progetto)}
                onElimina={() => setDaEliminare(progetto)}
              />
            ))}
          </div>
        )}

        {archiviati > 0 && (
          <label class="interruttore">
            <input
              type="checkbox"
              checked={mostraArchiviati}
              onChange={(e) => setMostraArchiviati((e.target as HTMLInputElement).checked)}
            />
            <span>
              {T.pensieri.mostraArchiviati} ({archiviati})
            </span>
          </label>
        )}
      </main>

      {inModifica !== null && (
        <Modulo
          progetto={inModifica}
          onChiudi={() => setInModifica(null)}
          onSalva={(modificato) => {
            void salvaProgetto(modificato);
            setAperto(modificato.id);
            setInModifica(null);
          }}
        />
      )}

      {daEliminare !== null && (
        <Pannello titolo={T.pensieri.elimina} onChiudi={() => setDaEliminare(null)}>
          <p>{interpola(T.pensieri.confermaElimina, { titolo: daEliminare.titolo })}</p>
          <p class="micro">{T.pensieri.confermaEliminaAiuto}</p>
          <div class="bottoni">
            <button
              class="btn btn--grande btn--pericolo"
              type="button"
              onClick={() => {
                void eliminaProgetto(daEliminare.id);
                setDaEliminare(null);
              }}
            >
              {T.stati.elimina}
            </button>
            <button class="btn btn--grande" type="button" onClick={() => setDaEliminare(null)}>
              {T.stati.annulla}
            </button>
          </div>
        </Pannello>
      )}
    </>
  );
}

/* --- Una scheda ----------------------------------------------------------- */

function Scheda({
  progetto,
  aperto,
  onApri,
  onModifica,
  onElimina,
}: {
  progetto: Progetto;
  aperto: boolean;
  onApri: () => void;
  onModifica: () => void;
  onElimina: () => void;
}) {
  const [riga, setRiga] = useState('');
  const quante = aperte(progetto);
  const quota = Math.round(avanzamento(progetto) * 100);

  function aggiungi(): void {
    const testo = pulisci(riga);
    if (testo === '') return;
    void salvaProgetto(
      aggiungiVoce(progetto, { id: nuovoId('voce'), testo, fatta: false }, oggi.value),
    );
    setRiga('');
  }

  return (
    <article class="scheda-pensiero" data-archiviato={progetto.archiviato ? 'si' : 'no'}>
      <div class="scheda-pensiero__testa">
        <button class="gruppo__apri" type="button" aria-expanded={aperto} onClick={onApri}>
          <span>
            <span class="scheda-pensiero__titolo">{progetto.titolo}</span>
            {progetto.periodo !== undefined && <span class="voce__sotto"> · {progetto.periodo}</span>}
          </span>
          <span class="micro">
            {progetto.voci.length === 0
              ? ''
              : quante === 0
                ? T.pensieri.tutteFatte
                : quante === 1
                  ? T.pensieri.aperteUna
                  : interpola(T.pensieri.aperte, { n: quante })}
          </span>
        </button>
      </div>

      {progetto.voci.length > 0 && (
        <div class="avanzamento" aria-hidden="true">
          <div style={`width:${quota}%`} />
        </div>
      )}

      {aperto && (
        <div class="scheda-pensiero__corpo">
          {/* La nota è un foglietto a parte: se resta un paragrafo grigio
              sotto al titolo non si capisce che cos'è. */}
          {progetto.nota !== undefined && (
            <p class="nota-pensiero">
              <span class="nota-pensiero__nome">{T.pensieri.nota}</span>
              {progetto.nota}
            </p>
          )}

          <p class="occhiello">{T.pensieri.cose}</p>
          {progetto.voci.length === 0 && <p class="piccolo tenue vuoto-voci">{T.pensieri.nessunaVoce}</p>}

          {progetto.voci.map((voce) => (
            <div class="riga-voce" data-fatta={voce.fatta ? 'si' : 'no'} key={voce.id}>
              <label>
                <input
                  type="checkbox"
                  checked={voce.fatta}
                  onChange={() => void salvaProgetto(commutaVoce(progetto, voce.id, oggi.value))}
                />
                <span>{voce.testo}</span>
              </label>
              <button
                class="btn btn--vuoto"
                type="button"
                aria-label={`${T.stati.elimina}: ${voce.testo}`}
                onClick={() => void salvaProgetto(rimuoviVoce(progetto, voce.id, oggi.value))}
              >
                <Icona nome="croce" dimensione={14} />
              </button>
            </div>
          ))}

          <div class="riga riga--aggiungi">
            <input
              type="text"
              value={riga}
              placeholder={T.pensieri.testoVoce}
              aria-label={T.pensieri.testoVoce}
              maxLength={140}
              onInput={(e) => setRiga((e.target as HTMLInputElement).value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') aggiungi();
              }}
            />
            <button
              class="btn btn--tondo"
              type="button"
              aria-label={T.stati.aggiungi}
              onClick={aggiungi}
              disabled={pulisci(riga) === ''}
            >
              <Icona nome="piu" dimensione={18} />
            </button>
          </div>

          {/* Le tre azioni sul pensiero: solo icone, in fondo e allineate a
              destra, così non competono con il campo per aggiungere. */}
          <div class="azioni-pensiero">
            <button
              class="btn btn--vuoto btn--tondo"
              type="button"
              aria-label={T.stati.modifica}
              title={T.stati.modifica}
              onClick={onModifica}
            >
              <Icona nome="matita" dimensione={18} />
            </button>
            <button
              class="btn btn--vuoto btn--tondo"
              type="button"
              aria-label={progetto.archiviato ? T.pensieri.disarchivia : T.pensieri.archivia}
              title={progetto.archiviato ? T.pensieri.disarchivia : T.pensieri.archivia}
              onClick={() =>
                void salvaProgetto({
                  ...progetto,
                  archiviato: !progetto.archiviato,
                  aggiornatoIl: oggi.value,
                })
              }
            >
              <Icona nome="archivio" dimensione={18} />
            </button>
            <button
              class="btn btn--vuoto btn--tondo btn--tondo-pericolo"
              type="button"
              aria-label={T.pensieri.elimina}
              title={T.pensieri.elimina}
              onClick={onElimina}
            >
              <Icona nome="cestino" dimensione={18} />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

/* --- Il modulo ------------------------------------------------------------ */

function Modulo({
  progetto,
  onChiudi,
  onSalva,
}: {
  progetto: Progetto;
  onChiudi: () => void;
  onSalva: (progetto: Progetto) => void;
}) {
  const [titolo, setTitolo] = useState(progetto.titolo);
  const [periodo, setPeriodo] = useState(progetto.periodo ?? '');
  const [nota, setNota] = useState(progetto.nota ?? '');
  const [pensiero, setPensiero] = useState(progetto.pensiero);

  function salva(): void {
    const modificato: Progetto = {
      ...progetto,
      titolo: pulisci(titolo),
      pensiero,
      aggiornatoIl: oggi.value,
    };
    if (pulisci(periodo) !== '') modificato.periodo = pulisci(periodo);
    else delete modificato.periodo;
    if (pulisci(nota) !== '') modificato.nota = pulisci(nota);
    else delete modificato.nota;
    onSalva(modificato);
  }

  return (
    <Pannello titolo={progetto.titolo === '' ? T.pensieri.aggiungi : T.stati.modifica} onChiudi={onChiudi}>
      <label class="campo">
        <span class="campo__nome">{T.pensieri.titoloCampo}</span>
        <input
          type="text"
          value={titolo}
          maxLength={100}
          onInput={(e) => setTitolo((e.target as HTMLInputElement).value)}
        />
      </label>
      <label class="campo">
        <span class="campo__nome">{T.pensieri.periodoCampo}</span>
        <input
          type="text"
          value={periodo}
          maxLength={60}
          onInput={(e) => setPeriodo((e.target as HTMLInputElement).value)}
        />
        <span class="campo__aiuto">{T.pensieri.periodoAiuto}</span>
      </label>
      <label class="campo">
        <span class="campo__nome">{T.pensieri.notaCampo}</span>
        <textarea
          rows={3}
          maxLength={400}
          value={nota}
          onInput={(e) => setNota((e.target as HTMLTextAreaElement).value)}
        />
      </label>
      <label class="interruttore">
        <input
          type="checkbox"
          checked={pensiero}
          onChange={(e) => setPensiero((e.target as HTMLInputElement).checked)}
        />
        <span>{T.pensieri.pensieroCampo}</span>
      </label>
      <button class="btn btn--grande btn--pieno" type="button" disabled={pulisci(titolo) === ''} onClick={salva}>
        {T.stati.salva}
      </button>
    </Pannello>
  );
}
