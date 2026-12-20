/**
 * Catalogo di partenza dei piatti: cosa mangiare, non quanto.
 *
 * Un piatto è disponibile in una stagione solo se **tutti** i suoi
 * ingredienti sono attivi in quella stagione (vedi `menu.ts`): è così che
 * spegnere "zucchine" d'inverno fa sparire da solo il pesto di zucchine.
 * I piatti con ingredienti validi tutto l'anno restano sempre disponibili.
 *
 * `famiglia` serve all'equilibrio: il generatore evita di mettere pesce
 * tre volte di fila e alterna legumi, carne, uova e latticini.
 */
import type { Famiglia, Pasto, Piatto } from './tipi.ts';
import { ANTICIPO, VALORI } from './piatti-valori.ts';
import { fibraDi } from './fibra.ts';

const COLAZIONE: readonly Pasto[] = ['colazione'];
const SPUNTINO: readonly Pasto[] = ['spuntino'];
const MERENDA: readonly Pasto[] = ['merenda'];
const SPUNTINI: readonly Pasto[] = ['spuntino', 'merenda'];
const PRANZO: readonly Pasto[] = ['pranzo'];
const CENA: readonly Pasto[] = ['cena'];
const PRANZO_CENA: readonly Pasto[] = ['pranzo', 'cena'];

/**
 * Un piatto del catalogo. I valori della porzione e il «si prepara in
 * anticipo» non si scrivono qui riga per riga: si prendono da
 * `piatti-valori.ts`, così i numeri stanno in un posto solo e questa lista
 * resta leggibile.
 */
function p(
  id: string,
  nome: string,
  pasti: readonly Pasto[],
  famiglia: Famiglia,
  ingredienti: readonly string[],
  nota?: string,
): Piatto {
  const piatto: Piatto = { id, nome, pasti, famiglia, ingredienti };
  if (nota !== undefined) piatto.nota = nota;
  const valori = VALORI[id];
  if (valori !== undefined) {
    piatto.valori = {
      proteine: valori[0],
      carboidrati: valori[1],
      grassi: valori[2],
      // La fibra non si scrive a mano: esce dagli ingredienti del piatto.
      fibra: fibraDi(ingredienti),
    };
  }
  if (ANTICIPO.has(id)) piatto.anticipo = true;
  return piatto;
}

