/**
 * Colla fra i moduli puri e l'archivio: le pagine chiedono qui, non
 * direttamente allo storage, e non rifanno due volte lo stesso calcolo.
 *
 * Qui dentro non c'è logica di dominio (quella sta in `menu.ts`,
 * `allenamenti.ts`, `progetti.ts`) e non c'è nessuna stringa di interfaccia.
 */
import { archivio } from './archivio.ts';
import type { Stato } from './archivio.ts';
import { ALLENAMENTI_SEED } from './allenamenti-seed.ts';
import { INGREDIENTI_SEED } from './ingredienti-seed.ts';
import { PIATTI_SEED } from './piatti-seed.ts';
import { PIANO_PREDEFINITO } from './allenamenti.ts';
import type { Piano } from './allenamenti.ts';
import { generaMenu, semeNuovo } from './menu.ts';
import type { Spegnimenti } from './menu.ts';
import { dataISO, stagioneDi } from './calendario.ts';
import { PASTI } from './tipi.ts';
import type {
  Allenamento,
  Ingrediente,
  MenuStagionale,
  Pasto,
  Piatto,
  ScelteGiorno,
  Sessione,
  Stagione,
  TipoAllenamento,
} from './tipi.ts';

export const PASTI_PREDEFINITI: readonly Pasto[] = PASTI;

export interface Contesto {
  /** Data di oggi, ISO locale. */
  oggi: string;
  /** Stagione in corso: dal calendario, o forzata dalle impostazioni. */
  stagione: Stagione;
  stagioneForzata: boolean;
  pastiAttivi: readonly Pasto[];
  ingredienti: readonly Ingrediente[];
  piatti: readonly Piatto[];
  spenti: Spegnimenti;
  piattiEsclusi: readonly string[];
  piano: Piano;
  sessioni: readonly Sessione[];
}

async function leggi<C extends keyof Stato>(chiave: C, predefinito: Stato[C]): Promise<Stato[C]> {
  const esito = await archivio.leggiStato(chiave, predefinito);
  return esito.ok ? esito.dato : predefinito;
}

/** Catalogo completo: quello di serie più quello scritto dal proprietario. */
export async function catalogoIngredienti(): Promise<Ingrediente[]> {
  const esito = await archivio.leggiIngredientiPersonali();
  const personali = esito.ok ? esito.dato : [];
  const perId = new Map(INGREDIENTI_SEED.map((i) => [i.id, i]));
  for (const ingrediente of personali) perId.set(ingrediente.id, { ...ingrediente, personale: true });
  return [...perId.values()];
}

export async function catalogoPiatti(): Promise<Piatto[]> {
  const esito = await archivio.leggiPiattiPersonali();
  const personali = esito.ok ? esito.dato : [];
  const perId = new Map(PIATTI_SEED.map((p) => [p.id, p]));
  for (const piatto of personali) perId.set(piatto.id, { ...piatto, personale: true });
  return [...perId.values()];
}

export async function contesto(adesso: Date = new Date()): Promise<Contesto> {
  const oggi = dataISO(adesso);
  const scelta = await leggi('stagione', 'auto');
  const [ingredienti, piatti, spenti, piattiEsclusi, pastiAttivi, piano, sessioni] = await Promise.all([
    catalogoIngredienti(),
    catalogoPiatti(),
    leggi('ingredientiSpenti', {} as Spegnimenti),
    leggi('piattiEsclusi', [] as readonly string[]),
    leggi('pastiAttivi', PASTI_PREDEFINITI),
    leggi('piano', PIANO_PREDEFINITO),
    leggi('sessioni', [] as readonly Sessione[]),
  ]);

  return {
    oggi,
    stagione: scelta === 'auto' ? stagioneDi(oggi) : scelta,
    stagioneForzata: scelta !== 'auto',
    pastiAttivi: pastiAttivi.length > 0 ? pastiAttivi : PASTI_PREDEFINITI,
    ingredienti,
    piatti,
    spenti,
    piattiEsclusi,
    piano,
    sessioni,
  };
}

/* --- Menù ----------------------------------------------------------------- */

export async function menuSalvati(): Promise<Partial<Record<Stagione, MenuStagionale>>> {
  return leggi('menu', {});
}

/** Il menù di una stagione, generandolo e mettendolo da parte se manca. */
export async function menuDiStagione(ctx: Contesto, stagione: Stagione): Promise<MenuStagionale> {
  const salvati = await menuSalvati();
  const esistente = salvati[stagione];
  if (esistente !== undefined) return esistente;
  return rigeneraMenu(ctx, stagione);
}

export async function rigeneraMenu(
  ctx: Contesto,
  stagione: Stagione,
  seme = semeNuovo(stagione, ctx.oggi),
): Promise<MenuStagionale> {
  const menu = generaMenu(
    ctx.piatti,
    ctx.ingredienti,
    stagione,
    seme,
    { pasti: ctx.pastiAttivi, piattiEsclusi: ctx.piattiEsclusi, adesso: ctx.oggi },
    ctx.spenti,
  );
  const salvati = await menuSalvati();
  await archivio.scriviStato('menu', { ...salvati, [stagione]: menu });
  return menu;
}

