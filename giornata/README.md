# Giornata

App personale per organizzare le giornate: **cosa mangiare**, **cosa allenare**, **a cosa pensare**.
Stessa cucina di [Semagnaa](../README.md): Astro statico, nessun backend, nessun account, PWA che funziona offline. I dati restano sul telefono.

Vive nella cartella `giornata/` di questo repository ed è pubblicata accanto a Semagnaa:

| App      | Indirizzo             | Cartella    |
| -------- | --------------------- | ----------- |
| Semagnaa | `/Semagnaa/`          | radice      |
| Giornata | `/Semagnaa/giornata/` | `giornata/` |

Sono due app installabili separate: due manifest, due service worker, due icone sulla schermata Home.

| | | |
|---|---|---|
| ![Oggi](docs/immagini/oggi.png) | ![Menù della stagione](docs/immagini/menu.png) | ![Ingredienti](docs/immagini/ingredienti.png) |
| Oggi: cosa mangio, cosa alleno, a cosa penso | Il menù della stagione | Gli ingredienti, stagione per stagione |
| ![Allenamenti](docs/immagini/allenamenti.png) | ![Sessione](docs/immagini/sessione.png) | ![Da fare](docs/immagini/da-fare.png) |
| La settimana e le quattro schede | La sessione guidata | Le cose a cui pensare |

---

## Le quattro schermate

### Oggi (la home)

Tutto quello che serve sapere appena sveglio, in un colpo d'occhio:

- **cosa mangiare**, pasto per pasto, preso dal menù della stagione. Ogni pasto ha le sue **alternative** già pronte: si apre «Alternative» e si sceglie, e la scelta vale solo per oggi;
- la spunta «fatto» su ogni pasto;
- **cosa allenare**: quello che dice il piano della settimana, con il bottone per avviare la sessione guidata;
- la spunta **«Ho fatto basket»**, che c'è sempre, in qualunque giorno: la partita può capitare quando capita;
- **a cosa potresti pensare**: una delle cose da fare, pescata a caso. Resta la stessa per tutta la giornata; «Un'altra cosa» ne pesca un'altra.

### Dieta

Tre passaggi, in quest'ordine di proposito.

1. **Ingredienti** — il catalogo completo (oltre 120 voci), diviso per ruolo: proteine, carboidrati, verdure, frutta, grassi, condimenti. Ogni ingrediente ha quattro interruttori, uno per stagione: **P E A I**. Si spegne quello che non si vuole vedere in una stagione, si riaccende quando si cambia idea. Si possono anche aggiungere ingredienti propri.
2. **Piatti** — cosa si può mangiare, pasto per pasto. Un piatto compare in una stagione **solo se tutti i suoi ingredienti sono accesi in quella stagione**: spenta la zucca d'estate, la vellutata di zucca sparisce da sola. Un piatto si può togliere («Non lo voglio») o aggiungerne di propri.
3. **Menù della stagione** — sette giorni, i pasti scelti, con le alternative. Si genera da solo la prima volta e si rigenera quando si vuole («Rigenera»).

Il menù non è una prescrizione: è una linea guida. Dice **cosa**, mai **quanto**.

Le regole di equilibrio del generatore stanno in `src/lib/menu.ts` e sono queste:

- niente stesso piatto due volte nella stessa settimana, a pranzo o a cena;
- niente stessa famiglia (pesce, carne, vegetale, uova, latticini) a pranzo e a cena dello stesso giorno;
- tetti settimanali per famiglia, così il tonno non esce sei volte;
- a parità di tutto, pesca a caso, ma in modo **ripetibile**: stesso seme, stesso menù.

### Allenamenti

- **La settimana**: sette caselle, si tocca un giorno e si sceglie cosa c'è (una delle quattro schede, basket o riposo). Parte con lunedì basket, martedì classico, giovedì animal movement, sabato HIIT.
- **Le quattro schede**: allenamento classico, animal movement, HIIT, corsa. La corsa si propone **solo in primavera ed estate**: se capita d'inverno nel piano, al suo posto si legge l'allenamento classico.
- **La sessione guidata**: a schermo pieno, un esercizio alla volta, cronometro grande, pause che partono da sole e suonano alla fine, il video dell'esercizio a un tocco di distanza. Lo schermo resta acceso finché il browser lo permette.
- **Modifica**: ogni scheda si corregge dall'app — nome dell'esercizio, durata o ripetizioni, riposo, giri, link al video. «Rimetti la scheda com'era» torna all'originale.
- **Storico**: cosa è stato fatto negli ultimi trenta giorni, basket compreso.

