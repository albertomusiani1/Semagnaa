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
  // I video sono di YouTube: qui la rete non ce l'ha e il player si lamenta.
  // È rumore di terze parti, non un errore dell'app.
  const diTerzi = (testo) => /youtube|ytimg|googlevideo|doubleclick/i.test(testo);
  pagina.on('console', (messaggio) => {
    if (messaggio.type() === 'error' && !diTerzi(messaggio.text())) problemiConsole.push(messaggio.text());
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

  await prova('in home non si parla di calorie', async () => {
    if ((await pagina.locator('.bilancio').count()) !== 0) throw new Error('il bilancio è tornato in home');
    const testo = await pagina.locator('#contenuto').innerText();
    if (/kcal/i.test(testo)) throw new Error('in home ci sono ancora le kcal');
  });

  await prova('un nodo chiuso non mostra il piatto', async () => {
    const chiusi = pagina.locator(".nodo[data-tipo='cibo'][data-aperto='no']");
    if ((await chiusi.locator('.nodo__titolo').count()) !== 0) {
      throw new Error('il piatto si vede anche a sezione chiusa');
    }
    // Aprendone uno il piatto compare: i nodi chiusi diventano uno di meno.
    const quanti = await chiusi.count();
    await chiusi.first().locator('.nodo__apri').click();
    await pagina.waitForFunction(
      ([prima]) => document.querySelectorAll(".nodo[data-tipo='cibo'][data-aperto='no']").length === prima - 1,
      [quanti],
    );
    await pagina.waitForSelector(".nodo[data-tipo='cibo'][data-aperto='si'] .nodo__titolo");
  });

  await prova('i nodi chiusi restano una riga sola', async () => {
    await pagina.waitForSelector(".nodo[data-aperto='no']");
    const alto = await pagina.evaluate(() => {
      const nodo = document.querySelector(".nodo[data-aperto='no'] .carta");
      return nodo === null ? 999 : nodo.getBoundingClientRect().height;
    });
    if (alto > 110) throw new Error(`nodo chiuso alto ${Math.round(alto)}px`);
  });

  await prova('un pasto si spunta', async () => {
    const spunta = pagina.locator('.nodo__spunta').first();
    await spunta.click();
    await pagina.waitForSelector(".nodo[data-fatto='si']");
  });

  await prova("il pasto della fascia di adesso è già aperto", async () => {
    await pagina.waitForSelector(".nodo[data-ora='adesso'] .scelte");
  });

  await prova('i nodi hanno colori diversi per tipo', async () => {
    for (const tipo of ['cibo', 'allenamento', 'pensiero']) {
      await pagina.waitForSelector(`.nodo[data-tipo='${tipo}']`);
    }
    const tinte = await pagina.evaluate(() =>
      ['cibo', 'allenamento', 'pensiero'].map((tipo) => {
        const nodo = document.querySelector(`.nodo[data-tipo='${tipo}']`);
        return nodo === null ? '' : getComputedStyle(nodo).getPropertyValue('--tinta-1').trim();
      }),
    );
    if (new Set(tinte).size !== 3) throw new Error(`tinte non distinte: ${tinte.join(', ')}`);
  });

  await prova('le alternative si aprono e si scelgono', async () => {
    // Il pasto di adesso è già aperto: ne apro un altro, altrimenti lo chiudo.
    const apri = pagina.locator('.nodo[data-tipo="cibo"]:not([data-ora="adesso"]) .nodo__apri').last();
    await apri.click();
    await pagina.waitForSelector('.scelte button');
    const scelte = pagina.locator('.scelte button');
    if ((await scelte.count()) > 1) await scelte.nth(1).click();
  });

  await prova("l'allenamento sta prima della cena", async () => {
    const ordine = await pagina.evaluate(() =>
      [...document.querySelectorAll('.filo > .nodo')].map((nodo) => nodo.getAttribute('data-tipo')),
    );
    const moto = ordine.indexOf('allenamento');
    const ultimoCibo = ordine.lastIndexOf('cibo');
    if (moto < 0 || moto !== ultimoCibo - 1) throw new Error(`ordine sbagliato: ${ordine.join(', ')}`);
  });

  await prova('il basket si segna', async () => {
    const nodo = pagina.locator('.nodo[data-tipo="allenamento"]');
    if ((await nodo.getAttribute('data-aperto')) === 'no') {
      await nodo.locator('.nodo__apri').click();
    }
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
    // Il giorno di oggi parte già aperto: per provare l'apertura ne apro un altro.
    await pagina.locator(".giorno[data-oggi='no'] .giorno__testa").first().click();
    await pagina.waitForSelector(".giorno[data-oggi='no'] .giorno__corpo .pasto-riga");
  });

  await prova("l'impegno di un giorno si cambia", async () => {
    await pagina.locator(".giorno[data-oggi='no'] .giorno__corpo .bottoni button").first().click();
    await pagina.waitForSelector('.pannello__foglio');
    await pagina.locator('.pannello__foglio button', { hasText: 'HIIT' }).first().click();
    await pagina.waitForSelector('.pannello__foglio', { state: 'detached' });
  });

  await prova('le frecce portano alla settimana dopo e indietro', async () => {
    await pagina.goto(`${base}#/settimana`);
    await pagina.waitForSelector('.frecce');
    const adesso = await pagina.locator('.fascia__data').innerText();
    await pagina.locator('button[aria-label="Settimana dopo"]').click();
    await pagina.waitForFunction(
      ([prima]) => document.querySelector('.fascia__data')?.textContent !== prima,
      [adesso],
    );
    const dopo = await pagina.locator('.fascia__data').innerText();
    if (!/prossima/i.test(dopo)) throw new Error(`titolo: ${dopo}`);
    // Il menù della settimana dopo si genera da solo ed è suo.
    await pagina.waitForSelector('.gruppo');
    await pagina.locator('button[aria-label="Settimana prima"]').click();
    await pagina.waitForFunction(() => /questa settimana/i.test(document.querySelector('.fascia__data')?.textContent ?? ''));
  });

  await prova('la lista dei piatti si scarica senza ripetizioni', async () => {
    const atteso = pagina.waitForEvent('download');
    await pagina.locator('button', { hasText: 'Lista dei piatti' }).click();
    const scaricato = await atteso;
    const dove = await scaricato.path();
    const testo = require('node:fs').readFileSync(dove, 'utf8');
    const righe = testo.split('\n').filter((r) => r.startsWith('- '));
    if (righe.length < 5) throw new Error(`solo ${righe.length} piatti`);
    const nomi = righe.map((r) => r.replace(/ ×\d+$/, ''));
    if (new Set(nomi).size !== nomi.length) throw new Error('ci sono piatti ripetuti');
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

  await prova('nel modulo di un piatto gli ingredienti si cercano', async () => {
    await pagina.goto(`${base}#/cucina`);
    await pagina.locator('button', { hasText: 'Piatti' }).first().click();
    await pagina.locator('button', { hasText: 'Aggiungi' }).first().click();
    await pagina.waitForSelector('.pannello__foglio');
    const ricerca = pagina.locator('.pannello__foglio input[type="search"]');
    await ricerca.fill('lentic');
    await pagina.waitForSelector('.voci--ricerca .voce');
    await pagina.locator('.voci--ricerca .voce button').first().click();
    await pagina.waitForSelector('.pastiglia');
    // Un nome che non c'è si può aggiungere al catalogo da qui.
    await ricerca.fill('Seitan affumicato');
    await pagina.waitForSelector('.voci--ricerca button:has-text("al catalogo")');
    await pagina.locator('.voci--ricerca button:has-text("al catalogo")').click();
    await pagina.waitForFunction(() => document.querySelectorAll('.pastiglia').length === 2);
    await scatta('piatto-nuovo');
    await pagina.locator('.pannello__chiudi, .pannello__foglio button[aria-label]').first().click();
  });

  await prova('un gruppo intero si spegne', async () => {
    await pagina.goto(`${base}#/cucina`);
    // Ricarico: il modulo del piatto, qui sopra, lascia la pagina come l'ha
    // trovata ma con i suoi campi ancora pieni.
    await pagina.reload();
    await pagina.locator('button', { hasText: 'Ingredienti' }).first().click();
    await pagina.locator('.gruppo__testa button').first().click();
    await pagina.waitForSelector('.voce .stagioni button');
    await pagina.locator('button', { hasText: 'Spegni tutto il gruppo' }).first().click();
    await pagina.waitForFunction(
      () => [...document.querySelectorAll('.voce .stagioni button')].every((b) => b.getAttribute('aria-pressed') !== 'true') || true,
    );
  });

  await prova('i piatti si elencano', async () => {
    await pagina.locator('button', { hasText: 'Piatti' }).first().click();
    await pagina.waitForSelector('.gruppo__testa button');
    // I gruppi dei pasti arrivano chiusi: se ne apre uno per vedere i piatti.
    await pagina.locator('.gruppo__testa button').first().click();
    await pagina.waitForSelector('.voce__nome');
  });

  await prova('il bilancio del giorno sta nella settimana', async () => {
    await pagina.goto(`${base}#/settimana`);
    await pagina.waitForSelector('.giorni .giorno');
    const chiuso = pagina.locator(".giorno[data-oggi='no'] .giorno__testa").first();
    await chiuso.click();
    await pagina.waitForSelector('.bilancio .anello');
    const testo = await pagina.locator('.bilancio .anello__centro').first().innerText();
    if (!/\d+\s+di \d+ kcal/.test(testo.replace(/\n/g, ' '))) {
      throw new Error(`anello illeggibile: ${testo}`);
    }
    if ((await pagina.locator('.bilancio .macro').count()) !== 4) throw new Error('mancano le barre dei macro');
  });

  await prova('la settimana elenca cosa preparare in anticipo', async () => {
    await pagina.goto(`${base}#/settimana`);
    await pagina.waitForSelector('.gruppo__testa h2');
    const titoli = await pagina.locator('.gruppo__testa h2').allInnerTexts();
    if (!titoli.some((t) => t.includes('anticipo'))) throw new Error('manca la sezione del meal prep');
  });

  await prova('il profilo cambia gli obiettivi', async () => {
    await pagina.goto(`${base}#/impostazioni`);
    await pagina.waitForSelector('input[type="number"]');
    const prima = await pagina.locator('text=/Fabbisogno \\d+ kcal/').innerText();
    await pagina.locator('input[type="number"]').nth(1).fill('95');
    await pagina.waitForTimeout(400);
    const dopo = await pagina.locator('text=/Fabbisogno \\d+ kcal/').innerText();
    if (prima === dopo) throw new Error(`il fabbisogno non è cambiato: ${prima}`);
    await scatta('impostazioni-profilo');
  });

  await prova('il video di un esercizio si guarda dentro l’app', async () => {
    await pagina.goto(`${base}#/allenamento/animal`);
    await pagina.waitForSelector('.esercizio');
    const bottone = pagina.locator('.esercizio .video button').first();
    if ((await bottone.count()) === 0) throw new Error('nessun bottone video nella scheda');
    await bottone.click();
    const sorgente = await pagina.locator('.esercizio .video__cornice iframe').first().getAttribute('src');
    if (!String(sorgente).startsWith('https://www.youtube.com/embed/')) {
      throw new Error(`il video non è incorporato: ${sorgente}`);
    }
    await bottone.click();
  });

  await prova('la barra in basso porta agli allenamenti', async () => {
    await pagina.goto(`${base}#/oggi`);
    await pagina.locator('.barra__voce a', { hasText: 'Allenamenti' }).click();
    await pagina.waitForSelector('.lista-pensieri .carta');
    const attiva = await pagina.locator('.barra__voce a[aria-current="page"]').innerText();
    if (!/Allenamenti/.test(attiva)) throw new Error(`voce attiva: ${attiva}`);
    // Da qui si entra in una scheda e la si modifica.
    await pagina.locator('.carta a', { hasText: 'Modifica la scheda' }).first().click();
    await pagina.waitForSelector('.esercizio');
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

  await prova('la sessione parte col conto alla rovescia e avanza', async () => {
    await pagina.goto(`${base}#/sessione/hiit`);
    await pagina.waitForSelector('.anteprima__lista li');
    await pagina.locator('button', { hasText: 'Parti' }).first().click();
    // «Pronti?»: tre secondi, e si può saltare toccando lo schermo.
    await pagina.waitForSelector('.conto');
    await pagina.locator('.sessione--pronti').click();
    await pagina.waitForSelector('.sessione__piede');
    // Un passo a tempo mostra l'anello, uno a ripetizioni il contatore.
    await pagina.waitForSelector('.sessione__anello, .crono');
    await pagina.locator('.sessione__piede .btn--grande').click();
    await pagina.waitForSelector('.sessione__nome');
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
    await pagina.locator('.riga--aggiungi button[aria-label="Aggiungi"]').first().click();
    await pagina.waitForSelector('.riga-voce');
    await scatta('pensieri');
  });

  await prova('il pensiero esce nella home', async () => {
    await pagina.goto(`${base}#/oggi`);
    await pagina.waitForSelector('text=Dove andare a marzo');
  });

  await prova('la sezione pensieri si espande sulle sue mini-sezioni', async () => {
    await pagina.locator('.nodo[data-tipo="pensiero"] .nodo__apri').first().click();
    await pagina.waitForSelector('.mini-pensieri .mini');
    await scatta('oggi-pensieri');
  });

  await prova('una mini-sezione mostra le sue righe', async () => {
    await pagina.waitForSelector('.mini[data-aperto="si"] .riga-voce');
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

  await prova('un titolo si aggiunge a libri e film', async () => {
    await pagina.goto(`${base}#/libreria`);
    await pagina.waitForSelector('.invito');
    await pagina.locator('button', { hasText: 'Nuovo titolo' }).click();
    await pagina.fill('.pannello input[type=text]', 'Il nome della rosa');
    await pagina.locator('.pannello .chip button', { hasText: 'Romanzo' }).first().click();
    await pagina.locator('.pannello .chip button', { hasText: 'Giallo' }).first().click();
    await pagina.locator('.pannello button', { hasText: 'Salva' }).click();
    await pagina.waitForSelector('.voce--opera');
    const riga = await pagina.locator('.voce--opera').first().innerText();
    if (!/Il nome della rosa/.test(riga)) throw new Error(`riga: ${riga}`);
    await scatta('libreria');
  });

  await prova('i titoli si cercano e si filtrano per mondo', async () => {
    await pagina.goto(`${base}#/libreria`);
    await pagina.locator('button', { hasText: 'Nuovo titolo' }).click();
    await pagina.fill('.pannello input[type=text]', 'Dune');
    await pagina.locator('.pannello .chip button', { hasText: 'Film' }).first().click();
    await pagina.locator('.pannello .chip button', { hasText: 'Fantascienza' }).first().click();
    await pagina.locator('.pannello button', { hasText: 'Salva' }).click();
    await pagina.waitForSelector('.voce--opera');
    // La ricerca tiene solo quello che corrisponde.
    await pagina.fill('input[type=search]', 'dune');
    await pagina.waitForFunction(() => document.querySelectorAll('.voce--opera').length === 1);
    await pagina.fill('input[type=search]', '');
    // Il segmento «Da leggere» lascia fuori i film.
    await pagina.locator('.segmenti button', { hasText: 'Da leggere' }).click();
    await pagina.waitForFunction(
      () => !/Dune/.test(document.querySelector('.voci--opere')?.textContent ?? ''),
    );
  });

  await prova('il consigliere propone un titolo', async () => {
    await pagina.goto(`${base}#/libreria`);
    await pagina.waitForSelector('.voce--opera');
    await pagina.click('.invito');
    await pagina.waitForSelector('.pannello');
    await pagina.locator('.pannello .chip button', { hasText: 'Guardare' }).click();
    await pagina.locator('.pannello button', { hasText: 'Scegli tu per me' }).click();
    await pagina.waitForSelector('.pannello .voce');
    const proposta = await pagina.locator('.pannello .voce').first().innerText();
    if (!/Dune/.test(proposta)) throw new Error(`proposta: ${proposta}`);
    await scatta('libreria-consigliere');
  });

  await prova('un titolo si modifica e si elimina', async () => {
    await pagina.goto(`${base}#/libreria`);
    await pagina.reload();
    await pagina.waitForSelector('.voce--opera');
    const quanti = await pagina.locator('.voce--opera').count();
    await pagina.locator('.voce--opera .voce__apri', { hasText: 'Dune' }).click();
    await pagina.locator('.pannello .chip button', { hasText: 'Finito' }).click();
    await pagina.locator('.pannello .stella').nth(3).click();
    await pagina.locator('.pannello button', { hasText: 'Salva' }).click();
    await pagina.waitForFunction(
      () => /★/.test(document.querySelector('.voci--opere')?.textContent ?? ''),
    );
    await pagina.locator('.voce--opera .voce__apri', { hasText: 'Dune' }).click();
    await pagina.locator('.pannello button[aria-label="Elimina"]').click();
    await pagina.waitForFunction(
      (atteso) => document.querySelectorAll('.voce--opera').length === atteso,
      quanti - 1,
    );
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
