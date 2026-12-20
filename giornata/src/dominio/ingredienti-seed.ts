/**
 * Catalogo di partenza degli ingredienti, con la stagione in cui ha senso
 * mangiarli.
 *
 * È volutamente abbondante: è il mazzo completo da cui togliere. Dalla
 * pagina Dieta → Ingredienti si spegne un ingrediente in una stagione (o del
 * tutto) e i menù stagionali si rigenerano senza i piatti che lo usano.
 * Qui non si decide nulla di definitivo: le modifiche del proprietario
 * vivono nell'archivio e vincono sempre su questo file.
 */
import { STAGIONI } from './tipi.ts';
import type { Ingrediente, Ruolo, Stagione } from './tipi.ts';

const TUTTO: readonly Stagione[] = STAGIONI;
const P: readonly Stagione[] = ['primavera'];
const E: readonly Stagione[] = ['estate'];
const A: readonly Stagione[] = ['autunno'];
const I: readonly Stagione[] = ['inverno'];

function ing(id: string, nome: string, ruolo: Ruolo, stagioni: readonly Stagione[]): Ingrediente {
  return { id, nome, ruolo, stagioni };
}

/** Unione di più elenchi di stagioni, senza ripetizioni e in ordine. */
function s(...gruppi: readonly (readonly Stagione[])[]): readonly Stagione[] {
  const dentro = new Set(gruppi.flat());
  return STAGIONI.filter((stagione) => dentro.has(stagione));
}