export const PIATTI_SEED: readonly Piatto[] = [
  /* --- Colazione ---------------------------------------------------------- */
  p('porridge', 'Porridge d’avena con frutta', COLAZIONE, 'dolce', ['avena', 'latte-vegetale'], 'Frutta di stagione a pezzi sopra.'),
  p('yogurt-granola', 'Yogurt greco, frutta e mandorle', COLAZIONE, 'latticino', ['yogurt-greco', 'mandorle']),
  p('pane-burro-arachidi', 'Pane, burro di arachidi e banana', COLAZIONE, 'dolce', ['pane', 'burro-arachidi', 'banane']),
  p('fette-marmellata', 'Fette biscottate e marmellata', COLAZIONE, 'dolce', ['fette-biscottate', 'marmellata']),
  p('uova-strapazzate', 'Uova strapazzate e pane', COLAZIONE, 'uova', ['uova', 'pane']),
  p('wasa-ricotta-miele', 'Wasa con ricotta e miele', COLAZIONE, 'latticino', ['wasa', 'ricotta', 'miele']),
  p('porridge-cacao', 'Porridge al cacao e nocciole', COLAZIONE, 'dolce', ['avena', 'cacao', 'nocciole', 'latte-vegetale']),
  p('yogurt-frutti-bosco', 'Yogurt con frutti di bosco e semi', COLAZIONE, 'latticino', ['yogurt-greco', 'frutti-di-bosco', 'semi-girasole']),
  p('pane-avocado-uovo', 'Pane, avocado e uovo', COLAZIONE, 'uova', ['pane', 'avocado', 'uova']),
  p('porridge-mela-cannella', 'Porridge mela e cannella', COLAZIONE, 'dolce', ['avena', 'mele', 'cannella', 'latte-vegetale']),
  p('smoothie-banana', 'Frullato banana, avena e burro di arachidi', COLAZIONE, 'dolce', ['banane', 'avena', 'burro-arachidi', 'latte-vegetale']),

  /* --- Spuntino del mattino ---------------------------------------------- */
  p('frutta-secca', 'Frutta e mandorle', SPUNTINI, 'dolce', ['mandorle', 'banane']),
  p('yogurt-semplice', 'Yogurt bianco e noci', SPUNTINI, 'latticino', ['yogurt', 'noci']),
  p('gallette-hummus', 'Gallette con hummus', SPUNTINI, 'vegetale', ['gallette', 'hummus']),
  p('wasa-bresaola', 'Wasa e bresaola', SPUNTINI, 'carne', ['wasa', 'bresaola']),
  p('mela-noci', 'Mela e noci', SPUNTINI, 'dolce', ['mele', 'noci']),
  p('agrumi-mandorle', 'Arancia e mandorle', SPUNTINI, 'dolce', ['arance', 'mandorle']),
  p('frutta-estiva', 'Melone o pesca', SPUNTINI, 'dolce', ['melone']),
  p('fragole-yogurt', 'Fragole e yogurt', SPUNTINI, 'latticino', ['fragole', 'yogurt']),
  p('uva-nocciole', 'Uva e nocciole', SPUNTINI, 'dolce', ['uva', 'nocciole']),
  p('kiwi-semi', 'Kiwi e semi di zucca', SPUNTINI, 'dolce', ['kiwi', 'semi-zucca']),
  p('castagne', 'Castagne', SPUNTINO, 'dolce', ['castagne']),
  p('anguria', 'Anguria', SPUNTINO, 'dolce', ['anguria']),

  /* --- Merenda del pomeriggio -------------------------------------------- */
  p('wasa-prosciutto', 'Wasa e prosciutto crudo', MERENDA, 'carne', ['wasa', 'prosciutto-crudo']),
  p('yogurt-cioccolato', 'Yogurt greco e cioccolato fondente', MERENDA, 'latticino', ['yogurt-greco', 'cioccolato-fondente']),
  p('pane-cioccolato', 'Pane e cioccolato fondente', MERENDA, 'dolce', ['pane', 'cioccolato-fondente']),
  p('gallette-burro-arachidi', 'Gallette e burro di arachidi', MERENDA, 'dolce', ['gallette', 'burro-arachidi']),
  p('frutta-sola', 'Frutta di stagione', MERENDA, 'dolce', ['limone'], 'Quello che c’è: la frutta della stagione.'),
  p('wasa-ricotta-noci', 'Wasa, ricotta e noci', MERENDA, 'latticino', ['wasa', 'ricotta', 'noci']),
  p('pere-cioccolato', 'Pera e cioccolato fondente', MERENDA, 'dolce', ['pere', 'cioccolato-fondente']),
  p('mandarini-mandorle', 'Mandarini e mandorle', MERENDA, 'dolce', ['mandarini', 'mandorle']),
  p('fichi-ricotta', 'Fichi e ricotta', MERENDA, 'latticino', ['fichi', 'ricotta']),
  p('frullato-frutti-bosco', 'Frullato ai frutti di bosco', MERENDA, 'dolce', ['frutti-di-bosco', 'yogurt']),

  /* --- Pranzo: primi e piatti unici --------------------------------------- */
  p('pasta-pomodoro', 'Pasta al pomodoro', PRANZO, 'vegetale', ['pasta', 'passata', 'olio-evo', 'parmigiano', 'insalata']),
  p('pasta-pesto', 'Pasta al pesto', PRANZO, 'vegetale', ['pasta', 'pesto', 'parmigiano', 'insalata']),
  p('pasta-tonno', 'Pasta tonno e pomodorini', PRANZO, 'pesce', ['pasta', 'tonno', 'pomodorini']),
  p('pasta-zucchine', 'Pasta con zucchine e parmigiano', PRANZO, 'vegetale', ['pasta', 'zucchine', 'parmigiano']),
  p('pasta-melanzane', 'Pasta con melanzane e ricotta', PRANZO, 'latticino', ['pasta', 'melanzane', 'passata', 'ricotta']),
  p('pasta-ceci', 'Pasta e ceci', PRANZO, 'vegetale', ['pasta', 'ceci', 'rosmarino', 'insalata']),
  p('pasta-broccoli', 'Pasta con broccoli, parmigiano e peperoncino', PRANZO, 'latticino', ['pasta', 'broccoli', 'peperoncino', 'parmigiano']),
  p('pasta-zucca', 'Pasta con zucca, ricotta e semi', PRANZO, 'latticino', ['pasta', 'zucca', 'semi-zucca', 'ricotta']),
  p('pasta-funghi', 'Pasta ai funghi e parmigiano', PRANZO, 'latticino', ['pasta', 'funghi', 'prezzemolo', 'parmigiano']),
  p('pasta-cime-rapa', 'Pasta con cime di rapa', PRANZO, 'latticino', ['pasta', 'cime-di-rapa', 'aglio', 'parmigiano']),
  p('pasta-ragu-lenticchie', 'Pasta al ragù di lenticchie', PRANZO, 'vegetale', ['pasta', 'lenticchie', 'passata', 'carote']),
  p('risotto-zucca', 'Risotto alla zucca', PRANZO, 'vegetale', ['riso', 'zucca', 'brodo', 'parmigiano']),
  p('risotto-asparagi', 'Risotto agli asparagi', PRANZO, 'vegetale', ['riso', 'asparagi', 'parmigiano']),
  p('riso-tonno-verdure', 'Riso freddo con tonno e verdure', PRANZO, 'pesce', ['riso', 'tonno', 'pomodorini', 'olive']),
  p('farro-pomodorini-feta', 'Farro con pomodorini e feta', PRANZO, 'latticino', ['farro', 'pomodorini', 'feta', 'olio-evo']),
  p('cous-cous-verdure', 'Cous cous con verdure e ceci', PRANZO, 'vegetale', ['cous-cous', 'ceci', 'zucchine', 'peperoni']),
  p('quinoa-avocado', 'Quinoa con ceci, avocado e semi', PRANZO, 'vegetale', ['quinoa', 'avocado', 'semi-zucca', 'ceci', 'insalata']),
  p('orzo-fagioli', 'Orzo e fagioli', PRANZO, 'vegetale', ['orzo', 'fagioli', 'sedano', 'carote']),
  p('zuppa-lenticchie', 'Zuppa di lenticchie', PRANZO_CENA, 'vegetale', ['lenticchie', 'carote', 'sedano', 'brodo'], 'Un cucchiaio di passata e il pane tostato dentro.'),
  p('vellutata-zucca', 'Vellutata di zucca e ceci con crostini', PRANZO_CENA, 'vegetale', ['zucca', 'patate', 'pane', 'brodo', 'ceci']),
  p('minestrone', 'Minestrone', PRANZO_CENA, 'vegetale', ['carote', 'sedano', 'patate', 'fagioli', 'brodo'], 'Un pezzo di crosta di parmigiano mentre cuoce.'),
  p('polenta-funghi', 'Polenta con funghi e parmigiano', PRANZO, 'latticino', ['polenta', 'funghi', 'parmigiano']),
  p('piadina-crudo', 'Piadina con crudo e rucola', PRANZO, 'carne', ['tortilla', 'prosciutto-crudo', 'rucola']),
  p('panino-bresaola', 'Panino bresaola, rucola e grana', PRANZO, 'carne', ['pane', 'bresaola', 'rucola', 'parmigiano']),
  p('insalatona-tonno', 'Insalatona con tonno e uova', PRANZO, 'pesce', ['insalata', 'tonno', 'uova', 'olive']),
  p('insalata-riso-pollo', 'Insalata di riso con pollo', PRANZO, 'carne', ['riso', 'pollo', 'pomodorini', 'olio-evo']),
  p('panzanella', 'Panzanella con tonno', PRANZO, 'pesce', ['pane', 'pomodori', 'cetrioli', 'cipolla', 'basilico', 'tonno']),
  p('pasta-fredda-mozzarella', 'Pasta fredda pomodorini e mozzarella', PRANZO, 'latticino', ['pasta', 'pomodorini', 'mozzarella', 'basilico']),
  p('patate-forno-uova', 'Patate al forno con rosmarino e uova', PRANZO, 'uova', ['patate', 'rosmarino', 'uova', 'insalata']),

  /* --- Cena: secondi e contorni ------------------------------------------- */
  p('svizzere-insalata', 'Svizzere vegane e insalata', CENA, 'vegetale', ['svizzere-vegane', 'insalata'], 'Padella rovente, poco olio, senape a parte.'),
  p('svizzere-verdure-forno', 'Svizzere vegane con verdure al forno', CENA, 'vegetale', ['svizzere-vegane', 'carote', 'patate']),
  p('pesce-bianco-forno', 'Pesce bianco al forno con patate', CENA, 'pesce', ['pesce-bianco', 'patate', 'rosmarino', 'insalata']),
  p('pesce-bianco-limone', 'Pesce bianco al limone e verdure', CENA, 'pesce', ['pesce-bianco', 'limone', 'zucchine', 'insalata'], 'Limone, prezzemolo e un filo d’olio a crudo.'),
  p('salmone-wasa', 'Salmone affumicato, wasa e avocado', CENA, 'pesce', ['salmone-affumicato', 'wasa', 'avocado', 'insalata']),
  p('salmone-insalata', 'Salmone affumicato con insalata e finocchi', CENA, 'pesce', ['salmone-affumicato', 'insalata', 'finocchi']),
  p('sgombro-patate', 'Sgombro con patate e prezzemolo', CENA, 'pesce', ['sgombro', 'patate', 'prezzemolo', 'insalata']),
  p('gamberi-verdure', 'Gamberi saltati con verdure', CENA, 'pesce', ['gamberi', 'zucchine', 'aglio', 'insalata']),
  p('polpo-patate', 'Polpo e patate', CENA, 'pesce', ['polpo', 'patate', 'olio-evo', 'insalata']),
  p('tonno-fagioli', 'Tonno e fagioli con cipolla', CENA, 'pesce', ['tonno', 'fagioli', 'cipolla']),
  p('crudo-mozzarella', 'Prosciutto crudo e mozzarella', CENA, 'carne', ['prosciutto-crudo', 'mozzarella', 'pane', 'insalata']),
  p('crudo-melone', 'Prosciutto crudo e melone', CENA, 'carne', ['prosciutto-crudo', 'melone', 'rucola', 'pane']),
  p('pollo-limone', 'Pollo al limone con verdure', CENA, 'carne', ['pollo', 'limone', 'carote']),
  p('tacchino-verdure', 'Tacchino in padella con verdure', CENA, 'carne', ['tacchino', 'peperoni', 'cipolla']),
  p('frittata-verdure', 'Frittata di verdure', CENA, 'uova', ['uova', 'zucchine', 'parmigiano', 'pane']),
  p('frittata-spinaci', 'Frittata di spinaci', CENA, 'uova', ['uova', 'spinaci']),
  p('uova-funghi', 'Uova in padella con funghi', CENA, 'uova', ['uova', 'funghi', 'pane']),
  p('lenticchie-verdure', 'Lenticchie in umido con verdure', CENA, 'vegetale', ['lenticchie', 'carote', 'cipolla', 'passata'], 'Soffritto, pomodoro e alloro: cuociono piano, non si sbrigano.'),
  p('ceci-spinaci', 'Ceci con spinaci e limone', CENA, 'vegetale', ['ceci', 'spinaci', 'limone'], 'Aglio, peperoncino e limone spremuto alla fine.'),
  p('tofu-verdure-soia', 'Tofu saltato con verdure e soia', CENA, 'vegetale', ['tofu', 'broccoli', 'salsa-soia'], 'Tofu asciugato bene e rosolato finché è dorato, poi la soia.'),
  p('tempeh-padella', 'Tempeh in padella con verdure', CENA, 'vegetale', ['tempeh', 'peperoni', 'salsa-soia'], 'Tempeh marinato in soia, miele e zenzero.'),
  p('hummus-verdure', 'Hummus con verdure crude e pane', CENA, 'vegetale', ['hummus', 'carote', 'pane']),
  p('caprese', 'Caprese con pane', CENA, 'latticino', ['mozzarella', 'pomodori', 'basilico', 'pane']),
  p('ricotta-verdure', 'Ricotta con verdure grigliate', CENA, 'latticino', ['ricotta', 'melanzane', 'zucchine']),
  p('feta-insalata', 'Insalata greca con feta', CENA, 'latticino', ['feta', 'cetrioli', 'pomodori', 'olive']),
  p('vellutata-broccoli', 'Vellutata di broccoli e ceci con crostini', CENA, 'vegetale', ['broccoli', 'patate', 'pane', 'brodo', 'ceci']),
  p('verza-patate', 'Verza stufata con patate e fagioli', CENA, 'vegetale', ['verza', 'patate', 'olio-evo', 'fagioli'], 'Verza stufata piano con un po’ di brodo: diventa dolce.'),
  p('radicchio-noci-grana', 'Radicchio, noci e grana', CENA, 'latticino', ['radicchio', 'noci', 'parmigiano']),
  p('finocchi-arance', 'Insalata di finocchi, arance e tonno', CENA, 'pesce', ['finocchi', 'arance', 'olio-evo', 'tonno']),
  p('carciofi-uova', 'Carciofi in padella e uova', CENA, 'uova', ['carciofi', 'uova']),
  p('asparagi-uova', 'Asparagi e uova', CENA, 'uova', ['asparagi', 'uova', 'parmigiano']),
  p('fagiolini-tonno', 'Fagiolini, tonno e patate', CENA, 'pesce', ['fagiolini', 'tonno', 'patate']),
  p('melanzane-forno', 'Melanzane al forno con feta', CENA, 'latticino', ['melanzane', 'feta', 'olio-evo']),
  p('cavolo-nero-ceci', 'Cavolo nero e ceci', CENA, 'vegetale', ['cavolo-nero', 'ceci', 'aglio'], 'Aglio e peperoncino, pane tostato sotto.'),
  p('seitan-padella', 'Seitan in padella con cipolle', CENA, 'vegetale', ['seitan', 'cipolla', 'salsa-soia', 'insalata']),

  /* --- Varianti da preparare in anticipo (meal prep) ----------------------- */
  p('overnight-oats', 'Overnight oats con frutta', COLAZIONE, 'dolce', ['avena', 'yogurt', 'frutti-di-bosco'], 'Si prepara la sera prima: avena a bagno in frigo.'),
  p('pancake-avena', 'Pancake di avena e banana', COLAZIONE, 'uova', ['avena', 'banane', 'uova'], 'Si cuociono prima e si scaldano in padella.'),
  p('budino-semi', 'Budino di semi, yogurt e frutta', SPUNTINI, 'latticino', ['yogurt', 'semi-girasole', 'frutti-di-bosco'], 'In frigo almeno due ore.'),
  p('barrette-avena', 'Barrette di avena e frutta secca', SPUNTINI, 'dolce', ['avena', 'mandorle', 'miele'], 'Una teglia dura tutta la settimana.'),
  p('pasta-forno-verdure', 'Pasta al forno con verdure', PRANZO, 'vegetale', ['pasta', 'passata', 'zucchine', 'parmigiano'], 'Una teglia, tre pranzi.'),
  p('chili-fagioli', 'Chili di fagioli e mais', PRANZO_CENA, 'vegetale', ['fagioli', 'mais', 'passata', 'peperoncino'], 'Il giorno dopo è più buono.'),
  p('curry-ceci', 'Curry di ceci e spinaci', PRANZO_CENA, 'vegetale', ['ceci', 'spinaci', 'passata', 'curry'], 'Con riso o pane.'),
  p('riso-pollo-curry', 'Riso con pollo al curry', PRANZO, 'carne', ['riso', 'pollo', 'curry', 'carote']),
  p('insalata-farro-verdure', 'Insalata di farro, ceci e verdure', PRANZO, 'vegetale', ['farro', 'pomodorini', 'olive', 'olio-evo', 'ceci'], 'Si porta via fredda.'),
  p('bowl-fagioli-avocado', 'Bowl di riso, fagioli e avocado', PRANZO, 'vegetale', ['riso', 'fagioli', 'avocado', 'mais']),
  p('zuppa-piselli', 'Zuppa di piselli e patate', PRANZO_CENA, 'vegetale', ['piselli', 'patate', 'cipolla', 'brodo']),
  p('muffin-frittata', 'Muffin di frittata con verdure', PRANZO_CENA, 'uova', ['uova', 'spinaci', 'parmigiano'], 'Sei in una teglia da muffin: durano tre giorni.'),
  p('tortilla-patate', 'Tortilla di patate e cipolle', PRANZO_CENA, 'uova', ['uova', 'patate', 'cipolla']),
  p('polpette-lenticchie', 'Polpette di lenticchie al forno', PRANZO_CENA, 'vegetale', ['lenticchie', 'pane', 'carote', 'prezzemolo']),
  p('pasta-salmone-zucchine', 'Pasta con salmone e zucchine', PRANZO, 'pesce', ['pasta', 'salmone-affumicato', 'zucchine']),
  p('polpette-tacchino', 'Polpette di tacchino al forno', CENA, 'carne', ['tacchino', 'pane', 'passata', 'insalata']),
  p('pesce-pomodorini-olive', 'Pesce bianco con pomodorini e olive', CENA, 'pesce', ['pesce-bianco', 'pomodorini', 'olive']),
  p('dahl-lenticchie', 'Dahl di lenticchie rosse', CENA, 'vegetale', ['lenticchie', 'curry', 'cipolla', 'riso']),
  p('pollo-forno-verdure', 'Pollo al forno con verdure', CENA, 'carne', ['pollo', 'patate', 'carote', 'rosmarino'], 'Cuocine il doppio: avanza per il pranzo.'),
  p('teglia-verdure-feta', 'Teglia di verdure e feta', CENA, 'latticino', ['peperoni', 'zucchine', 'feta', 'olio-evo']),
  p('zuppa-ceci-rosmarino', 'Zuppa di ceci, spinaci e rosmarino', CENA, 'vegetale', ['ceci', 'rosmarino', 'pane', 'brodo', 'spinaci']),
  p('insalata-pollo-avocado', 'Insalata di pollo e avocado', CENA, 'carne', ['insalata', 'pollo', 'avocado', 'pomodorini']),

  /* --- Dalla dieta tipo (schema del nutrizionista), rese più buone --------
     Lo schema di riferimento è vegetariano e tarato su un'altra persona:
     qui sono i piatti, non le grammature, e dove la versione «lessa» era
     triste c'è la preparazione che si mangia volentieri. */
  p('latte-avena', 'Latte e avena', COLAZIONE, 'dolce', ['latte', 'avena'], 'Avena nel latte caldo, cannella e un cucchiaio di miele.'),
  p('latte-cornflakes', 'Latte e corn flakes', COLAZIONE, 'dolce', ['latte', 'corn-flakes']),
  p('kiwi-yogurt', 'Kiwi e yogurt', SPUNTINI, 'latticino', ['kiwi', 'yogurt']),
  p('mela-yogurt', 'Mela e yogurt', SPUNTINI, 'latticino', ['mele', 'yogurt']),
  p('clementine-yogurt', 'Mandarini e yogurt', SPUNTINI, 'latticino', ['mandarini', 'yogurt']),
  p('pera-yogurt', 'Pera e yogurt', SPUNTINI, 'latticino', ['pere', 'yogurt']),
  p('risotto-funghi', 'Risotto ai funghi', PRANZO, 'latticino', ['riso', 'funghi', 'parmigiano', 'insalata'], 'Funghi rosolati a parte, mantecatura fuori dal fuoco.'),
  p('risotto-spinaci', 'Risotto agli spinaci', PRANZO, 'latticino', ['riso', 'spinaci', 'parmigiano', 'radicchio'], 'Spinaci frullati alla fine: diventa verde e cremoso.'),
  p('pasta-peperoni', 'Pasta ai peperoni', PRANZO, 'latticino', ['pasta', 'peperoni', 'parmigiano', 'insalata'], 'Peperoni arrostiti e frullati con un filo d’olio: crema.'),
  p('polenta-formaggio', 'Polenta con formaggio cremoso', PRANZO, 'latticino', ['polenta', 'formaggio-spalmabile', 'insalata'], 'Polenta morbida, formaggio dentro a fuoco spento.'),
  p('ceci-curry-cocco', 'Ceci al curry e latte di cocco', PRANZO_CENA, 'vegetale', ['ceci', 'latte-cocco', 'curry', 'spinaci'], 'Cipolla, curry, latte di cocco, venti minuti: un’altra cosa rispetto ai ceci lessi.'),
  p('lenticchie-curry-cocco', 'Lenticchie al curry e latte di cocco', PRANZO_CENA, 'vegetale', ['lenticchie', 'latte-cocco', 'curry', 'carote'], 'Zenzero se c’è, e una spremuta di limone alla fine.'),
  p('ceci-uovo-finocchi', 'Ceci stufati, uovo sodo e finocchi', CENA, 'vegetale', ['ceci', 'uova', 'finocchi', 'passata'], 'Ceci stufati con pomodoro e rosmarino, uovo sodo sopra.'),
  p('fagioli-pecorino-carciofi', 'Fagioli stufati, pecorino e carciofi', CENA, 'vegetale', ['fagioli', 'pecorino', 'carciofi'], 'Carciofi trifolati, pecorino a scaglie sopra.'),
  p('piselli-ricotta', 'Piselli brasati con cipolla e ricotta', CENA, 'vegetale', ['piselli', 'cipolla', 'ricotta', 'finocchi'], 'Cipolla brasata piano finché è dolce.'),
  p('lupini-uovo', 'Lupini, uovo sodo e insalata', CENA, 'vegetale', ['lupini', 'uova', 'insalata']),
  p('tempeh-pecorino-carciofi', 'Tempeh scottato, pecorino e carciofi', CENA, 'vegetale', ['tempeh', 'pecorino', 'carciofi'], 'Tempeh marinato in soia e scottato forte.'),
  p('lenticchie-frittata', 'Lenticchie stufate e frittata', CENA, 'vegetale', ['lenticchie', 'uova', 'carote'], 'Frittata sottile, lenticchie stufate con carota e alloro.'),
];

export const PIATTI_PER_ID: ReadonlyMap<string, Piatto> = new Map(PIATTI_SEED.map((piatto) => [piatto.id, piatto]));
