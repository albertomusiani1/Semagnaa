# Alimentazione: da dove escono i numeri dell'app

> **Nota onesta sulle fonti.** I quattro link che mi hai dato (EFSA *Dietary
> reference values*, CREA *Tabelle di composizione degli alimenti*, BBC Food
> *meal prep recipes*, Altroconsumo *calendario frutta e verdura*) **non sono
> raggiungibili da questa sessione**: la rete del contenitore in cui giro
> permette solo una lista di host (GitHub, registri dei pacchetti e poco
> altro) e ho provato ad aggiungerli, ma la richiesta è stata respinta dal
> servizio degli ambienti. Quello che segue viene quindi da conoscenza
> generale, con gli stessi criteri che usano quelle fonti. Sono linee guida,
> non una prescrizione: quando potremo aprire i siti, correggiamo i numeri
> uno per uno — il codice è fatto apposta per cambiarli in un posto solo
> (`src/dominio/nutrizione.ts` e `src/dominio/piatti-valori.ts`).

## 1. Quante calorie al giorno

L'app non usa un numero fisso: lo calcola dal tuo profilo
(Impostazioni → *Il tuo profilo*).

1. **Metabolismo basale** con la formula di Mifflin-St Jeor:
   `10 × peso(kg) + 6,25 × altezza(cm) − 5 × età` e `+5` se uomo, `−161` se donna.
2. **Fabbisogno** = basale × livello di attività (PAL):

   | Quanto ti muovi | PAL |
   | --- | --- |
   | Poco, lavoro seduto | 1,40 |
   | Normale, due allenamenti | 1,60 |
   | Parecchio: 3-4 allenamenti + basket | 1,75 |
   | Tanto: tutti i giorni o lavoro fisico | 1,90 |

Con il profilo di partenza (uomo, 30 anni, 75 kg, 178 cm, attività alta):
basale **1718 kcal**, fabbisogno **≈ 3010 kcal al giorno**. Cambia un campo e
tutto si ricalcola: non c'è nessun numero scritto a mano da qualche parte.

## 2. Quali macronutrienti, al giorno

L'ordine con cui si dividono le calorie è questo:

1. **Proteine**: dal peso. Predefinito **1,6 g per kg** (con 75 kg → 120 g).
   Il minimo per un adulto sedentario è circa 0,83 g/kg; chi si allena sta
   fra 1,4 e 2,0. È un campo modificabile.
2. **Grassi**: una quota dell'energia, predefinita **30%** (intervallo usuale
   20-35%). Con 3010 kcal → ~100 g.
3. **Carboidrati**: prendono quello che resta (~450 g).
4. **Fibra**: **25 g al giorno**, riferimento per un adulto.

Le kcal non sono mai un numero a sé: si ricavano sempre dai grammi
(4 kcal/g per proteine e carboidrati, 9 per i grassi), così non possono
contraddire i macro.

## 3. E a pasto?

La giornata si divide così (se spegni spuntino o merenda, le quote si
ridistribuiscono sui pasti rimasti):

| Pasto | Quota | Con 3010 kcal |
| --- | --- | --- |
| Colazione | 15% | ~450 kcal |
| Spuntino del mattino | 7,5% | ~225 kcal |
| Pranzo | 35% | ~1050 kcal |
| Merenda | 7,5% | ~225 kcal |
| Cena | 35% | ~1050 kcal |

Questa ripartizione viene dallo schema di dieta che mi hai passato
(colazione 15%, spuntini 7-8% ciascuno, pranzo e cena 35%): pasti principali
pieni e spuntini piccoli, che è anche come mangi tu.

In home la card **Il piatto di oggi** somma i piatti scelti e li confronta
con l'obiettivo, con tolleranza ±15% (sotto / in linea / sopra). Aprendo un
pasto vedi anche quante kcal ci starebbero in quel pasto.

**Attenzione a una cosa vera:** le porzioni non le decide l'app (è una tua
richiesta: "cosa mangiare, non le quantità"). Le stime dei piatti sono su
porzioni normali, quindi una giornata generata arriva intorno a **2100-2300
kcal**: sotto un fabbisogno da 3000. Per questo il bilancio, quando resta
sotto, suggerisce come muoverti (porzione più generosa del piatto
principale, pane, frutta secca, uno yogurt in più) invece di fingere che
torni. Se il fabbisogno reale è più basso, basta correggere attività o peso
nel profilo.

## 4. Più buono che preciso

Dove una combinazione era giusta ma triste (lenticchie e uovo sodo, ceci
lessi, tofu in padella) il piatto è scritto come lo cucineresti davvero:
*lenticchie al curry con latte di cocco*, *ceci al curry e latte di cocco*,
*tempeh scottato con pecorino e carciofi*. Le kcal si spostano di poco e
restano comunque delle stime: meglio un piatto che hai voglia di preparare
che un numero esatto su un piatto che salti.

## 5. Quali alimenti, con che valori, e come combinarli

### I tuoi soliti, già dentro
pasta con i sughi, svizzere vegane, tonno, prosciutto crudo, wasa, pesce
bianco, salmone affumicato, lenticchie. Sono nel catalogo insieme a uova,
pollo, tacchino, bresaola, legumi, tofu/tempeh/seitan, latticini
(ricotta, mozzarella, feta, parmigiano, yogurt greco), cereali
(riso, farro, orzo, cous cous, quinoa, avena, polenta, patate) e i grassi
buoni (olio evo, avocado, frutta secca, semi, olive).

