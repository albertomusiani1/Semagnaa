/**
 * Verifica dei flussi veri, in un browser vero: la giornata di oggi, il
 * cambio di alternativa a un pasto, la spunta del basket, lo spegnimento di
 * un ingrediente in una stagione (e la sparizione dei piatti che lo usano),
 * le cose da fare con il pensiero che arriva in home, la sessione guidata.
 *
 * Playwright serve solo alle verifiche, non è una dipendenza dell'app:
 *   npm i -D playwright && npx playwright install chromium
 * oppure, con una copia globale, PLAYWRIGHT_PATH=/percorso/a/node_modules.
 *
 * Uso, con il server di preview attivo:
 *   npm run build && npm run preview &
 *   node scripts/verifica-flussi.mjs verifiche
 */
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';

const require = createRequire(import.meta.url);
const CANDIDATI = [
  process.env.PLAYWRIGHT_PATH,
  '/usr/local/lib/node_modules_global/',
  '/opt/node22/lib/node_modules/',
].filter((percorso) => percorso !== undefined);

function caricaPlaywright() {
  try {
    return require('playwright');
  } catch {
    for (const base of CANDIDATI) {
      try {
        return createRequire(base.endsWith('/') ? base : `${base}/`)('playwright');
      } catch {
        /* si prova il prossimo */
      }
    }
  }
  console.error('Playwright non trovato: vedi le istruzioni in cima a questo file.');
  process.exit(2);
}

const { chromium } = caricaPlaywright();
const BASE = process.env.URL_APP ?? `http://localhost:4321${process.env.BASE_PATH ?? '/Semagnaa/giornata/'}`;
const OUT = process.argv[2] ?? '.';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const contesto = await browser.newContext({ viewport: { width: 390, height: 844 } });
const p = await contesto.newPage();
const errori = [];
p.on('pageerror', (e) => errori.push(`pageerror: ${e.message}`));
p.on('console', (m) => {
  if (m.type() === 'error') errori.push(`console: ${m.text()}`);
});

const passi = [];
function ok(nome, esito, extra = '') {
  passi.push({ nome, esito: esito ? 'OK' : 'FALLITO', extra });
  if (!esito) console.error('FALLITO:', nome, extra);
}
const vai = async (url) => {
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(350);
};

// 1. La home si riempie da sola: menù generato al primo avvio.
await vai(BASE);
const pasti = await p.locator('.pasto__piatto').allTextContents();
ok('la home propone i pasti di oggi', pasti.length >= 3, pasti.join(' | '));
ok('la home dice la stagione', /Siamo in/.test((await p.locator('#stagione-oggi').textContent()) ?? ''));
await p.screenshot({ path: `${OUT}/home.png`, fullPage: true });

// 2. Alternativa a un pasto.
const primo = await p.locator('.pasto__piatto').first().textContent();
await p.locator('.alternative > summary').first().click();
await p.locator('.alternative__elenco button').first().click();
await p.waitForTimeout(300);
const dopo = await p.locator('.pasto__piatto').first().textContent();
ok('si cambia il piatto con un’alternativa', primo !== dopo, `${primo} -> ${dopo}`);

// 3. Spunte: pasto fatto e basket.
await p.locator('.pasto__spunta input').first().check();
await p.waitForTimeout(250);
ok('il pasto si segna come fatto', /1 pasti/.test((await p.locator('#conta-pasti').textContent()) ?? ''));
await p.getByText('Ho fatto basket').click();
await p.waitForTimeout(250);
ok('il basket si spunta in qualunque giorno', /Questa settimana: 1/.test((await p.locator('#conta-settimana').textContent()) ?? ''));

// 4. Stagionalità: spenta la pasta d'inverno, i piatti con la pasta spariscono.
await vai(`${BASE}dieta/ingredienti/`);
await p.locator('#cerca').fill('Pasta');
await p.waitForTimeout(250);
const inverno = p.locator('.ingrediente').first().locator('.stagioni-toggle button').nth(3);
ok('la pasta parte accesa d’inverno', (await inverno.getAttribute('aria-pressed')) === 'true');
await inverno.click();
await p.waitForTimeout(300);
ok('si spegne un ingrediente in una stagione', (await inverno.getAttribute('aria-pressed')) === 'false');
await p.screenshot({ path: `${OUT}/ingredienti.png`, fullPage: true });

