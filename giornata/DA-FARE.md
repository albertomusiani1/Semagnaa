# Da fare

## 1. Repository suo — serve un tuo passaggio

Giornata deve uscire da questo repository e andare nel suo, così ha il suo
indirizzo e si installa sul telefono. Io non posso crearlo: da questa
sessione GitHub rifiuta la creazione di un repository pubblico.

Tocca a te, è un minuto:

1. Su GitHub: **New repository** → nome **giornata** → **Public** → nessun
   file dentro (niente README, niente .gitignore) → Create.
2. Dimmelo qui. La storia della cartella è già estratta: spingo il codice
   dentro, con tutti i commit.
3. Nel nuovo repository: **Settings → Pages → Source: GitHub Actions**. Il
   workflow è già nel codice (`.github/workflows/deploy.yml`): ricostruisce
   e pubblica a ogni push su `main`.
4. Dopo qualche minuto l'app è su
   `https://albertomusiani1.github.io/giornata/`. Dal telefono la apri con
   Safari o Chrome e scegli **Aggiungi a schermata Home**: da lì in poi è
   un'icona come le altre, funziona offline e i dati restano sul telefono.

Finché non succede, l'app vive qui dentro, in `giornata/`, e si guarda
dall'anteprima o in locale (`npm run dev`).

## 2. Fonti nutrizionali bloccate — serve te

I quattro link che mi hai dato (EFSA, CREA, BBC Food, Altroconsumo) non sono
raggiungibili da questa sessione: la rete dell'ambiente permette solo una
lista di host, e la richiesta di aggiungerli è stata respinta. Calorie,
macronutrienti, valori dei piatti e calendario di frutta e verdura vengono
quindi da conoscenza generale (vedi `docs/alimentazione.md`). Quando i siti
saranno apribili, si correggono in due file soli:
`src/dominio/nutrizione.ts` e `src/dominio/piatti-valori.ts`.

## 3. Da correggere insieme, quando la provi

- **Nomi degli esercizi di mobilità e animal movement**: adesso sono
  segnaposto (*Mobilità 1*, *Movimento 1*). Guarda il video dalla scheda (si
  apre lì dentro) e rinominali con la matita, come li chiami tu.
- **Tempi, riposi e giri**: li ho messi a occhio. Si cambiano dentro l'app,
  esercizio per esercizio; «Rimetti la scheda com'era» annulla tutto.
- **Ricette tue**: quando me le dai, le aggiungo al catalogo (da *Cucina →
  Piatti → Aggiungi* puoi già farlo tu: ingredienti, pasti, valori e la
  spunta «si prepara in anticipo»; la fibra la calcolo io dagli ingredienti).
- **Aspetto e sessione**: l'app adesso è rifatta sul modo di Yazio (anelli,
  carte bianche, barre colorate per i macro) e la sessione di allenamento sul
  modo della Nike (anteprima, conto alla rovescia, timer ad anello, avanzamento
  automatico, riepilogo). Provale sul telefono e dimmi cosa stona.
- **Le kcal della giornata restano sotto l'obiettivo** (circa 2000-2400 su
  3010) perché l'app non decide le porzioni. Se vuoi che ci arrivi, le strade
  sono due: scrivere le quantità nei piatti, oppure lasciare che sia il
  consiglio del bilancio a dirti quanto caricare. Per ora ho tenuto la seconda.
- **Ingredienti per stagione**: il catalogo è una proposta. Tocca a te
  spegnere quello che non mangi, stagione per stagione. I menù si rifanno da
  soli dopo.

## Libri e film

- La dettatura usa il riconoscimento vocale del telefono (Web Speech API). Su
  iPhone, Safari lo ha solo dalla 14.5 in poi e chiede il permesso al microfono
  ogni volta: se non c'è, l'app lo dice e si scrive a mano.
- Le caratteristiche le capisce dalle parole che dici dopo il titolo («Dune
  romanzo fantascienza»): non cerca su internet, perché l'app non chiama
  nessun servizio esterno. Se un giorno vuoi che riconosca il titolo da solo
  serve un catalogo online, e va deciso quale.
- Le soglie di «corto / medio / lungo» (100 e 135 minuti, 250 e 450 pagine) le
  ho messe io: dimmi se le senti diverse.