### I valori
Ogni piatto del catalogo (**119 piatti**) porta con sé proteine, carboidrati
e grassi di **una porzione tipica**, in `src/dominio/piatti-valori.ts`. Sono
stime ragionate a partire dalle porzioni (es. 80 g di pasta secca, 150 g di
pesce, 120-150 g di legumi cotti, 30 g di frutta secca), non lette dalle
tabelle CREA: è la parte da ricontrollare per prima quando i siti saranno
accessibili. Ordini di grandezza usati, per 100 g:

| Alimento | P | C | G |
| --- | --- | --- | --- |
| Pasta secca | 12 | 72 | 1,5 |
| Riso / farro secchi | 7-12 | 75 | 1-2 |
| Fiocchi d'avena | 13 | 60 | 7 |
| Pane | 8 | 50 | 1 |
| Petto di pollo / tacchino | 23 | 0 | 2 |
| Pesce bianco | 18 | 0 | 1 |
| Salmone affumicato | 24 | 0 | 9 |
| Tonno al naturale | 25 | 0 | 1 |
| Prosciutto crudo | 27 | 0 | 12 |
| Uova (uno = 55 g) | 13 | 0 | 9 |
| Legumi cotti | 8 | 17 | 1 |
| Tofu | 12 | 2 | 7 |
| Yogurt greco 0% | 10 | 4 | 0 |
| Mozzarella | 19 | 1 | 17 |
| Olio evo | 0 | 0 | 100 |
| Frutta secca | 20 | 8 | 55 |
| Verdura (media) | 2 | 5 | 0 |
| Frutta (media) | 1 | 12 | 0 |

### Come si combinano
Lo schema di ogni pasto è sempre lo stesso, ed è quello che segue il
generatore:

- **una fonte proteica** (pesce, carne magra, uova, legumi, tofu, latticini);
- **un carboidrato** (pasta, riso, farro, pane, patate, avena);
- **verdura** a pranzo e a cena, **frutta** a colazione e negli spuntini;
- **un grasso buono** per chiudere (olio a crudo, frutta secca, avocado).

Regole già nel codice (`src/dominio/menu.ts`):

- **ogni piatto di pranzo e cena ha una fonte proteica e una verdura**
  (verificato da un test: niente «pasta ai funghi» e basta);
- **nello stesso giorno un ingrediente non torna due volte**, nemmeno fra
  pranzo e cena — fanno eccezione olio, aglio, cipolla, erbe, passata e pane,
  altrimenti il catalogo si svuoterebbe;
- mai lo stesso piatto principale due volte in settimana, mai due volte la
  stessa famiglia nello stesso giorno, tetti settimanali per famiglia
  (pesce 5, carne 4, uova 3, latticini 4);
- a parità di varietà si sceglie il piatto più vicino alle **calorie e alle
  proteine** di quel pasto.

### Fibra
Ogni ingrediente ha una stima di fibra per porzione
(`src/dominio/fibra.ts`) e la fibra di un piatto è la somma dei suoi
ingredienti: non si scrive a mano, così non può contraddire la ricetta. Le
giornate generate stanno fra **27 e 49 g**, sopra i 25 g di riferimento. La
fibra è la quarta barra del bilancio, in Settimana.

### Meal prep
**43 piatti su 119** sono segnati come *si prepara in anticipo* (overnight
oats, budino di semi, barrette d'avena, pasta al forno, chili, curry di ceci,
zuppe, polpette, teglie di verdure, muffin-frittata…). In *Settimana* c'è la
sezione **Da preparare in anticipo** con i giorni in cui tornano: è la lista
della domenica.

## 6. Stagionalità di frutta e verdura

Le stagioni degli ingredienti seguono il calendario italiano (quello che
pubblica anche Altroconsumo mese per mese), riportato sulle quattro stagioni
dell'app:

- **Primavera**: asparagi, fave, carciofi, piselli, ravanelli, cipollotto,
  spinaci, bietole, fragole, nespole, prime ciliegie, ultime arance.
- **Estate**: zucchine, melanzane, peperoni, pomodori, cetrioli, fagiolini,
  mais, albicocche, pesche, susine, melone, anguria, ciliegie, frutti di bosco.
- **Autunno**: zucca, funghi, broccoli, cavolfiore, cavolo nero, verza,
  finocchi, radicchio, porri, uva, cachi, melagrana, castagne, fichi, kiwi.
- **Inverno**: cime di rapa, catalogna, cavoli, zucca, porri, arance,
  mandarini, pompelmo, kiwi, mele, pere.

Un piatto compare in una stagione **solo se tutti i suoi ingredienti sono
attivi in quella stagione**: è il percorso che avevi chiesto (prima il
catalogo, poi tu togli, poi nascono i menù). Da *Dieta → Ingredienti* puoi
spegnere un ingrediente in una stagione o del tutto, e i menù si rigenerano.

## 7. Sostituzioni

Resta tutto com'era chiesto: ogni pasto propone un piatto e fino a **4
alternative** già pronte (con le kcal accanto), e in *Cucina* puoi escludere
un piatto, modificarne gli ingredienti o aggiungerne di tuoi con i relativi
valori. Spegnere un ingrediente agisce *dentro* i piatti: sparisce ogni
piatto che lo usa, in quella stagione.