await vai(`${BASE}dieta/menu/`);
await p.selectOption('#stagione', 'inverno');
await p.waitForTimeout(500);
const menuInverno = (await p.locator('#menu').textContent()) ?? '';
ok('il menù d’inverno si rigenera senza la pasta', !/pasta/i.test(menuInverno));
ok('il menù copre sette giorni', (await p.locator('.giorno-menu').count()) === 7);
await p.screenshot({ path: `${OUT}/menu.png`, fullPage: true });

// 5. Cose da fare, spunta e pensiero del giorno.
await vai(`${BASE}da-fare/`);
await p.click('#apri-nuovo');
await p.fill('#nuovo-titolo', 'Dove andare a marzo');
await p.fill('#nuovo-periodo', 'marzo');
await p.click('button[value="salva"]');
await p.waitForTimeout(300);
const progetto = p.locator('.progetto').first();
for (const testo of ['Guardare i voli', 'Chiedere le ferie']) {
  await progetto.locator('input[type="text"]').fill(testo);
  await progetto.getByText('Aggiungi una riga').click();
  await p.waitForTimeout(250);
}
ok('le righe si aggiungono dentro la cosa da fare', (await p.locator('.voce-fare').count()) === 2);
await p.locator('.voce-fare input[type="checkbox"]').first().check();
await p.waitForTimeout(300);
ok('la spunta resta', /1 da fare/.test((await p.locator('.progetto__meta').first().textContent()) ?? ''));
await p.screenshot({ path: `${OUT}/da-fare.png`, fullPage: true });

await vai(BASE);
ok('il pensiero del giorno arriva in home', (await p.locator('.pensiero__titolo').count()) === 1);

// 6. Allenamenti: piano, schede, video, sessione guidata.
await vai(`${BASE}allenamenti/`);
const piano = await p.locator('.giorno-piano__impegno').allTextContents();
ok('il lunedì è basket', piano[0] === 'Basket', piano.join(' | '));
ok('ci sono quattro schede', (await p.locator('.scheda-allenamento').count()) === 4);
await p.screenshot({ path: `${OUT}/allenamenti.png`, fullPage: true });

await vai(`${BASE}allenamento/?tipo=animal`);
const video = await p.locator('.esercizio a').first().getAttribute('href');
ok('gli esercizi portano il video', (video ?? '').startsWith('https://www.youtube.com/shorts/'), video ?? '');

await vai(`${BASE}allenamento/sessione/?tipo=hiit`);
await p.getByRole('button', { name: 'Parti' }).click();
await p.waitForTimeout(1200);
ok('la sessione parte e conta i passi', /1 di \d+/.test((await p.locator('#passo').textContent()) ?? ''));
const crono = (await p.locator('.cronometro').textContent()) ?? '';
ok('il cronometro scende da solo', /^0:(5\d|4\d)$/.test(crono), crono);
await p.screenshot({ path: `${OUT}/sessione.png` });
await p.locator('#successivo').click();
await p.waitForTimeout(300);
ok('si va al passo successivo', /2 di \d+/.test((await p.locator('#passo').textContent()) ?? ''));

ok('nessun errore in console', errori.length === 0, errori.join(' / '));

const larghezza = Math.max(...passi.map((r) => r.nome.length));
console.log(`${'FLUSSO'.padEnd(larghezza)}  ESITO`);
for (const passo of passi) {
  console.log(`${passo.nome.padEnd(larghezza)}  ${passo.esito}${passo.extra === '' ? '' : `  (${passo.extra})`}`);
}
const falliti = passi.filter((passo) => passo.esito === 'FALLITO').length;
console.log(`\n${passi.length - falliti}/${passi.length} flussi a posto.`);

await browser.close();
if (falliti > 0) process.exit(1);
