/**
 * Ingredienti e piatti, due linguette nella stessa schermata.
 *
 * L'ordine è quello deciso: prima si dice cosa c'è di stagione, poi si
 * guarda cosa ne esce da mangiare. Il menù della settimana viene dopo, e si
 * rigenera da solo appena qui dentro cambia qualcosa.
 */
import { useState } from 'preact/hooks';
import { T, interpola } from '../i18n';
import { fibraDi } from '../dominio/fibra.ts';
import { Fascia } from '../componenti/Fascia.tsx';
import { Icona } from '../componenti/Icona.tsx';
import { Pannello } from '../componenti/Pannello.tsx';
import {
  commutaGruppo,
  commutaPiattoEscluso,
  commutaStagione,
  dati,
  eliminaIngrediente,
  eliminaPiatto,
  ingredienti,
  piatti,
  salvaIngrediente,
  salvaPiatto,
  stagione as stagioneCorrente,
} from '../stato/negozio.ts';
import { ingredienteAttivo, ingredientiAttivi, piattoDisponibile } from '../dominio/menu.ts';
import { normalizza, pulisci } from '../dominio/testo.ts';
import { FAMIGLIE, PASTI, RUOLI, STAGIONI } from '../dominio/tipi.ts';
import type { Famiglia, Pasto, Ruolo, Stagione, Valori } from '../dominio/tipi.ts';