> I nomi degli esercizi presi dai video (mobilità e animal movement) sono segnaposto numerati — `Mobilità 1`, `Movimento 3`. Chi ha scritto il catalogo i video non li ha visti: si guardano una volta e si rinominano dall'app.

### Da fare

Le cose a cui pensare: «dove andare a marzo», «regali di Natale». Ognuna è un elenco che si apre e si chiude, con le righe da spuntare, una nota e un periodo libero. L'interruttore «può uscire nella home» decide se quella cosa entra nel pensiero del giorno. Quando è finita si archivia.

---

## Com'è fatta

Stesse scelte di Semagnaa, per non doverne imparare di nuove.

- **Astro** `output: 'static'`, TypeScript `strict`, CSS puro con custom properties.
- **Nessuna dipendenza runtime** oltre ad Astro. Niente framework UI, niente librerie di stato, niente Workbox: il service worker (`public/sw.js`) è scritto a mano e l'elenco di precache lo genera `scripts/gen-precache.mjs` leggendo il costruito.
- **Nessuna richiesta a domini terzi.** I font sono self-hosted in `public/fonts/`. Gli unici link esterni sono i video degli esercizi, confinati in `src/lib/allenamenti-seed.ts`: si aprono in un'altra scheda solo se si tocca «Video», l'app da sola non contatta nessuno. Lo verifica `npm run verifica:dipendenze`.
- **Tutto in italiano, nessuna stringa nel codice**: stanno in `src/i18n/it.json`.
- **Base path configurabile**: ogni URL si costruisce da `import.meta.env.BASE_URL` (`src/lib/percorsi.ts`). L'app funziona sotto `/Semagnaa/giornata/` come sotto `/`.

### La persistenza è isolata

`src/lib/archivio.ts` definisce l'interfaccia e **non nomina nessuna tecnologia di storage**. `src/lib/archivio-locale.ts` è l'unica implementazione, basata su `localStorage`, ed è l'unico file dell'app autorizzato a nominarlo: lo verifica `npm run verifica:storage`. Passare a IndexedDB vuol dire scrivere un nuovo `archivio-*.ts` e cambiare una riga.

### I moduli puri

Niente DOM, niente storage, niente stringhe: si testano con `node --test` e basta.

| File                   | Cosa fa                                                              |
| ---------------------- | -------------------------------------------------------------------- |
| `lib/menu.ts`          | stagionalità, disponibilità dei piatti, generazione dei menù         |
| `lib/allenamenti.ts`   | piano della settimana, srotolamento della sessione, storico          |
| `lib/progetti.ts`      | cose da fare, avanzamento, pensiero del giorno                       |
| `lib/cronometro.ts`    | tempo residuo calcolato da istanti assoluti, non da tick             |
| `lib/calendario.ts`    | date locali, giorni, stagioni                                        |
| `lib/casuale.ts`       | caso ripetibile (mulberry32): stesso seme, stesso risultato          |

---

## Comandi

```bash
cd giornata
npm install
npm run dev         # sviluppo su http://localhost:4321/Semagnaa/giornata/
npm run check       # TypeScript + Astro
npm test            # moduli puri, runner nativo di Node
npm run build       # costruito + service worker
npm run preview     # serve il costruito

# verifiche
npm run verifica:pagine       # ogni pagina risponde 200 (serve il preview attivo)
npm run verifica:dipendenze   # nessuna dipendenza estranea, nessun dominio terzo
npm run verifica:storage      # solo archivio-locale.ts nomina lo storage
npm run verifica:flussi       # flussi veri in un browser (serve Playwright)
```

Pubblicazione: ci pensa `.github/workflows/deploy.yml`, che costruisce prima Semagnaa e poi Giornata dentro `dist/giornata/`, e pubblica tutto su GitHub Pages a ogni push sul branch principale.

## Cose che restano da decidere insieme

- I nomi veri degli esercizi dei video (mobilità 1-3, movimenti 1-9).
- Tempi, ripetizioni e pause: sono una prima proposta, si correggono dall'app.
- La stagionalità degli ingredienti: il catalogo propone, la selezione finale è una passata da fare con calma dalla pagina Ingredienti.
