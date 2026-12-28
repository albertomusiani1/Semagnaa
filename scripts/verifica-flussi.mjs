/**
 * Verifica 16 della Definizione di Fatto: i flussi funzionali, in un browser
 * vero. Crea una ricetta, la ritrova in elenco, ne scala le porzioni, entra in
 * modalità Cucina, avvia e mette in pausa un timer, riprende la sessione,
 * la mette nella spesa, la cerca fra le ricette e controlla la lista.
 *
 * Serve Playwright (solo per le verifiche, non è una dipendenza dell'app):
 *   npm i -D playwright && npx playwright install chromium
 * Poi, con il server di preview attivo:
 *   npm run build && npm run preview &
 *   node scripts/verifica-flussi.mjs verifiche
 */
import pw from '/opt/node22/lib/node_modules/playwright/index.mjs';
import { mkdir } from 'node:fs/promises';
const { chromium } = pw;
const BASE = process.env.URL_APP ?? `http://localhost:4321${process.env.BASE_PATH ?? '/Semagnaa/'}`;
const OUT = process.argv[2] ?? '.';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH === undefined ? {} : { executablePath: process.env.CHROME_PATH }),
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const contesto = await browser.newContext({ viewport: { width: 390, height: 844 } });
const p = await contesto.newPage();
const errori = [];
p.on('pageerror', (e) => errori.push(`pageerror: ${e.message}`));
p.on('console', (m) => { if (m.type() === 'error') errori.push(`console: ${m.text()}`); });

const passi = [];
function ok(nome, esito, extra = '') { passi.push({ nome, esito: esito ? 'OK' : 'FALLITO', extra }); if(!esito) console.error('FALLITO:', nome, extra); }

