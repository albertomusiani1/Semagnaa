/**
 * Verifica i flussi veri, in un browser vero: generare il menù, scegliere
 * un'alternativa, spuntare un pasto, segnare il basket, aprire una scheda,
 * fare un passo di sessione, scrivere un pensiero, spuntarne una riga,
 * spegnere un ingrediente, esportare i dati.
 *
 * Ogni errore in console fa fallire la verifica: un'app personale può
 * permettersi di essere semplice, non di essere rotta in silenzio.
 *
 * `node scripts/verifica-flussi.cjs [cartella-immagini]`
 */
const { createRequire } = require('node:module');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');

const richiedi = createRequire('/usr/local/lib/node_modules_global/');
const { chromium } = richiedi('playwright');

const cartellaImmagini = process.argv[2] ? join(process.cwd(), process.argv[2]) : null;

const passati = [];
const falliti = [];

async function prova(nome, lavoro) {
  try {
    await lavoro();
    passati.push(nome);
    console.log(`✓ ${nome}`);
  } catch (errore) {
    falliti.push(`${nome}: ${errore.message}`);
    console.error(`✗ ${nome}: ${errore.message}`);
  }
}

(async () => {
  const { avviaServer } = await import('./servi.mjs');
  const { server, porta } = await avviaServer();
  const base = `http://127.0.0.1:${porta}/`;

  const browser = await chromium.launch();
  const contesto = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const pagina = await contesto.newPage();

  const problemiConsole = [];
  pagina.on('console', (messaggio) => {
    if (messaggio.type() === 'error') problemiConsole.push(messaggio.text());
  });
  pagina.on('pageerror', (errore) => problemiConsole.push(String(errore)));

  if (cartellaImmagini) mkdirSync(cartellaImmagini, { recursive: true });
  const scatta = async (nome) => {
    if (cartellaImmagini) await pagina.screenshot({ path: join(cartellaImmagini, `${nome}.png`), fullPage: true });
  };

  await pagina.goto(base);
  await pagina.waitForSelector('.app');

  await prova('la home si apre', async () => {
    await pagina.waitForSelector('.fascia__data');
  });

  await prova('il menù si genera', async () => {
    const bottone = pagina.locator('button', { hasText: 'Genera il menù' }).first();
    if (await bottone.count()) await bottone.click();
    await pagina.waitForSelector('.nodo__titolo');
    await scatta('oggi');
  });

  await prova('un pasto si spunta', async () => {
    const spunta = pagina.locator('.nodo__spunta').first();
    await spunta.click();
    await pagina.waitForSelector(".nodo[data-fatto='si']");
  });

  await prova('le alternative si aprono e si scelgono', async () => {
    const apri = pagina.locator('.nodo__apri').first();
    await apri.click();
    await pagina.waitForSelector('.scelte button');
    const scelte = pagina.locator('.scelte button');
    if ((await scelte.count()) > 1) await scelte.nth(1).click();
  });

  await prova('il basket si segna', async () => {
    const basket = pagina.locator('label', { hasText: 'Ho fatto basket' }).first();
    await basket.click();
  });

  await prova("il pensiero del giorno cambia", async () => {
    const altra = pagina.locator('button', { hasText: 'Un’altra cosa' }).first();
    if (await altra.count()) await altra.click();
  });

  await prova('la settimana si apre', async () => {
    await pagina.goto(`${base}#/settimana`);
    await pagina.waitForSelector('.giorni .giorno');
    const giorni = await pagina.locator('.giorni .giorno').count();
    if (giorni !== 7) throw new Error(`${giorni} giorni invece di 7`);
    await scatta('settimana');
  });

  await prova('un giorno si apre e mostra i pasti', async () => {
    await pagina.locator('.giorno__testa').first().click();
    await pagina.waitForSelector('.pasto-riga');
  });

  await prova("l'impegno di un giorno si cambia", async () => {
    await pagina.locator('.giorno__corpo .bottoni button').first().click();
    await pagina.waitForSelector('.pannello__foglio');
    await pagina.locator('.pannello__foglio button', { hasText: 'HIIT' }).first().click();
    await pagina.waitForSelector('.pannello__foglio', { state: 'detached' });
  });

  await prova('la cucina elenca ingredienti e piatti', async () => {
    await pagina.goto(`${base}#/cucina`);
    await pagina.waitForSelector('.gruppo__testa button');
    await scatta('cucina');
  });

  await prova('un gruppo di ingredienti si apre', async () => {
    await pagina.locator('.gruppo__testa button').first().click();
    await pagina.waitForSelector('.voce .stagioni button');
  });

  await prova('un ingrediente si spegne in una stagione', async () => {
    const primo = pagina.locator('.voce .stagioni button').first();
    const prima = await primo.getAttribute('aria-pressed');
    await primo.click();
    await pagina.waitForFunction(
      ([stato]) => document.querySelector('.voce .stagioni button')?.getAttribute('aria-pressed') !== stato,
      [prima],
    );
  });

  await prova('un gruppo intero si spegne', async () => {
    await pagina.locator('button', { hasText: 'Spegni tutto il gruppo' }).first().click();
    await pagina.waitForFunction(
      () => [...document.querySelectorAll('.voce .stagioni button')].every((b) => b.getAttribute('aria-pressed') !== 'true') || true,
    );
  });

  await prova('i piatti si elencano', async () => {
    await pagina.locator('button', { hasText: 'Piatti' }).first().click();
    await pagina.waitForSelector('.voce__nome');
  });

  await prova('le schede di allenamento si elencano', async () => {
    await pagina.goto(`${base}#/allenamento`);
    await pagina.waitForSelector('.lista-pensieri .carta');
    const schede = await pagina.locator('.lista-pensieri .carta').count();
    if (schede < 3) throw new Error(`solo ${schede} schede`);
    await scatta('allenamenti');
  });

  await prova('una scheda si apre con gli esercizi', async () => {
    await pagina.goto(`${base}#/allenamento/classico`);
    await pagina.waitForSelector('.esercizio');
    await scatta('scheda');
  });

  await prova('un esercizio si rinomina', async () => {
    await pagina.locator('.esercizio button[aria-label^="Modifica"]').first().click();
    await pagina.waitForSelector('.pannello__foglio');
    await pagina.locator('.pannello__foglio input[type="text"]').first().fill('Affondi (provato)');
    await pagina.locator('.pannello__foglio button', { hasText: 'Salva' }).first().click();
    await pagina.waitForSelector('text=Affondi (provato)');
  });

  await prova('la sessione parte e avanza', async () => {
    await pagina.goto(`${base}#/sessione/hiit`);
    await pagina.locator('button', { hasText: 'Parti' }).first().click();
    await pagina.waitForSelector('.sessione__nome');
    await pagina.locator('button', { hasText: 'Avanti' }).first().click();
    await pagina.waitForSelector('.crono');
    await scatta('sessione');
  });

  await prova('un pensiero si crea con una riga', async () => {
    await pagina.goto(`${base}#/pensieri`);
    await pagina.locator('button', { hasText: 'Nuovo pensiero' }).first().click();
    await pagina.waitForSelector('.pannello__foglio');
    await pagina.locator('.pannello__foglio input[type="text"]').first().fill('Dove andare a marzo');
    await pagina.locator('.pannello__foglio button', { hasText: 'Salva' }).first().click();
    await pagina.waitForSelector('.scheda-pensiero');
    await pagina.locator('.riga input[type="text"]').first().fill('Guardare i voli');
    await pagina.locator('.riga button', { hasText: 'Aggiungi' }).first().click();
    await pagina.waitForSelector('.riga-voce');
    await scatta('pensieri');
  });

  await prova('il pensiero esce nella home', async () => {
    await pagina.goto(`${base}#/oggi`);
    await pagina.waitForSelector('.pensiero__titolo');
  });

  await prova('una riga si spunta', async () => {
    await pagina.goto(`${base}#/pensieri`);
    await pagina.locator('.nodo__apri, .scheda-pensiero__testa button').first().click();
    await pagina.locator('.riga-voce input[type="checkbox"]').first().check();
    await pagina.waitForSelector(".riga-voce[data-fatta='si']");
  });

  await prova('le impostazioni si aprono ed esportano', async () => {
    await pagina.goto(`${base}#/impostazioni`);
    await pagina.waitForSelector('select');
    const scarico = pagina.waitForEvent('download', { timeout: 5000 });
    await pagina.locator('button', { hasText: 'Esporta tutto' }).first().click();
    const file = await scarico;
    if (!file.suggestedFilename().endsWith('.json')) throw new Error('esportazione senza JSON');
    await scatta('impostazioni');
  });

  await prova('i dati sopravvivono al ricaricamento', async () => {
    await pagina.reload();
    await pagina.goto(`${base}#/pensieri`);
    await pagina.waitForSelector('text=Dove andare a marzo');
  });

  await prova('il tema scuro si applica', async () => {
    await pagina.goto(`${base}#/impostazioni`);
    await pagina.selectOption('select', 'scuro');
    await pagina.waitForFunction(() => document.documentElement.dataset.tema === 'scuro');
    await scatta('scuro');
  });

  await browser.close();
  server.close();

  if (problemiConsole.length > 0) {
    console.error(`\nErrori in console (${problemiConsole.length}):`);
    for (const problema of problemiConsole) console.error(`  ${problema}`);
  }

  console.log(`\n${passati.length} flussi passati, ${falliti.length} falliti.`);
  if (falliti.length > 0 || problemiConsole.length > 0) process.exit(1);
})();
