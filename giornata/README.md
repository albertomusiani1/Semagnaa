# Giornata

App personale per organizzare la giornata: **cosa mangio, cosa alleno, a cosa penso**.
Funziona offline, si installa dal browser, i dati restano sul telefono. Nessun
account, nessun server, nessuna rete necessaria dopo la prima apertura.

![La home](docs/immagini/oggi.png)

## Cosa fa

Tre sezioni, non cinque.

**Oggi** — la giornata come un filo verticale: colazione, spuntino, pranzo,
merenda, allenamento, cena, e in fondo la cosa a cui pensare. Ogni pasto si
spunta e si può cambiare con una delle alternative. L'allenamento del giorno si
avvia da qui; la spunta **«ho fatto basket»** c'è sempre, qualunque cosa ci sia
in programma, perché la partita capita quando capita.

**Settimana** — i sette giorni insieme, menù e allenamento. Da qui si rigenera
il menù e si entra in **Ingredienti e piatti**.

**Pensieri** — le cose a cui pensare («dove andare a marzo», «regali di
Natale»): elenchi chiusi, che si aprono solo quando servono. Quelle segnate
«può uscire nella home» entrano nel giro del pensiero del giorno, pescato a
caso ma stabile dentro la giornata.

## La dieta, nell'ordine giusto

1. Il catalogo propone **129 ingredienti** con le stagioni in cui ha senso
   mangiarli, e **97 piatti** costruiti su quegli ingredienti.
2. In *Ingredienti e piatti* si toglie quello che non si vuole, stagione per
   stagione (un tocco sulla lettera della stagione, o un gruppo intero in
   blocco). Si possono aggiungere ingredienti e piatti propri.
3. **Solo dopo** nascono i menù: un piatto compare solo se tutti i suoi
   ingredienti sono accesi in quella stagione. Cambiando il catalogo i menù
   vengono rifatti da soli alla prossima apertura.

Nessuna quantità: solo cosa. I menù sono equilibrati, non perfetti —
mai lo stesso piatto due volte nella settimana a pranzo o cena, mai la stessa
famiglia (pesce, carne, vegetale, uova, latticini) due volte nello stesso
giorno, con un tetto a settimana per famiglia. Sono linee guida.

## Gli allenamenti

Quattro schede — **allenamento classico**, **animal movement**, **HIIT**,
**corsa** (solo primavera ed estate) — più il basket del lunedì. Il piano
predefinito è tre allenamenti più il basket; ogni giorno si cambia da
*Settimana*.

La sessione guidata porta avanti un passo alla volta: tempi, riposi, giri, il
link al video dell'esercizio, un bip quando il passo finisce e lo schermo che
resta acceso. Il cronometro lavora su istanti assoluti, quindi se il telefono
si blocca a metà serie al risveglio il conto è giusto.

I nomi degli esercizi, i tempi, i riposi, i giri e i video **si correggono
dentro l'app**: tocca la matita. «Rimetti la scheda com'era» torna
all'originale. I nomi di partenza di mobilità e animal movement sono segnaposto
(*Mobilità 1*, *Movimento 1*): guarda il video e rinominali come li chiami tu.

## Come si usa

L'app è un sito statico. Si apre dal browser del telefono e si aggiunge alla
schermata Home: da lì in poi si comporta come un'app, offline compreso.

I dati stanno in `localStorage` sotto il prefisso `giornata:`. Da
*Impostazioni* si esportano tutti in un file JSON e si rileggono su un altro
telefono.

## Sviluppo

```bash
npm install
npm run dev         # http://localhost:4321
npm test            # 47 test sui moduli di dominio
npm run build       # tsc + vite + lista del precache nel service worker
npm run verifica:flussi   # 24 flussi veri in un browser, zero errori in console
```

Altri controlli: `npm run controlla` (tipi), `npm run verifica:pagine`,
`npm run verifica:dipendenze` (nessuna dipendenza e nessun indirizzo esterno
nella build), `npm run verifica:stato` (lo storage si nomina in un file solo).

### Come è fatta

Vite + Preact + signals, TypeScript in modalità stretta. Due dipendenze in
tutto, nessun font scaricato, nessun CDN, nessuna analitica. Service worker
scritto a mano.

```
src/
  dominio/      moduli puri e testati: stagioni, menù, allenamenti,
                cronometro, pensieri. Niente DOM, niente storage, niente
                stringhe visibili.
  stato/        archivio (l'unico file che nomina localStorage) e negozio
                a segnali.
  schermate/    Oggi, Settimana, Cucina, Allenamento, Sessione, Pensieri,
                Impostazioni.
  componenti/   fascia, barra, pannello, icone.
  i18n/         tutte le parole dell'interfaccia, in un file solo.
```

La regola di casa: la logica che si può provare senza un browser sta in
`src/dominio/` ed è coperta dai test; le schermate non calcolano niente di
importante.

## Licenza

MIT. App a uso personale.