/** Dopo aver toccato ingredienti o piatti i menù salvati non valgono più. */
export async function scartaMenu(stagione?: Stagione): Promise<void> {
  if (stagione === undefined) {
    await archivio.scriviStato('menu', {});
    return;
  }
  const salvati = { ...(await menuSalvati()) };
  delete salvati[stagione];
  await archivio.scriviStato('menu', salvati);
}

/* --- Scelte del giorno ---------------------------------------------------- */

const SCELTE_VUOTE: ScelteGiorno = { scelti: {}, fatti: [] };

export async function scelteDi(data: string): Promise<ScelteGiorno> {
  const tutte = await leggi('scelte', {} as Record<string, ScelteGiorno>);
  return tutte[data] ?? SCELTE_VUOTE;
}

async function salvaScelte(data: string, scelte: ScelteGiorno): Promise<void> {
  const tutte = await leggi('scelte', {} as Record<string, ScelteGiorno>);
  await archivio.scriviStato('scelte', { ...tutte, [data]: scelte });
}

export async function scegliPiatto(data: string, pasto: Pasto, piattoId: string): Promise<ScelteGiorno> {
  const attuali = await scelteDi(data);
  const scelte: ScelteGiorno = { ...attuali, scelti: { ...attuali.scelti, [pasto]: piattoId } };
  await salvaScelte(data, scelte);
  return scelte;
}

export async function commutaPastoFatto(data: string, pasto: Pasto): Promise<ScelteGiorno> {
  const attuali = await scelteDi(data);
  const fatti = attuali.fatti.includes(pasto)
    ? attuali.fatti.filter((p) => p !== pasto)
    : [...attuali.fatti, pasto];
  const scelte: ScelteGiorno = { ...attuali, fatti };
  await salvaScelte(data, scelte);
  return scelte;
}

/* --- Allenamenti ---------------------------------------------------------- */

/** Gli allenamenti con sopra le modifiche fatte dall'app. */
export async function catalogoAllenamenti(): Promise<Allenamento[]> {
  const modifiche = await leggi('allenamenti', {} as Record<string, Allenamento>);
  return ALLENAMENTI_SEED.map((allenamento) => modifiche[allenamento.id] ?? allenamento);
}

export async function allenamentoPerId(tipo: TipoAllenamento): Promise<Allenamento | undefined> {
  return (await catalogoAllenamenti()).find((allenamento) => allenamento.id === tipo);
}

export async function salvaAllenamento(allenamento: Allenamento): Promise<void> {
  const modifiche = await leggi('allenamenti', {} as Record<string, Allenamento>);
  await archivio.scriviStato('allenamenti', { ...modifiche, [allenamento.id]: allenamento });
}

/** Torna all'allenamento di serie, buttando via le modifiche. */
export async function ripristinaAllenamento(tipo: TipoAllenamento): Promise<void> {
  const modifiche = { ...(await leggi('allenamenti', {} as Record<string, Allenamento>)) };
  delete modifiche[tipo];
  await archivio.scriviStato('allenamenti', modifiche);
}

export async function salvaSessioni(sessioni: readonly Sessione[]): Promise<void> {
  await archivio.scriviStato('sessioni', sessioni);
}

/* --- Stagionalità degli ingredienti --------------------------------------- */

/**
 * Accende o spegne un ingrediente in una stagione.
 *
 * Due casi, e due meccanismi diversi apposta:
 *  - spegnere, o riaccendere, una stagione prevista dal catalogo: si scrive
 *    solo l'elenco degli spegnimenti, così il catalogo resta aggiornabile;
 *  - accendere una stagione che il catalogo non prevede ("le fragole le
 *    mangio anche d'inverno"): si salva una copia personale dell'ingrediente,
 *    che da quel momento vince sul catalogo.
 */
export async function commutaStagione(
  ingrediente: Ingrediente,
  stagione: Stagione,
  spenti: Spegnimenti,
): Promise<Spegnimenti> {
  const spentiQui = spenti[ingrediente.id] ?? [];
  const previsto = ingrediente.stagioni.includes(stagione);
  const attivo = previsto && !spentiQui.includes(stagione);

  if (attivo) {
    const aggiornati = { ...spenti, [ingrediente.id]: [...spentiQui, stagione] };
    await archivio.scriviStato('ingredientiSpenti', aggiornati);
    return aggiornati;
  }

  const senzaSpegnimento = spentiQui.filter((s) => s !== stagione);
  const aggiornati = { ...spenti };
  if (senzaSpegnimento.length === 0) delete aggiornati[ingrediente.id];
  else aggiornati[ingrediente.id] = senzaSpegnimento;
  await archivio.scriviStato('ingredientiSpenti', aggiornati);

  if (!previsto) {
    await archivio.salvaIngredientePersonale({
      ...ingrediente,
      stagioni: [...ingrediente.stagioni, stagione],
      personale: true,
    });
  }
  return aggiornati;
}

/** Toglie o rimette un piatto fra quelli che il proprietario vuole vedere. */
export async function commutaPiattoEscluso(
  piattoId: string,
  esclusi: readonly string[],
): Promise<readonly string[]> {
  const aggiornati = esclusi.includes(piattoId)
    ? esclusi.filter((id) => id !== piattoId)
    : [...esclusi, piattoId];
  await archivio.scriviStato('piattiEsclusi', aggiornati);
  return aggiornati;
}
