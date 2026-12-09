/**
 * Disegna le icone PNG partendo da `public/icone/giornata.svg`.
 * Si lancia a mano quando l'icona cambia: `node scripts/icone.cjs`.
 * Playwright è installato a livello di macchina, non nel progetto.
 */
const { createRequire } = require('node:module');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const richiedi = createRequire('/usr/local/lib/node_modules_global/');
const { chromium } = richiedi('playwright');

const cartella = join(__dirname, '..', 'public', 'icone');
const svg = readFileSync(join(cartella, 'giornata.svg'), 'utf8');

// L'icona "maskable" ha il margine di sicurezza: il sistema la ritaglia.
const MISURE = [
  { nome: 'icona-180.png', lato: 180, margine: 0 },
  { nome: 'icona-192.png', lato: 192, margine: 0 },
  { nome: 'icona-512.png', lato: 512, margine: 0 },
  { nome: 'icona-maskable.png', lato: 512, margine: 0.1 },
];

(async () => {
  const browser = await chromium.launch();
  const pagina = await browser.newPage();
  for (const { nome, lato, margine } of MISURE) {
    const bordo = Math.round(lato * margine);
    await pagina.setViewportSize({ width: lato, height: lato });
    await pagina.setContent(
      `<body style="margin:0;background:${margine > 0 ? '#5a4fd6' : 'transparent'};display:grid;place-items:center;width:${lato}px;height:${lato}px">
         <div style="width:${lato - bordo * 2}px;height:${lato - bordo * 2}px">${svg}</div>
       </body>`,
    );
    const immagine = await pagina.screenshot({ omitBackground: margine === 0 });
    writeFileSync(join(cartella, nome), immagine);
    console.log(`${nome} (${lato}px)`);
  }
  await browser.close();
})();