/** Identificatore locale: nessuna dipendenza, nessuna collisione pratica. */
function nuovoId(prefisso: string): string {
  return `${prefisso}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function Cucina() {
  const [linguetta, setLinguetta] = useState<'ingredienti' | 'piatti'>('ingredienti');
  const [stagione, setStagione] = useState<Stagione>(stagioneCorrente.value);
  const [cerca, setCerca] = useState('');
  const [nuovo, setNuovo] = useState<'ingrediente' | 'piatto' | null>(null);
  // I gruppi stanno chiusi: centoventinove ingredienti aperti sono un muro.
  const [gruppoAperto, setGruppoAperto] = useState<Ruolo | null>(null);
  const [pastoAperto, setPastoAperto] = useState<Pasto | null>('cena');
  const [soloAnticipo, setSoloAnticipo] = useState(false);

  const spenti = dati.ingredientiSpenti.value;
  const attivi = ingredientiAttivi(ingredienti.value, stagione, spenti);
  const esclusi = dati.piattiEsclusi.value;

  return (
    <>
      <Fascia titolo={T.cucina.titolo} sotto={T.cucina.sottotitolo} />

      <main class="schermata sale" id="contenuto">
        <div class="bottoni" style="margin-bottom:var(--s4)">
          <button
            class="btn btn--scelta"
            type="button"
            style="width:auto"
            aria-pressed={linguetta === 'ingredienti'}
            onClick={() => setLinguetta('ingredienti')}
          >
            {T.cucina.ingredienti}
          </button>
          <button
            class="btn btn--scelta"
            type="button"
            style="width:auto"
            aria-pressed={linguetta === 'piatti'}
            onClick={() => setLinguetta('piatti')}
          >
            {T.cucina.piatti}
          </button>
        </div>

        <label class="campo">
          <span class="campo__nome">{T.ingredienti.stagioneMostrata}</span>
          <select value={stagione} onChange={(e) => setStagione((e.target as HTMLSelectElement).value as Stagione)}>
            {STAGIONI.map((s) => (
              <option value={s} key={s}>
                {T.stagioni[s]}
              </option>
            ))}
          </select>
        </label>

        {linguetta === 'ingredienti' ? (
          <>
            <label class="campo">
              <span class="campo__nome">{T.ingredienti.cerca}</span>
              <input type="search" value={cerca} onInput={(e) => setCerca((e.target as HTMLInputElement).value)} />
            </label>

            <div class="titolo-sezione">
              <p class="micro" style="margin:0">
                {interpola(T.ingredienti.contaAttivi, { attivi: attivi.size, totale: ingredienti.value.length })}
              </p>
              <button class="btn btn--vuoto" type="button" onClick={() => setNuovo('ingrediente')}>
                <Icona nome="piu" dimensione={16} />
                {T.stati.aggiungi}
              </button>
            </div>

            {RUOLI.map((ruolo) => {
              const delGruppo = ingredienti.value.filter(
                (i) => i.ruolo === ruolo && normalizza(i.nome).includes(normalizza(cerca)),
              );
              if (delGruppo.length === 0) return null;
              // Cercando si aprono tutti: quello che si cerca deve vedersi.
              const apertoQui = gruppoAperto === ruolo || pulisci(cerca) !== '';
              const accesiQui = delGruppo.filter((i) => ingredienteAttivo(i, stagione, spenti)).length;
              return (
                <section class="gruppo" key={ruolo}>
                  <div class="gruppo__testa">
                    <button
                      class="gruppo__apri"
                      type="button"
                      aria-expanded={apertoQui}
                      onClick={() => setGruppoAperto(gruppoAperto === ruolo ? null : ruolo)}
                    >
                      <h2>{T.ruoli[ruolo]}</h2>
                      <span class="micro">
                        {accesiQui}/{delGruppo.length}
                      </span>
                    </button>
                  </div>
                  {apertoQui && (
                    <div class="bottoni" style="padding:0 var(--s3) var(--s2)">
                      <button
                        class="btn btn--vuoto"
                        type="button"
                        onClick={() => void commutaGruppo(delGruppo, stagione, false)}
                      >
                        {T.ingredienti.spegniTutti}
                      </button>
                      <button
                        class="btn btn--vuoto"
                        type="button"
                        onClick={() => void commutaGruppo(delGruppo, stagione, true)}
                      >
                        {T.ingredienti.accendiTutti}
                      </button>
                    </div>
                  )}
                  {apertoQui && (
                  <ul class="voci">
                    {delGruppo.map((ingrediente) => (
                      <li class="voce" key={ingrediente.id}>
                        <div class="voce__testo">
                          <p class="voce__nome">{ingrediente.nome}</p>
                          {ingrediente.personale === true && <p class="voce__sotto">{T.ingredienti.personale}</p>}
                        </div>
                        <div class="stagioni">
                          {STAGIONI.map((s) => (
                            <button
                              type="button"
                              key={s}
                              aria-pressed={ingredienteAttivo(ingrediente, s, spenti)}
                              aria-label={`${ingrediente.nome} — ${T.stagioni[s]}`}
                              title={T.stagioni[s]}
                              onClick={() => void commutaStagione(ingrediente, s)}
                            >
                              {T.stagioni[s].slice(0, 1)}
                            </button>
                          ))}
                        </div>
                        {ingrediente.personale === true && (
                          <button
                            class="btn btn--vuoto"
                            type="button"
                            aria-label={T.ingredienti.elimina}
                            onClick={() => void eliminaIngrediente(ingrediente.id)}
                          >
                            <Icona nome="cestino" dimensione={16} />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                  )}
                </section>
              );
            })}
          </>
        ) : (
          <>
            <div class="titolo-sezione">
              <p class="micro" style="margin:0">
                {interpola(T.piatti.conta, {
                  n: piatti.value.filter((p) => piattoDisponibile(p, attivi)).length,
                })}
              </p>
              <button class="btn btn--vuoto" type="button" onClick={() => setNuovo('piatto')}>
                <Icona nome="piu" dimensione={16} />
                {T.stati.aggiungi}
              </button>
            </div>

            <label class="interruttore">
              <input
                type="checkbox"
                checked={soloAnticipo}
                onChange={(e) => setSoloAnticipo((e.target as HTMLInputElement).checked)}
              />
              <span>{T.nutrizione.soloAnticipo}</span>
            </label>

            {PASTI.map((pasto) => {
              const delPasto = piatti.value.filter(
                (piatto) =>
                  piatto.pasti.includes(pasto) &&
                  piattoDisponibile(piatto, attivi) &&
                  (!soloAnticipo || piatto.anticipo === true),
              );
              if (delPasto.length === 0) return null;
              return (
                <section class="gruppo" key={pasto}>
                  <div class="gruppo__testa">
                    <button
                      class="gruppo__apri"
                      type="button"
                      aria-expanded={pastoAperto === pasto}
                      onClick={() => setPastoAperto(pastoAperto === pasto ? null : pasto)}
                    >
                      <h2>{T.pasti[pasto]}</h2>
                      <span class="micro">{delPasto.length}</span>
                    </button>
                  </div>
                  {pastoAperto === pasto && (
                  <ul class="voci">
                    {delPasto.map((piatto) => {
                      const tolto = esclusi.includes(piatto.id);
                      return (
                        <li class="voce" key={piatto.id} style={tolto ? 'opacity:.55' : undefined}>
                          <div class="voce__testo">
                            <p class="voce__nome">{piatto.nome}</p>
                            <p class="voce__sotto">
                              {T.famiglie[piatto.famiglia]}
                              {piatto.personale === true ? ` · ${T.ingredienti.personale}` : ''}
                              {piatto.anticipo === true && (
                                <span class="bollino">{T.nutrizione.anticipoBreve}</span>
                              )}
                            </p>
                          </div>
                          {/* Solo l'icona: con il nome per esteso la riga
                              andava a capo e l'elenco sembrava storto. */}
                          <button
                            class="btn btn--vuoto btn--tondo"
                            type="button"
                            aria-label={`${tolto ? T.piatti.reintegra : T.piatti.escluso}: ${piatto.nome}`}
                            title={tolto ? T.piatti.reintegra : T.piatti.escluso}
                            onClick={() => void commutaPiattoEscluso(piatto.id)}
                          >
                            <Icona nome={tolto ? 'piu' : 'croce'} dimensione={16} />
                          </button>
                          {piatto.personale === true && (
                            <button
                              class="btn btn--vuoto"
                              type="button"
                              aria-label={T.stati.elimina}
                              onClick={() => void eliminaPiatto(piatto.id)}
                            >
                              <Icona nome="cestino" dimensione={16} />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  )}
                </section>
              );
            })}
          </>
        )}
      </main>

      {nuovo === 'ingrediente' && (
        <ModuloIngrediente
          onChiudi={() => setNuovo(null)}
          onSalva={(nome, ruolo, stagioni) => {
            void salvaIngrediente({ id: nuovoId('ing'), nome, ruolo, stagioni, personale: true });
            setNuovo(null);
          }}
        />
      )}

      {nuovo === 'piatto' && (
        <ModuloPiatto
          onChiudi={() => setNuovo(null)}
          onSalva={(piatto) => {
            void salvaPiatto(piatto);
            setNuovo(null);
          }}
        />
      )}
    </>
  );
}

/* --- I due moduli, dentro un pannello che sale dal basso ------------------ */

function ModuloIngrediente({
  onChiudi,
  onSalva,
}: {
  onChiudi: () => void;
  onSalva: (nome: string, ruolo: Ruolo, stagioni: readonly Stagione[]) => void;
}) {
  const [nome, setNome] = useState('');
  const [ruolo, setRuolo] = useState<Ruolo>('verdura');
  const [stagioni, setStagioni] = useState<readonly Stagione[]>(STAGIONI);

  return (
    <Pannello titolo={T.ingredienti.aggiungi} onChiudi={onChiudi}>
      <label class="campo">
        <span class="campo__nome">{T.ingredienti.nome}</span>
        <input type="text" value={nome} maxLength={60} onInput={(e) => setNome((e.target as HTMLInputElement).value)} />
      </label>
      <label class="campo">
        <span class="campo__nome">{T.ingredienti.ruolo}</span>
        <select value={ruolo} onChange={(e) => setRuolo((e.target as HTMLSelectElement).value as Ruolo)}>
          {RUOLI.map((r) => (
            <option value={r} key={r}>
              {T.ruoli[r]}
            </option>
          ))}
        </select>
      </label>
      <p class="campo__nome">{T.ingredienti.stagioni}</p>
      <div class="bottoni" style="margin-bottom:var(--s5)">
        {STAGIONI.map((s) => (
          <button
            class="btn btn--scelta"
            style="width:auto"
            type="button"
            key={s}
            aria-pressed={stagioni.includes(s)}
            onClick={() =>
              setStagioni(stagioni.includes(s) ? stagioni.filter((x) => x !== s) : [...stagioni, s])
            }
          >
            {T.stagioni[s]}
          </button>
        ))}
      </div>
      <button
        class="btn btn--grande btn--pieno"
        type="button"
        disabled={pulisci(nome) === ''}
        onClick={() => onSalva(pulisci(nome), ruolo, stagioni.length > 0 ? stagioni : STAGIONI)}
      >
        {T.stati.salva}
      </button>
    </Pannello>
  );
}

function ModuloPiatto({
  onChiudi,
  onSalva,
}: {
  onChiudi: () => void;
  onSalva: (piatto: {
    id: string;
    nome: string;
    pasti: readonly Pasto[];
    famiglia: Famiglia;
    ingredienti: readonly string[];
    valori?: Valori;
    anticipo?: boolean;
    personale: true;
  }) => void;
}) {
  const [nome, setNome] = useState('');
  const [pasti, setPasti] = useState<readonly Pasto[]>(['cena']);
  const [famiglia, setFamiglia] = useState<Famiglia>('vegetale');
  const [scelti, setScelti] = useState<readonly string[]>([]);
  const [proteine, setProteine] = useState(0);
  const [carboidrati, setCarboidrati] = useState(0);
  const [grassi, setGrassi] = useState(0);
  const [anticipo, setAnticipo] = useState(false);
  const [cercaIng, setCercaIng] = useState('');
  const ordinati = [...ingredienti.value].sort((a, b) => a.nome.localeCompare(b.nome, 'it'));
  const perId = new Map(ordinati.map((i) => [i.id, i]));
  // Al massimo otto risultati: oltre non si legge più, si scorre.
  const trovati = ordinati
    .filter((i) => !scelti.includes(i.id) && normalizza(i.nome).includes(normalizza(cercaIng)))
    .slice(0, 8);

  return (
    <Pannello titolo={T.piatti.aggiungi} onChiudi={onChiudi}>
      <label class="campo">
        <span class="campo__nome">{T.piatti.nome}</span>
        <input type="text" value={nome} maxLength={80} onInput={(e) => setNome((e.target as HTMLInputElement).value)} />
      </label>

      <p class="campo__nome">{T.piatti.pasti}</p>
      <div class="bottoni" style="margin-bottom:var(--s4)">
        {PASTI.map((pasto) => (
          <button
            class="btn btn--scelta"
            style="width:auto"
            type="button"
            key={pasto}
            aria-pressed={pasti.includes(pasto)}
            onClick={() => setPasti(pasti.includes(pasto) ? pasti.filter((p) => p !== pasto) : [...pasti, pasto])}
          >
            {T.pasti[pasto]}
          </button>
        ))}
      </div>

      <label class="campo">
        <span class="campo__nome">{T.piatti.famiglia}</span>
        <select value={famiglia} onChange={(e) => setFamiglia((e.target as HTMLSelectElement).value as Famiglia)}>
          {FAMIGLIE.map((f) => (
            <option value={f} key={f}>
              {T.famiglie[f]}
            </option>
          ))}
        </select>
      </label>

      {/* Gli ingredienti si cercano: una lista di centotrenta voci da
          scorrere e cliccare non si usa su un telefono. */}
      <div class="campo">
        <span class="campo__nome">{T.piatti.ingredienti}</span>
        {scelti.length > 0 && (
          <ul class="pastiglie">
            {scelti.map((id) => (
              <li key={id}>
                <button
                  class="pastiglia"
                  type="button"
                  aria-label={interpola(T.piatti.togliIngrediente, {
                    nome: perId.get(id)?.nome ?? id,
                  })}
                  onClick={() => setScelti(scelti.filter((altro) => altro !== id))}
                >
                  {perId.get(id)?.nome ?? id}
                  <Icona nome="croce" dimensione={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          type="search"
          value={cercaIng}
          placeholder={T.piatti.cercaIngrediente}
          aria-label={T.piatti.cercaIngrediente}
          onInput={(e) => setCercaIng((e.target as HTMLInputElement).value)}
        />
        {pulisci(cercaIng) !== '' && (
          <ul class="voci voci--ricerca">
            {trovati.map((ingrediente) => (
              <li class="voce" key={ingrediente.id}>
                <div class="voce__testo">
                  <p class="voce__nome">{ingrediente.nome}</p>
                  <p class="voce__sotto">{T.ruoli[ingrediente.ruolo]}</p>
                </div>
                <button
                  class="btn btn--vuoto btn--tondo"
                  type="button"
                  aria-label={`${T.stati.aggiungi}: ${ingrediente.nome}`}
                  onClick={() => {
                    if (!scelti.includes(ingrediente.id)) setScelti([...scelti, ingrediente.id]);
                    setCercaIng('');
                  }}
                >
                  <Icona nome="piu" dimensione={16} />
                </button>
              </li>
            ))}
            {trovati.length === 0 && (
              <li>
                <p class="piccolo tenue">{T.piatti.nessunIngrediente}</p>
                <button
                  class="btn btn--vuoto"
                  type="button"
                  onClick={() => {
                    const nome = pulisci(cercaIng);
                    const id = nuovoId('ing');
                    void salvaIngrediente({
                      id,
                      nome: nome.charAt(0).toUpperCase() + nome.slice(1),
                      ruolo: 'condimento',
                      stagioni: [...STAGIONI],
                      personale: true,
                    });
                    setScelti([...scelti, id]);
                    setCercaIng('');
                  }}
                >
                  <Icona nome="piu" dimensione={16} />
                  {interpola(T.piatti.creaIngrediente, { nome: pulisci(cercaIng) })}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <p class="campo__nome">{T.piatti.valori}</p>
      <div class="riga">
        <label class="campo">
          <span class="campo__nome">{T.nutrizione.proteine}</span>
          <input
            type="number"
            min={0}
            max={200}
            value={proteine}
            onInput={(e) => setProteine(Number((e.target as HTMLInputElement).value))}
          />
        </label>
        <label class="campo">
          <span class="campo__nome">{T.nutrizione.carboidrati}</span>
          <input
            type="number"
            min={0}
            max={300}
            value={carboidrati}
            onInput={(e) => setCarboidrati(Number((e.target as HTMLInputElement).value))}
          />
        </label>
        <label class="campo">
          <span class="campo__nome">{T.nutrizione.grassi}</span>
          <input
            type="number"
            min={0}
            max={150}
            value={grassi}
            onInput={(e) => setGrassi(Number((e.target as HTMLInputElement).value))}
          />
        </label>
      </div>

      <label class="interruttore">
        <input type="checkbox" checked={anticipo} onChange={(e) => setAnticipo((e.target as HTMLInputElement).checked)} />
        <span>{T.piatti.anticipo}</span>
      </label>

      <button
        class="btn btn--grande btn--pieno"
        type="button"
        disabled={pulisci(nome) === ''}
        onClick={() => {
          const misurato = proteine + carboidrati + grassi > 0;
          onSalva({
            id: nuovoId('piatto'),
            nome: pulisci(nome),
            pasti: pasti.length > 0 ? pasti : ['cena'],
            famiglia,
            ingredienti: scelti,
            ...(misurato ? { valori: { proteine, carboidrati, grassi, fibra: fibraDi(scelti) } } : {}),
            ...(anticipo ? { anticipo: true } : {}),
            personale: true,
          });
        }}
      >
        {T.stati.salva}
      </button>
    </Pannello>
  );
}