// 1. home a quadranti + seed
await p.goto(BASE, { waitUntil: 'networkidle' });
await p.waitForSelector('.quadrante');
ok('home mostra quattro quadranti', (await p.locator('.quadrante').count()) === 4);
const conteggio = (await p.locator('[data-conteggio="ricette"]').textContent()) ?? '';
ok('home mostra le ricette seed', /9 ricette/.test(conteggio), conteggio);
const sezioni = (await p.locator('.quadrante__titolo').allTextContents()).join(' | ');
ok('i quadranti sono Ricette, Vini, Spesa, Idee', sezioni === 'Ricette | Vini | Spesa | Idee', sezioni);
await p.locator('.quadrante[data-sezione="vini"] a').click();
await p.waitForURL(/vini\//, { timeout: 10_000 });
ok('dal quadrante si entra nella sezione', /vini\//.test(p.url()), p.url());

// 2. ricette: si entra dalle categorie, non da un muro di schede
await p.goto(`${BASE}ricette/`, { waitUntil: 'networkidle' });
await p.waitForSelector('.riquadro');
ok('ricette si apre sulle categorie', (await p.locator('.scheda').count()) === 0);
const categorie = await p.locator('#livello-riquadri:not([hidden]) .riquadro__titolo').allTextContents();
ok('ci sono le categorie con ricette', categorie.includes('Primi') && categorie.includes('Secondi'), categorie.join(' | '));
ok('le categorie vuote non compaiono', !categorie.includes('Antipasti'), categorie.join(' | '));
ok('in fondo si apre tutto l elenco', categorie.at(-1) === 'Tutte le ricette', categorie.join(' | '));
ok('cerca e nuova ricetta restano sopra', (await p.locator('#cerca').isVisible()) && (await p.locator('#pannello-filtri').isVisible()));

// 3. secondo livello: il tipo di piatto, letto dai tag
await p.locator('.riquadro:has-text("Secondi")').click();
await p.waitForTimeout(200);
const tipi = await p.locator('#livello-riquadri:not([hidden]) .riquadro__titolo').allTextContents();
ok('dentro Secondi ci sono i tipi di piatto', tipi.includes('Di carne') && tipi.includes('Uova e formaggi'), tipi.join(' | '));
ok('la posizione è scritta nelle briciole', (await p.locator('#dove').textContent()) === 'Secondi');

await p.locator('.riquadro:has-text("Di carne")').click();
await p.waitForTimeout(200);
ok('dal tipo si arriva alle ricette', (await p.locator('#elenco .scheda').count()) === 1);
ok('le briciole dicono dove siamo', (await p.locator('#dove').textContent()) === 'Secondi · Di carne');
ok('l indirizzo è condivisibile', /categoria=secondi&tipo=carne/.test(p.url()), p.url());

// 4. si torna indietro un gradino alla volta
await p.click('#indietro');
await p.waitForTimeout(200);
ok('indietro torna ai tipi', (await p.locator('#livello-riquadri').isVisible()) && (await p.locator('#dove').textContent()) === 'Secondi');
await p.click('#indietro');
await p.waitForTimeout(200);
ok('ancora indietro torna alle categorie', (await p.locator('#briciole').isVisible()) === false);

// 5. una categoria con un tipo solo salta il livello di mezzo
await p.goto(`${BASE}ricette/?categoria=primi`, { waitUntil: 'networkidle' });
await p.waitForSelector('#elenco .scheda');
ok('un tipo solo: dritti alle ricette', (await p.locator('#elenco .scheda').count()) === 2);

// 6. ricerca e filtri scavalcano i livelli, a ogni livello
await p.goto(`${BASE}ricette/`, { waitUntil: 'networkidle' });
await p.fill('#cerca', 'focaccia');
await p.waitForTimeout(200);
ok('la ricerca porta subito ai risultati', (await p.locator('#elenco .scheda').count()) === 1);
await p.fill('#cerca', 'mascarpone');
await p.waitForTimeout(200);
ok('si cerca anche per ingrediente', (await p.locator('#elenco .scheda').count()) === 1);
await p.fill('#cerca', '');
await p.waitForTimeout(200);
ok('svuotata la ricerca si torna alle categorie', (await p.locator('#livello-riquadri').isVisible()));

await p.goto(`${BASE}ricette/?categoria=dolci`, { waitUntil: 'networkidle' });
await p.waitForSelector('#elenco .scheda');
ok('link con categoria dolci', (await p.locator('#elenco .scheda').count()) === 1);

// 7. crea ricetta: una voce alla volta, come in un ricettario
await p.goto(`${BASE}modifica/`, { waitUntil: 'networkidle' });
await p.fill('#titolo', 'Pane e pomodoro di prova');
await p.selectOption('#categoria', 'antipasti');
await p.fill('#porzioni', '2');
await p.fill('#preparazione', '10');
await p.fill('#cottura-ore', '1');
await p.fill('#cottura-minuti', '30');

// tag: uno suggerito e uno scritto a mano
const suggerito = p.locator('#tag-suggeriti button').first();
const nomeSuggerito = (await suggerito.textContent()) ?? '';
await suggerito.click();
await p.fill('#nuovo-tag', 'prova e2e');
await p.click('#aggiungi-tag');
const tagScelti = await p.locator('#tag-scelti .tag-scelto').allTextContents();
ok('editor: tag suggerito e tag nuovo aggiunti',
  tagScelti.length === 2 && tagScelti.some((t) => t.includes(nomeSuggerito)) && tagScelti.some((t) => t.includes('prova e2e')),
  tagScelti.join(' | '));

// ingrediente 1: nome nuovo, dati a mano
await p.fill('#ing-nome', 'Pane');
await p.fill('#ing-quantita', '200');
await p.selectOption('#ing-unita', 'g');
await p.selectOption('#ing-reparto', 'panetteria');
await p.click('#aggiungi-ingrediente');
ok('editor: primo ingrediente in elenco', (await p.locator('#ingredienti > li').count()) === 1);

// ingrediente 2: nome già usato in un'altra ricetta -> unità e reparto si compilano da soli
await p.fill('#ing-nome', 'Pomodori pelati');
await p.locator('#ing-nome').dispatchEvent('change');
const unitaAuto = await p.locator('#ing-unita').inputValue();
const repartoAuto = await p.locator('#ing-reparto').inputValue();
ok('editor: ingrediente noto compila unità e reparto', unitaAuto === 'g' && repartoAuto === 'dispensa', `${unitaAuto} / ${repartoAuto}`);
await p.fill('#ing-quantita', '300');
await p.click('#aggiungi-ingrediente');

// ingrediente 3: quanto basta, che deve finire in fondo all'elenco
await p.fill('#ing-nome', 'Sale');
await p.selectOption('#ing-unita', 'qb');
await p.selectOption('#ing-reparto', 'dispensa');
await p.click('#aggiungi-ingrediente');
ok('editor: tre ingredienti in elenco', (await p.locator('#ingredienti > li').count()) === 3);

// un ingrediente senza nome non si aggiunge
await p.click('#aggiungi-ingrediente');
ok('editor: rifiuta un ingrediente senza nome',
  (await p.locator('#ingredienti > li').count()) === 3 && (await p.locator('#messaggio').getAttribute('data-tipo')) === 'errore');

// passaggi, uno alla volta
await p.fill('#pas-testo', 'Taglia il pane e condiscilo.');
await p.fill('#pas-timer', '1');
await p.fill('#pas-timer-nome', 'Riposo');
await p.click('#aggiungi-passaggio');
await p.fill('#pas-testo', 'Porta in tavola.');
await p.click('#aggiungi-passaggio');
ok('editor: due passaggi in elenco', (await p.locator('#passaggi > li').count()) === 2);

// riordino: il secondo passaggio va su
await p.locator('#passaggi > li').nth(1).locator('button[aria-label="Sposta su"]').click();
const primoPassaggio = (await p.locator('#passaggi > li').first().textContent()) ?? '';
ok('editor: riordino dei passaggi', primoPassaggio.includes('Porta in tavola'), primoPassaggio.trim().slice(0, 40));
// rimesso al suo posto
await p.locator('#passaggi > li').first().locator('button[aria-label="Sposta giu"]').click();

await p.click('button[type="submit"]');
await p.waitForURL(/ricetta\/\?id=pane-e-pomodoro-di-prova/, { timeout: 5000 });
ok('salvataggio porta al dettaglio', p.url().includes('pane-e-pomodoro-di-prova'));

// 8. dettaglio: titolo, ingredienti ordinati, tempi in ore
await p.waitForSelector('#ricetta:not([hidden])');
ok('dettaglio mostra il titolo', (await p.locator('#titolo').textContent()) === 'Pane e pomodoro di prova');
ok('dettaglio mostra 3 ingredienti', (await p.locator('.elenco-ingredienti li').count()) === 3);
const nomiIngredienti = await p.locator('.elenco-ingredienti li > span:first-child').allTextContents();
ok('ingredienti ordinati come nei libri (q.b. in fondo)',
  nomiIngredienti[0].includes('Pane') && nomiIngredienti[2].includes('Sale'),
  nomiIngredienti.join(' | '));
const dati = await p.locator('#dati li').allTextContents();
ok('cottura mostrata in ore e minuti', dati.some((t) => /Cottura: 1 h 30 min/.test(t)), dati.join(' | '));
ok('niente descrizione nel dettaglio', (await p.locator('#descrizione').count()) === 0);

// 9. scala porzioni 2 -> 4
await p.click('#porzioni-piu');
await p.click('#porzioni-piu');
ok('porzioni scalate a 4', (await p.locator('#porzioni-valore').textContent()) === '4');
const quantitaScalate = await p.locator('.elenco-ingredienti__quantita').allTextContents();
ok('quantità raddoppiate', quantitaScalate.includes('400 g') && quantitaScalate.includes('600 g'), quantitaScalate.join(' | '));

// 10. la ricetta creata è nell'elenco, e i filtri funzionano
await p.goto(`${BASE}ricette/?categoria=tutte`, { waitUntil: 'networkidle' });
await p.waitForSelector('.scheda');
ok('la nuova ricetta è in elenco', (await p.locator('.scheda').count()) === 10);
ok('le schede non hanno immagine di anteprima', (await p.locator('.scheda__figura').count()) === 0);
ok('le schede non hanno descrizione', (await p.locator('.scheda__descrizione').count()) === 0);

const pannello = p.locator('#pannello-filtri');
ok('i filtri partono chiusi', (await pannello.getAttribute('open')) === null);
await pannello.locator('summary').click();
ok('i filtri si aprono', (await pannello.getAttribute('open')) !== null);

await p.locator('.filtri[data-gruppo="difficolta"] label:has-text("Impegnativa")').click();
await p.waitForTimeout(150);
const impegnative = await p.locator('.scheda').count();
ok('filtro per difficoltà', impegnative === 1, `${impegnative} ricette`);
ok('conteggio dei filtri attivi', /1 attivo/.test((await p.locator('#filtri-attivi').textContent()) ?? ''));
await p.click('#azzera-filtri');
await p.waitForTimeout(150);
ok('azzera i filtri riporta alle categorie', (await p.locator('#livello-riquadri').isVisible()));

await p.goto(`${BASE}ricette/?categoria=tutte`, { waitUntil: 'networkidle' });
await p.waitForSelector('.scheda');
await p.locator('#pannello-filtri summary').click();
await p.locator('.filtri[data-gruppo="attesa"] label:has-text("Da lasciar cuocere")').click();
await p.waitForTimeout(150);
const conAttese = await p.locator('.scheda__titolo').allTextContents();
ok('filtro per attese lunghe', conAttese.length > 0 && conAttese.some((t) => /Focaccia|Ragù|Brodo/.test(t)), conAttese.join(' | '));
await p.click('#azzera-filtri');

await p.locator('.filtri[data-gruppo="durata"] label:has-text("Fino a 30 min")').click();
await p.waitForTimeout(150);
const veloci = await p.locator('.scheda__titolo').allTextContents();
ok('filtro per durata', veloci.length > 0 && veloci.every((t) => !/Focaccia/.test(t)), veloci.join(' | '));
await p.click('#azzera-filtri');

await p.locator('.filtri[data-gruppo="passaggi"] label:has-text("Tanti, da 8")').click();
await p.waitForTimeout(150);
const tanti = await p.locator('.scheda__titolo').allTextContents();
ok('filtro per numero di passaggi', tanti.length > 0 && tanti.some((t) => /Focaccia|Ragù/.test(t)), tanti.join(' | '));
await p.click('#azzera-filtri');

// 11. modalità Cucina + timer
await p.goto(`${BASE}cucina/?id=pasta-al-pomodoro-e-basilico`, { waitUntil: 'networkidle' });
await p.waitForSelector('#passaggio');
ok('cucina: contatore passaggi', /Passaggio 1 di 6/.test((await p.locator('#contatore').textContent()) ?? ''));
await p.click('#successivo');
ok('cucina: avanti', /Passaggio 2 di 6/.test((await p.locator('#contatore').textContent()) ?? ''));
ok('cucina: timer visibile al passaggio 2', await p.locator('#timer').isVisible());
const primoValore = await p.locator('#timer-valore').textContent();
await p.click('#timer-avvia');
await p.waitForTimeout(1600);
const secondoValore = await p.locator('#timer-valore').textContent();
ok('cucina: il timer scorre', primoValore !== secondoValore, `${primoValore} -> ${secondoValore}`);
ok('cucina: barra timer attivi', await p.locator('#barra-timer').isVisible());
await p.click('#timer-pausa');
const inPausa = await p.locator('#timer-valore').textContent();
await p.waitForTimeout(1200);
ok('cucina: la pausa ferma il conto', inPausa === (await p.locator('#timer-valore').textContent()));
await p.click('#successivo');
ok('cucina: il timer resta in barra cambiando passaggio', await p.locator('#barra-timer').isVisible());
// ripresa sessione
await p.goto(`${BASE}cucina/?id=pasta-al-pomodoro-e-basilico`, { waitUntil: 'networkidle' });
ok('cucina: propone di riprendere', await p.locator('#dialogo-riprendi').isVisible());
await p.click('#riprendi-si');
ok('cucina: riprende dal passaggio giusto', /Passaggio 3 di 6/.test((await p.locator('#contatore').textContent()) ?? ''));
await p.click('#esci');
await p.click('#esci-si');
await p.waitForURL(/ricetta\//);

// 12. spesa: si cercano le ricette, si scelgono, si va alla lista
await p.goto(`${BASE}spesa/`, { waitUntil: 'networkidle' });
await p.waitForSelector('.voce');
await p.fill('#cerca', 'focaccia');
await p.waitForTimeout(200);
ok('spesa: la ricerca filtra le ricette', (await p.locator('#elenco .voce').count()) === 1);
await p.locator('#elenco input[type="checkbox"]').first().check();
await p.waitForTimeout(200);
ok('spesa: la scelta resta in cima', await p.locator('#sezione-scelte').isVisible());
await p.fill('#cerca', 'tiramisu');
await p.waitForTimeout(200);
ok('spesa: cercando altro la scelta non si perde', (await p.locator('#scelte .voce').count()) === 1);
await p.locator('#elenco input[type="checkbox"]').first().check();
await p.waitForTimeout(200);
ok(
  'spesa: due ricette scelte',
  ((await p.locator('#quante-scelte').textContent()) ?? '') === '2' &&
    /2 ricette scelte/.test((await p.locator('#quante-scelte').getAttribute('aria-label')) ?? ''),
  (await p.locator('#quante-scelte').getAttribute('aria-label')) ?? '',
);

await p.click('#avanti');
await p.waitForURL(/spesa\/lista/, { timeout: 10_000 });
await p.waitForSelector('.elenco-spesa li');
const vociLista = await p.locator('.elenco-spesa li').count();
ok('lista: dal passo 1 si arriva diritti alla lista', vociLista > 0, `${vociLista} voci`);
const testiLista = await p.locator('.elenco-spesa .voce__nome').allTextContents();
ok('lista: farina aggregata in kg', testiLista.some((t) => /Farina 0 — 1 kg/.test(t)), testiLista.join(' | '));
ok('lista: raggruppata per reparto', (await p.locator('.gruppo-reparto h2').count()) > 1);
ok('lista: due soli passi', (await p.locator('.passi li').count()) === 2);
await p.locator('.elenco-spesa input[type="checkbox"]').first().check();
await p.waitForTimeout(150);
ok('lista: contatore spunte', /1 di /.test((await p.locator('#conteggio').textContent()) ?? ''), (await p.locator('#conteggio').textContent()) ?? '');
await p.reload({ waitUntil: 'networkidle' });
await p.waitForSelector('.elenco-spesa li');
ok('lista: le spunte sopravvivono al ricaricamento', /1 di /.test((await p.locator('#conteggio').textContent()) ?? ''));

console.log('\n--- FLUSSI FUNZIONALI ---');
for (const passo of passi) console.log(`${passo.esito.padEnd(8)} ${passo.nome}${passo.extra ? ` (${passo.extra})` : ''}`);
const falliti = passi.filter((x) => x.esito !== 'OK').length;
console.log(`\n${passi.length - falliti}/${passi.length} passi riusciti`);
if (errori.length > 0) { console.log('\nErrori in pagina:'); for (const e of new Set(errori)) console.log(' -', e); }

await browser.close();
process.exit(falliti > 0 || errori.length > 0 ? 1 : 0);
