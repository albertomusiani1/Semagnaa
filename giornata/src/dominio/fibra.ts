/**
 * Fibra: quanta ne porta ogni ingrediente, nella porzione con cui entra in
 * un piatto. La fibra di un piatto è la somma dei suoi ingredienti.
 *
 * Sono stime ragionate (le tabelle CREA non sono raggiungibili da qui, vedi
 * `docs/alimentazione.md`), arrotondate al grammo: servono a dire se una
 * giornata sta vicino ai 25 g di riferimento, non a contarli al decimo.
 */

/** Grammi di fibra per porzione tipica, ingrediente per ingrediente. */
export const FIBRA_INGREDIENTE: Readonly<Record<string, number>> = {
  /* Cereali e tuberi */
  pasta: 3,
  riso: 1,
  farro: 5,
  orzo: 5,
  'cous-cous': 2,
  quinoa: 5,
  'grano-saraceno': 3,
  pane: 3,
  wasa: 4,
  gallette: 1,
  tortilla: 2,
  patate: 4,
  'patate-dolci': 5,
  polenta: 2,
  avena: 6,
  'fette-biscottate': 1,
  'corn-flakes': 1,

  /* Legumi e derivati */
  lenticchie: 7,
  ceci: 7,
  fagioli: 7,
  piselli: 6,
  hummus: 4,
  lupini: 7,
  tofu: 2,
  tempeh: 3,
  seitan: 1,
  'svizzere-vegane': 3,

  /* Verdure */
  insalata: 2,
  rucola: 1,
  carote: 3,
  cipolla: 1,
  sedano: 1,
  asparagi: 3,
  fave: 5,
  carciofi: 5,
  spinaci: 3,
  ravanelli: 1,
  cipollotto: 1,
  barbabietola: 3,
  pomodori: 2,
  pomodorini: 2,
  zucchine: 2,
  melanzane: 3,
  peperoni: 2,
  cetrioli: 1,
  fagiolini: 3,
  mais: 3,
  zucca: 3,
  funghi: 2,
  broccoli: 4,
  cavolfiore: 3,
  'cavolo-nero': 4,
  verza: 3,
  finocchi: 3,
  radicchio: 2,
  porri: 2,
  bietole: 2,
  'cime-di-rapa': 3,
  catalogna: 3,

  /* Frutta */
  banane: 3,
  mele: 3,
  pere: 4,
  fragole: 2,
  ciliegie: 2,
  nespole: 2,
  albicocche: 2,
  pesche: 2,
  susine: 2,
  melone: 1,
  anguria: 1,
  fichi: 3,
  'frutti-di-bosco': 4,
  uva: 1,
  cachi: 4,
  melagrana: 4,
  castagne: 5,
  kiwi: 3,
  arance: 3,
  mandarini: 2,
  pompelmo: 2,

  /* Grassi buoni */
  mandorle: 3,
  noci: 2,
  nocciole: 3,
  pinoli: 1,
  'burro-arachidi': 2,
  'semi-zucca': 2,
  'semi-girasole': 2,
  tahina: 2,
  olive: 1,
  avocado: 5,
  'cioccolato-fondente': 3,

  /* Dispensa */
  passata: 2,
  pelati: 2,
  pesto: 1,
  cacao: 2,
};

/** La fibra di un piatto: la somma di quella dei suoi ingredienti. */
export function fibraDi(ingredienti: readonly string[]): number {
  return ingredienti.reduce((somma, id) => somma + (FIBRA_INGREDIENTE[id] ?? 0), 0);
}