export const INGREDIENTI_SEED: readonly Ingrediente[] = [
  /* --- Proteine ----------------------------------------------------------- */
  ing('tonno', 'Tonno in scatola', 'proteina', TUTTO),
  ing('salmone-affumicato', 'Salmone affumicato', 'proteina', TUTTO),
  ing('pesce-bianco', 'Pesce bianco (merluzzo, platessa)', 'proteina', TUTTO),
  ing('sgombro', 'Sgombro', 'proteina', TUTTO),
  ing('alici', 'Alici', 'proteina', s(P, E, A)),
  ing('gamberi', 'Gamberi', 'proteina', TUTTO),
  ing('polpo', 'Polpo', 'proteina', s(P, E, A)),
  ing('prosciutto-crudo', 'Prosciutto crudo', 'proteina', TUTTO),
  ing('bresaola', 'Bresaola', 'proteina', TUTTO),
  ing('pollo', 'Pollo', 'proteina', TUTTO),
  ing('tacchino', 'Tacchino', 'proteina', TUTTO),
  ing('uova', 'Uova', 'proteina', TUTTO),
  ing('svizzere-vegane', 'Svizzere vegane', 'proteina', TUTTO),
  ing('lenticchie', 'Lenticchie', 'proteina', TUTTO),
  ing('ceci', 'Ceci', 'proteina', TUTTO),
  ing('fagioli', 'Fagioli', 'proteina', TUTTO),
  ing('piselli', 'Piselli', 'proteina', s(P, E)),
  ing('tofu', 'Tofu', 'proteina', TUTTO),
  ing('tempeh', 'Tempeh', 'proteina', TUTTO),
  ing('seitan', 'Seitan', 'proteina', TUTTO),
  ing('hummus', 'Hummus', 'proteina', TUTTO),
  ing('ricotta', 'Ricotta', 'proteina', TUTTO),
  ing('mozzarella', 'Mozzarella', 'proteina', TUTTO),
  ing('feta', 'Feta', 'proteina', TUTTO),
  ing('parmigiano', 'Parmigiano', 'proteina', TUTTO),
  ing('yogurt-greco', 'Yogurt greco / skyr', 'proteina', TUTTO),
  ing('latte', 'Latte', 'proteina', TUTTO),
  ing('pecorino', 'Pecorino', 'proteina', TUTTO),
  ing('formaggio-spalmabile', 'Formaggio spalmabile', 'proteina', TUTTO),
  ing('lupini', 'Lupini', 'proteina', TUTTO),

  /* --- Carboidrati -------------------------------------------------------- */
  ing('pasta', 'Pasta', 'carboidrato', TUTTO),
  ing('riso', 'Riso', 'carboidrato', TUTTO),
  ing('farro', 'Farro', 'carboidrato', TUTTO),
  ing('orzo', 'Orzo', 'carboidrato', TUTTO),
  ing('cous-cous', 'Cous cous', 'carboidrato', TUTTO),
  ing('quinoa', 'Quinoa', 'carboidrato', TUTTO),
  ing('grano-saraceno', 'Grano saraceno', 'carboidrato', s(A, I)),
  ing('pane', 'Pane', 'carboidrato', TUTTO),
  ing('wasa', 'Wasa (fette croccanti)', 'carboidrato', TUTTO),
  ing('gallette', 'Gallette di riso', 'carboidrato', TUTTO),
  ing('tortilla', 'Tortilla / piadina', 'carboidrato', TUTTO),
  ing('patate', 'Patate', 'carboidrato', TUTTO),
  ing('patate-dolci', 'Patate dolci', 'carboidrato', s(A, I)),
  ing('polenta', 'Polenta', 'carboidrato', s(A, I)),
  ing('avena', 'Fiocchi d’avena', 'carboidrato', TUTTO),
  ing('fette-biscottate', 'Fette biscottate', 'carboidrato', TUTTO),
  ing('corn-flakes', 'Corn flakes', 'carboidrato', TUTTO),

  /* --- Verdure ------------------------------------------------------------ */
  ing('insalata', 'Insalata', 'verdura', TUTTO),
  ing('rucola', 'Rucola', 'verdura', s(P, E, A)),
  ing('carote', 'Carote', 'verdura', TUTTO),
  ing('cipolla', 'Cipolla', 'verdura', TUTTO),
  ing('aglio', 'Aglio', 'verdura', TUTTO),
  ing('sedano', 'Sedano', 'verdura', TUTTO),
  ing('asparagi', 'Asparagi', 'verdura', P),
  ing('fave', 'Fave', 'verdura', P),
  ing('carciofi', 'Carciofi', 'verdura', s(P, A, I)),
  ing('spinaci', 'Spinaci', 'verdura', s(P, A, I)),
  ing('ravanelli', 'Ravanelli', 'verdura', s(P, E)),
  ing('cipollotto', 'Cipollotto', 'verdura', s(P, E)),
  ing('barbabietola', 'Barbabietola', 'verdura', s(P, A, I)),
  ing('pomodori', 'Pomodori', 'verdura', s(P, E, A)),
  ing('pomodorini', 'Pomodorini', 'verdura', s(P, E, A)),
  ing('zucchine', 'Zucchine', 'verdura', s(P, E)),
  ing('melanzane', 'Melanzane', 'verdura', s(E, A)),
  ing('peperoni', 'Peperoni', 'verdura', s(E, A)),
  ing('cetrioli', 'Cetrioli', 'verdura', E),
  ing('fagiolini', 'Fagiolini', 'verdura', s(P, E)),
  ing('mais', 'Mais', 'verdura', s(E, A)),
  ing('zucca', 'Zucca', 'verdura', s(A, I)),
  ing('funghi', 'Funghi', 'verdura', s(A, I)),
  ing('broccoli', 'Broccoli', 'verdura', s(P, A, I)),
  ing('cavolfiore', 'Cavolfiore', 'verdura', s(P, A, I)),
  ing('cavolo-nero', 'Cavolo nero', 'verdura', s(A, I)),
  ing('verza', 'Verza', 'verdura', s(P, A, I)),
  ing('finocchi', 'Finocchi', 'verdura', s(P, A, I)),
  ing('radicchio', 'Radicchio', 'verdura', s(A, I)),
  ing('porri', 'Porri', 'verdura', s(P, A, I)),
  ing('bietole', 'Bietole', 'verdura', s(P, A, I)),
  ing('cime-di-rapa', 'Cime di rapa', 'verdura', s(A, I)),
  ing('catalogna', 'Catalogna', 'verdura', s(A, I)),

  /* --- Frutta ------------------------------------------------------------- */
  ing('banane', 'Banane', 'frutta', TUTTO),
  ing('limone', 'Limone', 'frutta', TUTTO),
  ing('mele', 'Mele', 'frutta', s(A, I)),
  ing('pere', 'Pere', 'frutta', s(A, I)),
  ing('fragole', 'Fragole', 'frutta', P),
  ing('ciliegie', 'Ciliegie', 'frutta', s(P, E)),
  ing('nespole', 'Nespole', 'frutta', P),
  ing('albicocche', 'Albicocche', 'frutta', E),
  ing('pesche', 'Pesche', 'frutta', E),
  ing('susine', 'Susine', 'frutta', E),
  ing('melone', 'Melone', 'frutta', E),
  ing('anguria', 'Anguria', 'frutta', E),
  ing('fichi', 'Fichi', 'frutta', s(E, A)),
  ing('frutti-di-bosco', 'Frutti di bosco', 'frutta', s(E, A)),
  ing('uva', 'Uva', 'frutta', A),
  ing('cachi', 'Cachi', 'frutta', A),
  ing('melagrana', 'Melagrana', 'frutta', A),
  ing('castagne', 'Castagne', 'frutta', A),
  ing('kiwi', 'Kiwi', 'frutta', s(A, I)),
  ing('arance', 'Arance', 'frutta', s(P, I)),
  ing('mandarini', 'Mandarini / clementine', 'frutta', I),
  ing('pompelmo', 'Pompelmo', 'frutta', I),

  /* --- Grassi buoni ------------------------------------------------------- */
  ing('olio-evo', 'Olio extravergine', 'grasso', TUTTO),
  ing('avocado', 'Avocado', 'grasso', TUTTO),
  ing('mandorle', 'Mandorle', 'grasso', TUTTO),
  ing('noci', 'Noci', 'grasso', TUTTO),
  ing('nocciole', 'Nocciole', 'grasso', TUTTO),
  ing('burro-arachidi', 'Burro di arachidi', 'grasso', TUTTO),
  ing('semi-zucca', 'Semi di zucca', 'grasso', TUTTO),
  ing('semi-girasole', 'Semi di girasole', 'grasso', TUTTO),
  ing('tahina', 'Tahina', 'grasso', TUTTO),
  ing('olive', 'Olive', 'grasso', TUTTO),
  ing('latte-cocco', 'Latte di cocco', 'grasso', TUTTO),
  ing('pinoli', 'Pinoli', 'grasso', TUTTO),
  ing('cioccolato-fondente', 'Cioccolato fondente', 'grasso', TUTTO),

  /* --- Condimenti e dispensa ---------------------------------------------- */
  ing('passata', 'Passata di pomodoro', 'condimento', TUTTO),
  ing('pelati', 'Pelati', 'condimento', TUTTO),
  ing('pesto', 'Pesto', 'condimento', s(P, E)),
  ing('basilico', 'Basilico', 'condimento', s(P, E)),
  ing('prezzemolo', 'Prezzemolo', 'condimento', TUTTO),
  ing('rosmarino', 'Rosmarino', 'condimento', TUTTO),
  ing('peperoncino', 'Peperoncino', 'condimento', TUTTO),
  ing('curry', 'Curry', 'condimento', TUTTO),
  ing('paprika', 'Paprika', 'condimento', TUTTO),
  ing('cannella', 'Cannella', 'condimento', s(A, I)),
  ing('senape', 'Senape', 'condimento', TUTTO),
  ing('salsa-soia', 'Salsa di soia', 'condimento', TUTTO),
  ing('aceto-balsamico', 'Aceto balsamico', 'condimento', TUTTO),
  ing('miele', 'Miele', 'condimento', TUTTO),
  ing('marmellata', 'Marmellata', 'condimento', TUTTO),
  ing('cacao', 'Cacao amaro', 'condimento', TUTTO),
  ing('caffe', 'Caffè', 'condimento', TUTTO),
  ing('latte-vegetale', 'Latte o bevanda vegetale', 'condimento', TUTTO),
  ing('yogurt', 'Yogurt bianco', 'condimento', TUTTO),
  ing('brodo', 'Brodo vegetale', 'condimento', s(A, I)),
];

export const INGREDIENTI_PER_ID: ReadonlyMap<string, Ingrediente> = new Map(
  INGREDIENTI_SEED.map((ingrediente) => [ingrediente.id, ingrediente]),
);
