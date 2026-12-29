# Semagnaa

App personale di cucina. Si apre su una **home a quattro quadranti** — Ricette, Vini,
Spesa, Idee — e da lì si entra in una delle quattro sezioni: l'archivio delle ricette con
la **modalità Cucina** passo a passo e i timer, la **Cantina** dei vini con le foto e la
ricerca a filtri, la **Spesa** che somma gli ingredienti delle ricette scelte, e le
**Idee per la domenica** (combinazioni di piatti). Funziona **offline**, si installa sul
telefono come app (PWA), non ha backend e non manda niente a nessuno: i dati stanno sul
dispositivo.

- Costruita con [Astro](https://astro.build) in output statico, TypeScript `strict`, CSS puro.
- Nessuna dipendenza runtime oltre ad Astro. Font self-hosted, nessuno script da domini terzi.
- Pubblicata su GitHub Pages da `.github/workflows/deploy.yml`.

| | | |
|---|---|---|
| ![Home](docs/immagini/home.png) | ![Ricette per categoria](docs/immagini/ricette.png) | ![Tipo di piatto](docs/immagini/ricette-tipi.png) |
| Home a quadranti | Ricette: le categorie | dentro, il tipo di piatto |
| ![Dettaglio ricetta](docs/immagini/ricetta.png) | ![Modalità Cucina](docs/immagini/cucina.png) | ![Filtri](docs/immagini/filtri.png) |
| Dettaglio con porzioni scalabili | Modalità Cucina con timer | Filtri richiudibili |
| ![Scelta delle ricette](docs/immagini/spesa.png) | ![Lista della spesa](docs/immagini/lista.png) | |
| Spesa: cerca e scegli | Lista per reparto | |
| ![Cantina](docs/immagini/cantina-elenco.png) | ![Cantina, filtri](docs/immagini/cantina-filtri.png) | |
| Cantina: l'elenco | i filtri nel pop-up | |

---

## Indice

1. [Avvio rapido](#avvio-rapido)
2. [Come si usa l'app](#come-si-usa-lapp)
3. [Aspetto: il fumetto](#aspetto-il-fumetto)
4. [Installarla sul telefono](#installarla-sul-telefono)
5. [Pubblicazione su GitHub Pages](#pubblicazione-su-github-pages)
6. [Aggiungere una ricetta](#aggiungere-una-ricetta)
7. [Struttura del progetto](#struttura-del-progetto)
8. [Cosa personalizzare](#cosa-personalizzare)
9. [Cambiare tecnologia di storage](#cambiare-tecnologia-di-storage)
10. [Aggiungere una lingua](#aggiungere-una-lingua)
11. [Verifiche](#verifiche)
12. [Limiti noti](#limiti-noti)

---

## Avvio rapido

Serve Node.js 22 LTS o successivo.

```bash
npm install
npm run dev        # http://localhost:4321/Semagnaa/
```

Altri comandi:

| Comando | Cosa fa |
|---|---|
| `npm run dev` | server di sviluppo |
| `npm run build` | costruisce `dist/` e genera la precache del service worker |
| `npm run preview` | serve `dist/` come lo servirà GitHub Pages |
| `npm run check` | type check di Astro e TypeScript |
| `npm test` | test della logica (timer, unità, spesa, validazione) |
| `npm run verifica:pagine` | tutte le pagine costruite rispondono 200 |
| `npm run verifica:dipendenze` | nessuna dipendenza runtime estranea, nessun dominio terzo |
| `npm run verifica:flussi` | flussi funzionali in un browser vero (home → categorie → ricetta → cucina → spesa → lista) |
| `npm run verifica:responsive` | screenshot a 360/768/1280 px con controllo di overflow |
| `npm run verifica:offline` | apre ogni schermata a rete staccata |
| `npm run verifica:aggiornamento` | simula una pubblicazione e controlla che l'aggiornamento arrivi |
| `npm run verifica:vini` | crea vini con foto e prova elenco, pop-up dei filtri, ricerca e cancellazione |
| `npm run verifica:idee` | crea idee con piatti e note e prova apertura, riordino, ricerca |

Le ultime tre usano Playwright, che **non** è una dipendenza dell'app: installalo solo
se vuoi rilanciarle (`npm i -D playwright && npx playwright install chromium`).

Il service worker si registra solo sul build (`npm run preview`), non in `dev`: in
sviluppo darebbe solo cache da svuotare a mano.

### Base path

L'app vive sotto `https://<utente>.github.io/<repo>/`, quindi la base non è `/`:

```bash
BASE_PATH=/Semagnaa/ npm run build   # default
BASE_PATH=/ npm run build            # dominio dedicato
```

Nel codice **nessun percorso assoluto è scritto a mano**: tutto passa da
`src/lib/percorsi.ts`, che legge `import.meta.env.BASE_URL`.

---

## Come si usa l'app

**Home** (`/`) — quattro quadranti, uno per sezione: **Ricette**, **Vini**, **Spesa**,
**Idee**. Ognuno dice quanto c'è dentro (quante ricette, quanti vini, quante ricette già
scelte per la spesa) e si apre con un tocco. Se una ricetta è rimasta a metà in modalità
Cucina, sopra i quadranti compare la fascia per riprenderla da dove eri.

**Ricette** (`/ricette/`) — si entra **sfogliando**, non su un muro di schede: prima i
riquadri delle categorie (Primi, Secondi, Contorni, Dolci, Lievitati, Basi; quelle vuote
non compaiono), poi, dentro una categoria, il **tipo di piatto** — *Di carne*, *Di pesce*,
*Uova e formaggi*, *Di verdure* — e infine l'elenco delle ricette. Si risale un gradino
alla volta con **Indietro**, e il tasto indietro del telefono fa lo stesso, perché ogni
livello ha il suo indirizzo (`/ricette/?categoria=secondi&tipo=carne`): un livello si può
anche mandare a qualcuno.

Due scorciatoie evitano i tocchi inutili: una categoria con un tipo solo salta il livello
di mezzo e apre direttamente le ricette, e in fondo a ogni schermata c'è *Tutte le
ricette* / *Tutte: Secondi*.

Il **tipo di piatto si legge dai tag** della ricetta: `carne`, `pollo`, `manzo`... portano
a *Di carne*, `pesce`, `tonno`, `mare`... a *Di pesce*, `uova` e `formaggi` al loro gruppo,
`verdure`, `vegetariano` e `vegano` a *Di verdure* (l'elenco completo dei sinonimi è in
`src/lib/famiglie.ts`). Una ricetta senza nessuno di questi tag finisce in **Altro**, che
lo dice e spiega come spostarla: basta aggiungere il tag. L'editor propone i quattro tag di
famiglia in cima ai suggerimenti, così classificare una ricetta è un tocco.

**Ricerca, filtri e *Nuova ricetta* restano in cima a ogni livello.** Appena cerchi
qualcosa o accendi un filtro si va dritti ai risultati, saltando i riquadri: cercare per
nome, tag o ingrediente e poi dover ancora scegliere una categoria sarebbe un giro a vuoto.

Il pannello dei **filtri** è richiudibile (parte chiuso e dice quanti filtri sono attivi):

- **categoria** e **difficoltà**;
- **durata totale**: fino a 30 min, 30-60 min, 1-2 ore, più di 2 ore;
- **attese**: *da lasciar cuocere* (un passaggio con almeno un'ora di attesa, o un'ora di
  cottura dichiarata) oppure *senza attese lunghe*;
- **passaggi**: pochi (fino a 4) o tanti (da 8).

Le soglie stanno tutte in `SOGLIE`, in cima a `src/lib/filtri.ts`: si cambiano lì una volta
e cambiano insieme filtri, etichette sulle schede e test.

**Dettaglio** (`/ricetta/?id=...`) — ingredienti con **porzioni scalabili** (le quantità si
ricalcolano), passaggi, tempi, preferita, modifica, eliminazione, "aggiungi alla spesa".

**Cucina** (`/cucina/?id=...`) — un passaggio per schermata, testo grande, avanti/indietro
grandi come il pollice. Dove serve c'è il timer:

- il tempo residuo è calcolato su **timestamp assoluti**: se blocchi lo schermo o esci
  dall'app, al rientro il tempo mancante è quello vero;
- **più timer insieme** (forno e pasta) restano visibili nella barra in alto anche
  cambiando passaggio;
- alla scadenza: tre bip generati via Web Audio, vibrazione dove c'è, e messaggio
  annunciato ai lettori di schermo;
- lo schermo resta acceso finché un timer è in corso (Screen Wake Lock, dove supportato);
- la sessione è salvata a ogni tocco: se chiudi l'app, ti propone di riprendere.

**Spesa** in due passi:

1. `/spesa/` **cerchi** le ricette per nome, tag o ingrediente e le scegli: non si scorre
   tutto l'archivio. Le ricette scelte restano in cima, con le porzioni, anche mentre
   cerchi dell'altro;
2. `/spesa/lista/` la lista, raggruppata per reparto nell'ordine in cui si gira il
   supermercato: si spunta mentre si compra, si **copia** (per incollarla nelle note o in
   una mail), si **condivide** con il foglio di condivisione del telefono, o la si lascia
   lì e le si fa uno screenshot.

Non c'è nessun controllo della dispensa: dal passo 1 si va diritti alla lista.

Le quantità si sommano solo dove ha senso: `g` con `kg`, `ml` con `l`. Grammi e cucchiai
restano voci separate, `q.b.` compare una volta sola e senza numero.

**Idee per la domenica** (`/idee/`) — le combinazioni di piatti che funzionano insieme:
*"Pranzo messicano"* con tacos, guacamole e Caesar salad. Ogni idea ha un titolo, una nota
facoltativa sull'insieme (per quante persone, cosa bere) e l'elenco dei piatti.

- **Ogni piatto può avere le sue note**, e si aprono solo toccando il piatto nella scheda:
  nell'elenco si leggono i soli nomi, così l'idea resta leggibile a colpo d'occhio.
- I piatti sono **testo libero**, con i suggerimenti dei titoli delle tue ricette e dei
  piatti già usati nelle altre idee: un'idea nasce spesso prima della ricetta e non deve
  aspettarla.
- I piatti si aggiungono uno alla volta, si riordinano e si tolgono, come gli ingredienti
  di una ricetta. Le preferite stanno in cima; la ricerca compare dalla quinta idea.

**Cantina** (`/vini/`) — il catalogo dei vini. Si entra e si vedono subito delle
bottiglie: **qualcuna a caso** fra quelle in cantina, in un elenco con la foto piccola e
due dettagli; un tocco sulla riga apre il vino. *Cambia bottiglie* ne pesca altre,
*Vedi tutti i vini* apre l'elenco completo.

- Sopra l'elenco ci sono **due CTA** — *Aggiungi un vino* e *Cerca un vino* — e un
  pulsante con l'**imbuto**. *Cerca un vino* apre un **pop-up con tutti i filtri**;
  l'imbuto apre lo stesso pop-up senza passare da Cerca, e porta un puntino quando ci
  sono filtri salvati dall'ultima ricerca.
- I vini si filtrano **solo dopo aver toccato Cerca**, mai mentre si compilano i campi.
  Sopra i risultati resta scritto cosa è stato cercato, con il tasto per riaprire i filtri.
- **Filtri**: testo libero (nome, cantina, zona), **stato**, **regione o zona**,
  **cantina**, **colore** (rosso, bianco, rosato), **bollicine** (fermo, frizzante,
  spumante), intervallo di **annata**, solo i preferiti.
- Colore e bollicine sono **due filtri distinti**, non un elenco unico: esiste il bianco
  fermo e il bianco spumante, e volerli separare è il motivo per cui esistono due campi.
- Gli elenchi di stato, regione e cantina **nascono dai vini che inserisci**: non c'è
  nessuna lista precompilata da correggere. Scegliendo uno stato, le regioni si
  restringono a quelle di quello stato.
- Ogni riga mostra la foto piccola (o una sagoma colorata come il vino), nome, cantina e
  annata, il **gusto** in poche parole e le etichette. Le **note lunghe si vedono solo
  aprendo il singolo vino**: l'elenco resta scorrevole.

**Aggiungere un vino** (`/vino/modifica/`) — foto scattata sul momento o presa dalla
galleria, nome, cantina, stato e regione (con i suggerimenti di quello che hai già
inserito), colore, bollicine, annata, gradazione, il gusto in una riga e le note lunghe.

**Impostazioni** (`/impostazioni/`) — tema, esportazione e importazione JSON, ricarica
delle ricette di esempio, azzeramento dei dati, versione in uso e spazio occupato dalle
foto.

---

## Aspetto: il fumetto

L'app e disegnata come una tavola a fumetti stampata su carta: contorni a
pennarello, ombre piene e colori squillanti. Tutto nasce da poche variabili in
cima a `src/styles/global.css`, quindi si ripensa da li senza toccare i
componenti.

**Colori.** Carta `#fbf3e4`, inchiostro `#20242e`, rosso pomodoro per le azioni,
blu oltremare per i link e i numeri, giallo senape per gli accenti (il tasto
"Nuova ricetta", i timer attivi, la stella dei preferiti). Il rosso delle azioni
(`#c8202e`) e un gradino piu scuro del rosso decorativo (`#e63946`) perche il
bianco sopra deve restare leggibile: ogni accoppiata testo/fondo dell'app sta
sopra 4.5:1. Di notte la carta diventa inchiostro e i colori si schiariscono,
perche il pomodoro su fondo scuro non si leggerebbe.

**Font.** Due famiglie variabili, self-hosted in `public/fonts/` con le loro
licenze OFL accanto: **Fredoka** per i titoli (tonda e piena, da lettering) e
**Space Grotesk** per il testo (geometrica, un po' tecnica). Un file per
famiglia copre tutti i pesi: 54 kB in due richieste, nessun dominio terzo.

**I tre trucchi del fumetto**, tutti in variabili:

- `--contorno` e `--bordo-spesso`: le superfici (schede, riquadri, bottoni,
  campi, pop-up) hanno un contorno di 2px color inchiostro invece del filetto
  grigio.
- `--ombra` e `--ombra-alta`: ombre **piene e sfalsate** (`3px 3px 0`), senza
  sfocatura. I bottoni premuti scendono sulla propria ombra (`--ombra-premuta`):
  e lo stesso movimento di un tasto vero.
- `--punti`: il retino a pois del fondo pagina, un `radial-gradient` al 7% che
  imita la stampa. Si spegne mettendo `--punti: transparent`.

Per cambiare tutto il vestito dell'app bastano il blocco `:root` e i due blocchi
del tema scuro.

## Installarla sul telefono

**Android (Chrome)**: apri l'indirizzo dell'app, menu ⋮ → *Installa app* (o *Aggiungi a
schermata Home*).

**iPhone (Safari)**: apri l'indirizzo, tasto Condividi → *Aggiungi alla schermata Home*.
Su iOS l'installazione funziona solo da Safari.

Dopo la prima apertura l'app funziona in aereo: pagine, ricette e liste sono già sul
dispositivo.

### Come arrivano gli aggiornamenti

Non si reinstalla niente: l'app installata punta sempre allo stesso indirizzo.

1. Pubblichi (push su `main`, l'Action fa il resto).
2. Alla prima apertura dopo la pubblicazione — o al primo ritorno in primo piano, perché
   l'app controlla da sola, non più di una volta al minuto — compare in basso il banner
   **"Nuova versione disponibile — Ricarica"**.
3. Tocchi *Ricarica*: la versione nuova prende il posto della vecchia e la cache precedente
   viene cancellata. **Le ricette non si toccano**: stanno nell'archivio del dispositivo,
   non nella cache dei file.

Se per qualsiasi motivo resta indietro (rete ballerina al momento sbagliato, cache della CDN
di GitHub Pages che dura dieci minuti), in *Impostazioni → Applicazione* trovi:

- la **versione in uso**, cioè quella che il service worker sta davvero servendo: è il modo
  per capire a occhio se l'aggiornamento è arrivato;
- **Cerca aggiornamenti**, che forza il controllo;
- **Svuota la cache e ricarica**, la via di fuga: butta la copia dell'app salvata sul
  dispositivo e la riscarica da zero, senza toccare i tuoi dati.

Tre dettagli tecnici che rendono la cosa affidabile, tutti verificati da
`npm run verifica:aggiornamento`:

- il service worker si registra con `updateViaCache: 'none'`, così il file `sw.js` viene
  sempre chiesto al server e non riletto dalla cache del browser;
- le pagine HTML vengono richieste con `cache: 'no-store'`, altrimenti la CDN può servire
  per dieci minuti la versione precedente;
- `registration.update()` viene chiamata all'avvio e a ogni rientro in primo piano.

---

## Pubblicazione su GitHub Pages

Una volta sola:

1. Porta il codice sul branch principale: se il repository è ancora sul branch di
   sviluppo, `Settings` → `Branches` → rinomina il branch in `main`, oppure aprine
   una pull request e uniscila. Il workflow ascolta `main` (o `master`).
2. `Settings` → `Pages` → **Source: GitHub Actions**.
3. Push sul branch `main`. In alternativa, da un branch qualsiasi:
   `Actions` → *Pubblica su GitHub Pages* → **Run workflow**.

Il workflow lancia `npm run check`, `npm test`, poi `npm run build` con
`BASE_PATH=/<nome-repo>/` e pubblica `dist/`. L'indirizzo finale è
`https://<utente>.github.io/<nome-repo>/`.

Con un dominio dedicato: metti `BASE_PATH: /` nel workflow e il dominio in `SITE_URL`.

---

## Aggiungere una ricetta

### Dal telefono (il modo normale)

`Ricette` → **Nuova ricetta**. Il modulo è pensato per essere compilato un pezzo alla volta:

- **tempi**: la preparazione in minuti, la cottura in **ore e minuti**. Cottura vuol dire il
  tempo in cui il cibo cuoce o riposa da solo — forno, fuoco, frigorifero, lievitazione —
  mentre tu fai altro; la preparazione è il tempo in cui lavori tu.
- **tag**: tocchi quelli suggeriti (nascono dai tag che usi già, più una manciata di partenza)
  oppure ne scrivi uno nuovo e tocchi *Aggiungi tag*.
- **ingredienti**: uno alla volta. Il campo del nome suggerisce gli ingredienti che hai già
  usato mentre scrivi; scegliendone uno noto, **unità e reparto si compilano da soli**. Se
  invece è nuovo, lo scrivi e basta. Tocchi *Aggiungi ingrediente* e finisce nell'elenco
  sopra, dove puoi riordinarlo o toglierlo.
- **passaggi**: identico. Scrivi cosa si fa, eventualmente i minuti di attesa e il **nome del
  timer** (è l'etichetta che leggi quando parte: "Prima lievitazione", "Cottura in forno" —
  serve a riconoscerlo quando hai due o tre timer insieme), poi *Aggiungi passaggio*.
- **salvando una ricetta nuova gli ingredienti vengono messi in ordine da soli**, secondo la
  convenzione dei libri di cucina: prima le basi (farine, paste, riso, zucchero), poi
  liquidi, uova e latticini, carne e pesce, verdure, grassi, aromi, e in fondo il *quanto
  basta*. Dentro ogni gruppo, prima le quantità più grandi. La regola è in
  `src/lib/ordine.ts`, è un'euristica dichiarata e testata: se non ti piace, si cambia lì.
  Modificando una ricetta già salvata l'ordine che vedi nell'editor viene rispettato, così
  un tuo riordino manuale non viene cancellato; il bottone *Ordina come nei libri di cucina*
  riapplica la regola quando la vuoi.

I passaggi restano nell'ordine in cui li hai messi tu: quello è il procedimento, non si
riordina da solo.

### Come ricetta "di esempio" nel repository

Le ricette in `src/content/ricette/*.md` sono quelle fornite con l'app: vengono validate
**in fase di build** e copiate nell'archivio al primo avvio. Se un campo manca o è
scritto male, `npm run build` **fallisce** — è la rete di sicurezza voluta.

Crea un file, per esempio `src/content/ricette/pesto-di-basilico.md`:

```markdown
---
# Titolo mostrato nell'app. Obbligatorio, massimo 90 caratteri.
titolo: Pesto di basilico
# Una di: antipasti, primi, secondi, contorni, dolci, lievitati, basi.
categoria: basi
# Porzioni della ricetta come è scritta: è la base per scalare le quantità.
porzioni: 4
# Minuti di preparazione e di cottura (numeri interi, anche 0).
tempoPreparazioneMin: 15
tempoCotturaMin: 0
# Una di: facile, media, impegnativa.
difficolta: facile
# Etichette libere, servono alla ricerca e ai filtri. Massimo 12.
tags: [base, veloce, vegetariano]
# true la mette tra le preferite in home.
preferita: false
# Data della ricetta (AAAA-MM-GG). Obbligatoria.
data: 2026-03-10
# Facoltativa: da dove viene la ricetta.
fonte: Nonna Elsa
ingredienti:
  # `nome` e `reparto` sono obbligatori. `quantita` e `unita` no.
  - nome: Basilico
    quantita: 50
    unita: g            # g, kg, ml, l, cucchiai, cucchiaini, pezzi, spicchi, foglie, qb
    reparto: frutta-verdura
  - nome: Pinoli
    quantita: 30
    unita: g
    reparto: dispensa
  - nome: Parmigiano reggiano
    quantita: 60
    unita: g
    reparto: latticini
    note: grattugiato al momento   # facoltativa
  - nome: Aglio
    quantita: 1
    unita: spicchi
    reparto: frutta-verdura
  - nome: Olio extravergine di oliva
    quantita: 100
    unita: ml
    reparto: dispensa
  - nome: Sale grosso
    unita: qb           # "quanto basta": nessuna quantità
    reparto: dispensa
passaggi:
  # `testo` è obbligatorio. `timerSecondi` e `timerEtichetta` sono facoltativi:
  # se ci sono, in modalità Cucina compare il timer avviabile.
  - testo: Pesta aglio e sale grosso nel mortaio fino a ottenere una crema.
  - testo: Aggiungi il basilico poche foglie alla volta, con movimento rotatorio.
    timerSecondi: 600
    timerEtichetta: Pestatura
  - testo: Unisci pinoli e parmigiano, poi l'olio a filo mescolando.
---

Le note dopo il frontmatter sono facoltative e compaiono nella sezione "Note".
```

Reparti ammessi (nell'ordine in cui compaiono nella lista della spesa):
`frutta-verdura`, `panetteria`, `carne-pesce`, `latticini`, `surgelati`, `dispensa`,
`bevande`, `altro`.

Poi:

```bash
npm run build     # se il file ha errori, fallisce qui con il campo colpevole
```

Le ricette di esempio già presenti sull'app non vengono sovrascritte ai riavvii. Per
farsi arrivare quelle nuove: alza `VERSIONE_SEED` in `src/lib/seed.ts` (oppure, dal
telefono, *Impostazioni → Ricarica le ricette di esempio*).

---

## Struttura del progetto

```
├── PLAN.md                     piano di lavoro e decisioni prese
├── PROMPT.md                   il prompt da cui è nato il progetto
├── RESULTS.md                  esito reale delle verifiche
├── astro.config.mjs            base path, i18n, output statico
├── .github/workflows/deploy.yml pubblicazione su GitHub Pages
├── public/
│   ├── fonts/                  WOFF2 self-hosted (+ licenze OFL)
│   ├── icone/                  icone PWA (SVG, PNG 192/512, maskable)
│   ├── sw.js                   service worker scritto a mano
│   ├── favicon.svg
│   └── robots.txt
├── scripts/
│   ├── gen-precache.mjs        post-build: elenco precache dentro dist/sw.js
│   ├── check-pages.mjs         verifica che tutte le pagine rispondano 200
│   └── check-no-deps.mjs       verifica dipendenze e domini terzi
└── src/
    ├── components/             Icona, BarraNav, Marchio, Avvio
    ├── content/ricette/        una ricetta di esempio per file .md
    ├── content.config.ts       schema Zod (fa fallire la build se sbagliato)
    ├── i18n/it.json            TUTTE le stringhe di interfaccia
    ├── layouts/Base.astro      guscio comune, meta PWA
    ├── lib/
    │   ├── tipi.ts             modello dati, fonte di verità degli enum
    │   ├── archivio.ts         interfaccia di persistenza (astratta)
    │   ├── archivio-locale.ts  unica implementazione (localStorage)
    │   ├── timer.ts            timer puri, su timestamp assoluti
    │   ├── unita.ts            conversioni e somme di quantità
    │   ├── spesa.ts            aggregazione ingredienti → lista
    │   ├── scala.ts            scalatura porzioni
    │   ├── validazione.ts      validazione editor e importazione
    │   ├── idee.ts             ordinamento e ricerca delle idee (puri)
    │   ├── famiglie.ts         tipo di piatto letto dai tag (puro)
│   ├── vini.ts             filtri, ricerca e scelta a caso della cantina (puri)
│   ├── immagini.ts         interfaccia dell'archivio foto (astratta)
│   ├── immagini-indexeddb.ts unica implementazione, unico file che usa IndexedDB
│   ├── foto.ts             riduzione delle foto prima del salvataggio
│   ├── seed.ts             primo caricamento delle ricette di esempio
    │   ├── sessione.ts         sessione della modalità Cucina
    │   ├── suono.ts            bip Web Audio, vibrazione, schermo acceso
    │   ├── viste.ts            pezzi di interfaccia lato client
    │   └── *.test.ts           test con il runner nativo di Node
    ├── pages/                  una cartella per schermata
    └── styles/global.css       design system in custom properties
```

---

## Cosa personalizzare

| Cosa | Dove |
|---|---|
| Nome, tagline, descrizione dell'app | `src/i18n/it.json` → `app.*` |
| Ogni testo dell'interfaccia | `src/i18n/it.json` (non ci sono stringhe nei componenti) |
| Colori, tipografia, spaziature | `src/styles/global.css`, blocco `:root` (e i due blocchi del tema scuro) |
| Spessore dei contorni e ombre del fumetto | `--bordo-spesso`, `--ombra`, `--ombra-alta`, `--ombra-premuta` in `:root` |
| Retino a pois del fondo | `--punti` in `:root` (`transparent` per toglierlo) |
| Font | `public/fonts/` + il blocco `@font-face` e `--font-titoli` / `--font-testo` |
| Ricette di esempio | `src/content/ricette/*.md` — cancellale tutte se vuoi partire da zero |
| Colori e tipi di bollicine dei vini | `COLORI_VINO` / `BOLLICINE` in `src/lib/tipi.ts` + etichette in `it.json` |
| Dimensione a cui vengono ridotte le foto | `LATO_MASSIMO` e `QUALITA` in `src/lib/foto.ts` |
| Reparti del supermercato e loro ordine | `REPARTI` in `src/lib/tipi.ts` + etichette in `it.json` → `reparti` |
| Soglie dei filtri (cosa è "attesa lunga", "tanti passaggi") | `SOGLIE` in `src/lib/filtri.ts` |
| Tipi di piatto e i tag che ci portano | `FAMIGLIE` / `TAG_FAMIGLIA` in `src/lib/famiglie.ts` + etichette in `it.json` → `famiglie` |
| Ordine con cui gli ingredienti vengono elencati | `GRUPPI` e le liste di parole in `src/lib/ordine.ts` |
| Tag proposti quando l'archivio è ancora vuoto | `TAG_BASE` in `src/pages/modifica/index.astro` |
| Categorie e unità di misura | `CATEGORIE` / `UNITA` in `src/lib/tipi.ts` + etichette in `it.json` |
| Icone e favicon | `public/icone/`, `public/favicon.svg` (le PNG si rigenerano dall'SVG) |
| Nome del repository / base path | `astro.config.mjs` (`BASE_PATH`) e il workflow |
| Versione mostrata nelle impostazioni | `src/lib/versione.ts` |

---

## Dove stanno le foto

Le foto dei vini **non** possono stare dove stanno ricette e schede: `localStorage` tiene
solo testo e si ferma attorno ai 5 MB, meno di una singola foto di telefono. Stanno in
**IndexedDB**, dietro `src/lib/immagini.ts`, con la stessa regola dell'archivio dati:
l'interfaccia non nomina la tecnologia, l'implementazione è un file solo
(`immagini-indexeddb.ts`, l'unico che può nominare `indexedDB`).

Prima di essere salvata, ogni foto viene **ridotta sul dispositivo** a 1400 px di lato
lungo e ricompressa in JPEG (`src/lib/foto.ts`): una foto da 5 MB diventa qualche decina
di kB. Senza questo passaggio cento bottiglie riempirebbero la memoria del telefono.

Cancellando un vino viene cancellata anche la sua foto; *Impostazioni → Applicazione*
mostra quante foto ci sono e quanto occupano.

## Cambiare tecnologia di storage

`src/lib/archivio.ts` definisce l'interfaccia e **non nomina nessuna tecnologia**;
`src/lib/archivio-locale.ts` è l'unica implementazione e l'unico file che può nominare
`localStorage`. L'ultima riga di `archivio.ts` è il solo punto di collegamento:

```ts
export { archivioLocale as archivio } from './archivio-locale.ts';
```

Per passare a IndexedDB:

1. crea `src/lib/archivio-indexeddb.ts` che esporta un oggetto `Archivio`
   (`leggiRicette`, `leggiRicetta`, `salvaRicetta`, `cancellaRicetta`,
   `sostituisciRicette`, `unisciRicette`, `leggiStato`, `scriviStato`,
   `rimuoviStato`, `azzeraTutto`, `disponibile`) — l'interfaccia è già asincrona,
   quindi non cambia nessuna firma;
2. cambia quella riga in
   `export { archivioIndexedDb as archivio } from './archivio-indexeddb.ts';`
3. `npm run check && npm test`.

Nessuna pagina, nessun componente va toccato. La verifica 10b in `RESULTS.md`
controlla proprio che nessun altro file usi `localStorage`.

---

## Aggiungere una lingua

L'app è solo in italiano ma non ha stringhe nel codice.

1. `cp src/i18n/it.json src/i18n/en.json` e traduci **i valori** (le chiavi no).
2. In `src/i18n/index.ts` aggiungi il dizionario:
   ```ts
   import en from './en.json';
   const dizionari = { it, en } as const;
   ```
3. In `astro.config.mjs`: `locales: ['it', 'en']`. `defaultLocale` resta `'it'` e
   `prefixDefaultLocale: false`, quindi gli URL italiani non cambiano e l'inglese
   vive sotto `/en/`.
4. Duplica le pagine sotto `src/pages/en/` (o introduci una route dinamica per la
   lingua) e passa la lingua a `d(lingua)` invece di usare `T`.

I contenuti delle ricette restano nella lingua in cui li hai scritti: sono dati
dell'utente, non interfaccia.

---

## Verifiche

L'esito reale di tutte le verifiche, con l'output dei comandi, è in
[`RESULTS.md`](./RESULTS.md). In sintesi:

```bash
npm run build                      # 1. build
npm run check                      # 2. type check
npm run preview &                  # 3. pagine raggiungibili
npm run verifica:pagine
npm test                           # 10. logica
npm run verifica:dipendenze        # 12. dipendenze e domini terzi
npm audit --audit-level=high       # 13. vulnerabilità
npm run verifica:responsive        # 14. nessun overflow a 360/768/1280
npm run verifica:flussi            # 16. flussi funzionali end-to-end
npm run verifica:offline           # 17. tutte le schermate a rete staccata
```

Il tutto gira anche con la base alla radice, per il caso "dominio dedicato":

```bash
BASE_PATH=/ npm run build && BASE_PATH=/ npm run preview
BASE_PATH=/ node scripts/check-pages.mjs --base http://localhost:4321/
```

---

## Limiti noti

- **I dati stanno nel browser del dispositivo.** Cancellare i dati del sito cancella le
  ricette: usa *Impostazioni → Esporta* per tenere una copia. Non c'è sincronizzazione
  tra dispositivi (per progetto: nessun server).
- **L'aggregazione della spesa confronta i nomi normalizzati** (minuscole, accenti,
  spazi): "pomodoro" e "pomodori" restano due voci. Scrivi gli ingredienti sempre nello
  stesso modo, o correggi la lista a mano.
- **Screen Wake Lock non c'è su iOS**: lo schermo può spegnersi durante la cottura. I
  timer restano corretti perché calcolati su timestamp assoluti.
- **Le notifiche di sistema non sono usate**: se l'app è chiusa il bip non suona. Alla
  riapertura il timer è già segnato come scaduto.
- **Unità non convertibili non vengono sommate** (grammi e cucchiai): è voluto, meglio due
  voci che una somma sbagliata.
- **L'ordine automatico degli ingredienti è un'euristica**, non capisce la ricetta: guarda il
  reparto, l'unità e alcune parole chiave. Si applica solo al primo salvataggio; dopo,
  l'ordine è quello che decidi tu nell'editor.
- **Le ricette non hanno foto**: le schede mostrano titolo e caratteristiche. Le foto ci
  sono invece per i vini, dove servono a riconoscere l'etichetta.
- **Le foto dei vini non entrano nell'esportazione**: il file JSON contiene ricette e
  schede dei vini, non i file binari. Cambiando telefono i vini si ritrovano, le loro foto
  no. Le foto stanno in IndexedDB, nello spazio del sito, e si cancellano solo cancellando
  il vino o azzerando i dati.
- **Le note dei piatti di un'idea si vedono solo aprendo il piatto**: è voluto, serve a
  tenere l'elenco corto. Se una nota è importante a colpo d'occhio, mettila nella nota
  generale dell'idea.
- **La cantina parte sempre dall'elenco, mai da una ricerca già fatta**: anche tornando
  indietro da una scheda si rivedono qualche bottiglia a caso. I valori dell'ultima
  ricerca restano compilati nel pop-up (e l'imbuto porta il puntino), ma i vini si
  filtrano solo toccando Cerca. È voluto, ed è il comportamento chiesto.
- **Le bottiglie suggerite sono davvero a caso**: cambiano a ogni apertura della cantina.
  Se cerchi un vino preciso, usa Cerca o Vedi tutti i vini.
- **Il tipo di piatto si legge dai tag, e nient'altro**: non viene indovinato dagli
  ingredienti né dal titolo. Una ricetta senza un tag di famiglia sta in *Altro* finché non
  gliene aggiungi uno. È voluto: così è sempre chiaro perché una ricetta sta dove sta, e si
  sposta cambiando il tag invece di combattere con un indovino.
- **`vegetariano` e `vegano` valgono come *Di verdure***, perché sono i tag che la maggior
  parte delle ricette ha già. Se una ricetta vegetariana è in realtà di uova o formaggi,
  aggiungile il tag `uova` o `formaggi`: è più specifico e vince.
