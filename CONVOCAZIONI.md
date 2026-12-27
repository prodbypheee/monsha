# Convocazioni — cosa fare per accenderle

La prima tab dentro l'area riservata. Il capitano segna i giorni di
allenamento, ai giocatori arriva una notifica sul telefono con due
bottoni — presente o assente — e alle 20:00 il capitano riceve per
mail l'elenco di chi c'è.

Il codice è nel repository. Perché funzioni tutto servono tre
variabili nuove su Netlify: senza, la tab si usa lo stesso dal sito,
ma non parte nessuna notifica e non arriva nessuna mail.

## 1. Le chiavi delle notifiche

Netlify → **Site configuration → Environment variables**.

| Nome | Valore |
|---|---|
| `VAPID_PUBLIC_KEY` | la metà pubblica della coppia |
| `VAPID_PRIVATE_KEY` | la metà segreta |
| `VAPID_SUBJECT` | `mailto:` con un tuo indirizzo |

La coppia si genera una volta sola, in un terminale dentro la cartella
del sito:

```bash
npm run chiavi-push
```

Sono le chiavi che firmano le notifiche: dicono a Google e ad Apple
che l'avviso arriva davvero dal tuo sito. Se le cambi, tutti i
dispositivi già iscritti smettono di ricevere e devono ripremere
"Attiva le notifiche".

`VAPID_SUBJECT` è solo un recapito che i servizi di notifica usano per
avvisarti se qualcosa va storto: va bene `mailto:tuoindirizzo@…`.

## 2. La mail del riepilogo

Su [EmailJS](https://dashboard.emailjs.com) serve un **secondo
template**, oltre a quello delle richieste di accesso. Nel campo
destinatario metti `{{to_email}}`: i destinatari sono più d'uno e
cambiano, quindi non può essere un indirizzo fisso.

**Nel corpo del messaggio** metti una riga sola, con **tre** graffe:

```
{{{corpo}}}
```

Tre e non due: due graffe scrivono l'HTML come testo, tre lo inseriscono
davvero. Tutta la grafica — testata, numeri, facce dei giocatori, bottone
— la costruisce il server in `netlify/lib/mail-riepilogo.mjs`, quindi si
modifica nel codice e non a mano dentro un campo di EmailJS.

Se lasci il vecchio corpo a testo non si rompe niente: le variabili qui
sotto ci sono ancora e la mail arriva, solo senza grafica.

Variabili disponibili nel template:

```
{{{corpo}}}        la mail intera, gia impaginata (TRE graffe)
{{to_email}}       a chi sta arrivando (mettila nel campo "To")
{{capitano}}       l'ID di gioco di chi la riceve
{{allenamento}}    "Giovedì 4 settembre"
{{data}}           2026-09-04
{{riassunto}}      "9 presenti · 2 assenti · 3 senza risposta"
{{n_presenti}}     {{n_assenti}}     {{n_muti}}
{{presenti}}       elenco di ID separati da virgola
{{assenti}}        idem
{{non_risposto}}   idem
{{panel_url}}      link diretto a quella giornata sul sito
```

Poi aggiungi su Netlify:

| Nome | Valore |
|---|---|
| `EMAILJS_TEMPLATE_CONVOCAZIONI` | l'ID del template appena creato |
| `EMAIL_RIEPILOGO` | gli indirizzi che ricevono il riepilogo, separati da virgola |

Le altre quattro variabili di EmailJS sono già impostate: sono le
stesse dell'avviso per le nuove richieste di accesso.

### Perché gli indirizzi stanno in una variabile e non nel codice

Questo repository è **pubblico**. Un indirizzo scritto in un file
finisce indicizzato dai motori di ricerca e resta nella cronologia git
per sempre — non lo si toglie più nemmeno cancellandolo, se non
riscrivendo tutta la storia del repository. I raccoglitori di spam
leggono esattamente questo. In una variabile d'ambiente invece gli
indirizzi non escono dal pannello Netlify, e si cambiano in dieci
secondi senza fare un commit.

Se `EMAIL_RIEPILOGO` non c'è, il riepilogo torna ad andare agli account
con incarico di capitano o amministrazione e all'amministratore: meglio
mandarlo a chi sta già dentro che non mandarlo affatto.

Gli indirizzi si separano con virgole, spazi o a capo; i doppioni e le
righe che non sono indirizzi vengono ignorati. Quando un indirizzo
corrisponde anche a un account del sito, nella mail `{{capitano}}`
riporta il suo ID di gioco; per gli altri resta vuoto.

Il piano gratuito di EmailJS regge circa 200 mail al mese in tutto.
Con tre allenamenti a settimana e due o tre destinatari siamo intorno
alle quaranta: c'è margine, ma è bene saperlo prima di aggiungere
altre mail automatiche.

## 3. Gli incarichi

Sono una cosa diversa dall'essere amministratore. `admin` comanda
sugli **accessi**; l'incarico dice cosa uno fa negli **allenamenti**.

| Incarico | Cosa può fare |
|---|---|
| Giocatore | risponde presente o assente, vede chi ha risposto |
| Capitano | in più sceglie i giorni di allenamento |
| Amministrazione | esattamente come il capitano |

Si assegnano dal pannello **Gestione**, dal menu accanto a ogni membro
approvato. Chi si registra nasce giocatore, amministratore compreso: se
vuoi essere anche capitano devi assegnartelo, ed è voluto — comandare
sugli accessi non vuol dire essere il capitano.

L'amministratore può sempre fissare gli allenamenti anche senza
incarico, altrimenti un capitano sparito lascerebbe la squadra ferma.

## 4. Come funziona la giornata

1. Il capitano apre **Convocazioni** e tocca i giorni sul calendario:
   questa settimana e le quattro successive. Salva.
2. Nei giorni segnati arrivano tre avvisi a tutti i membri approvati,
   capitano compreso: **alle 8:30** il buongiorno (oggi c’è
   allenamento, tocca qui e segna se ci sei), **alle 14:00** il secondo
   avviso, **alle 18:00** l’ultima chiamata.
3. Chi non risponde lo si va a cercare **uno alla volta**: in fondo
   alla tab, chi convoca trova l'elenco di chi non ha ancora detto
   niente e un bottone per persona. Accanto al bottone c’è da quanto
   l’hai già chiamata.
3bis. Se qualcuno ha premuto il bottone sbagliato, o ha detto a voce
   che non viene più, chi convoca può **togliere la sua risposta**: la ✕
   sopra la sua faccia nell’elenco. Non è «segnalo assente» — quella
   persona torna a non aver detto niente, e quindi torna fra quelli da
   sollecitare. Se era in campo, esce.
3ter. Se qualcuno si è scordato di rispondere, chi convoca **segna al
   posto suo**: in fondo alla tab c’è tutta la squadra con presente e
   assente accanto a ogni nome. La risposta resta firmata — nell’elenco
   compare «segnato da» e l’ID di chi l’ha messa, e lo vede anche il
   giocatore — e se poi quel giocatore risponde da solo vale la sua.
   Ritoccare il bottone già acceso toglie la risposta, come la ✕.
4. **Alle 20:00** parte la mail del riepilogo a capitano,
   amministrazione e amministratore.

C'era anche un richiamo automatico alle 17:00 a tutta la squadra: non
c'è più. Una notifica che arriva a venti telefoni si ignora, e a
diciotto di quei venti arrivava per niente perché avevano già
risposto. Il colpetto sulla spalla di una persona vera funziona meglio,
e chi ha già risposto non lo riceve affatto.

Gli orari sono ora italiana e restano giusti anche col cambio dell'ora
legale: l'orologio a ogni giro guarda che ore sono
a Roma, invece di fidarsi di un orario fisso in UTC che sbaglierebbe di
un'ora per metà anno.

### Perché l’orologio lo sveglia GitHub e non Netlify

Netlify ha due funzioni programmate registrate — chiamandole da fuori
rispondono **403**, che è la prova che le conosce — e **non le chiama
mai**. Il 3 settembre 2026 il segno di passaggio diceva «MAI»: non una
volta, da quando esiste.

Quindi la sveglia arriva da fuori. Un’azione programmata su GitHub
bussa a `POST /api/orologio/batti`; il sito guarda che ore sono a Roma
e decide se c’è da mandare qualcosa. Tutta l’intelligenza resta sul
server: su GitHub c’è solo il dito che suona il campanello.

**GitHub non è puntuale, e si spegne da solo.** Chiesto un giro ogni
mezz’ora, ne fa uno ogni quattro o cinque ore; e le azioni programmate
dei repository fermi da sessanta giorni le disattiva. Il 13 novembre
2026 è successo, e per sei settimane non è arrivata una notifica. Tre
rimedi:

- **ogni avviso ha una finestra larga** (8:30–13, 14–18, 18–20, 20–24)
  invece di mezz’ora: se la sveglia tarda l’avviso arriva tardi, non mai,
  e scade comunque quando parte il successivo;
- **la sveglia sa aspettare**: il sito le risponde fra quanti secondi c’è
  il prossimo avviso e, se manca meno di quattro ore, l’azione resta lì e
  ribussa al minuto giusto. Nei giorni senza allenamento finisce subito;
- **si riaccende da sola** a ogni giro. Se un giorno risultasse spenta lo
  stesso: GitHub → Actions → Orologio → *Enable workflow*. GitHub non
  garantisce che basti, quindi il sito controlla: se la sveglia non bussa
  da più di un giorno, l’amministratore trova un riquadro «Notifiche
  ferme» in cima all’area riservata, con il collegamento per riaccenderla.

**Il telefono si riconsegna.** A ogni ingresso nell’area la pagina
ridice al server la sottoscrizione del dispositivo, e se è sparita ne fa
una nuova: prima il sito poteva dire «attive» mentre il server quel
telefono non lo aveva più. Chi le ha spente dal bottone resta spento.

### Chi si convoca

Tutti gli approvati **meno le leggende**: chi in `monsha/rosa.json` sta
nel reparto `icons`, o nell’elenco `fuori_rosa` (chi non ha più una
scheda ma ha ancora un account). Non compaiono fra presenti e assenti,
nella formazione, nel riepilogo, e non ricevono gli avvisi degli
allenamenti; gli annunci sì. La regola è in `netlify/lib/rosa.mjs`.

**Serve una cosa sola, una volta:** inventare una frase lunga a caso e
metterla in due posti con lo stesso valore —
`OROLOGIO_SEGRETO` fra le variabili d’ambiente di Netlify, e
`OROLOGIO_SEGRETO` fra i *secrets* del repository su GitHub. Senza,
l’azione fallisce con un messaggio chiaro invece di bussare a vuoto.

Sotto c’è una seconda rete che non chiede nessuna configurazione: **chi
apre l’area riservata dà una spinta all’orologio** senza accorgersene.
Non è affidabile — se alle 8:30 nessuno apre il sito, nessuno lo
sveglia — ma copre il momento in cui l’app la aprono tutti, la sera.

Chiamarlo cento volte non fa cento notifiche: il segno di spunta contro
il doppio invio è per giornata e per fascia, e fuori dagli orari giusti
non fa niente comunque.

Le due funzioni programmate di Netlify restano al loro posto: se un
giorno cominciassero a girare non farebbero danno, troverebbero già
fatto.

### Perché gli orologi sono due file

Un colpo ogni mezz'ora si scriverebbe naturalmente con una funzione
sola e `'0,30 * * * *'`. **Netlify quell'espressione non la onora**: dal
29 agosto al 3 settembre la funzione non è stata chiamata nemmeno una
volta, e non è arrivata più una notifica. Nessun errore, nessun log:
solo silenzio, che è il modo peggiore in cui una cosa può rompersi.

Ora sono **due funzioni programmate** — `'0 * * * *'` e `'30 * * * *'`
— che chiamano lo stesso codice in `netlify/lib/orologio.mjs`. Due
espressioni a valore singolo sono la stessa forma di quella che
funzionava prima e non chiedono niente al parser. Che capitino nello
stesso minuto non è un problema: il segno di spunta contro il doppio
invio è per giornata e per fascia, quindi la seconda trova già fatto e
se ne va.

E a ogni giro, anche quando non c'è niente da fare, l'orologio lascia
un segno di passaggio. È la cosa che è mancata per cinque giorni:
senza, «non è arrivata la notifica» è indistinguibile da «non era
giorno di allenamento». Si legge dal bottone **«Perché non è
arrivata?»** nel pannello prove.

### A che ora arrivi

Chi dice **Presente** dice anche a che ora, con un orologino sotto i due
bottoni: parte dalle **21:30**, che è l'ora in cui si comincia, e le due
freccette lo spostano di mezz'ora alla volta fino alle **23:30**. Sotto
le 21:30 non si scende — non esiste un arrivo prima dell'inizio, e la
freccia che scende resta spenta finché non si è saliti. Chi non tocca
niente ha già risposto bene.

L'ora si può cambiare anche dopo: toccando una freccia quando si è già
segnati presenti, la nuova ora viene registrata subito, senza dover
ripremere Presente. Rispondendo dai bottoni dentro la notifica, dove un
orologio non ci sta, vale quella di partenza.

A un assente l'ora non si chiede, e nell'elenco della giornata compare
solo sotto chi c'è: «assente alle 21:30» non vorrebbe dire niente.

I due capi e i passi di mezz'ora li fa rispettare il **server**: le
frecce del sito sono comodità, non regola. Quel che arriva fuori dai
capi viene riportato dentro invece di essere rifiutato — una risposta
con l'ora storta resta una risposta, e perderla per colpa di un numero
sarebbe il modo peggiore di trattarla.

### Sollecitare chi non risponde

In fondo alla tab **Convocazioni**, e solo per chi può convocare
(capitano, amministrazione, admin): l'elenco di chi non ha ancora
segnato niente per la giornata aperta, con la faccia, il nome e un
bottone **Sollecita** per ciascuno. Chi ha già risposto non compare;
se hanno risposto tutti la scheda lo dice e basta.

Premendo il bottone parte una notifica a quella persona sola, con
dentro il nome di chi la sta cercando — un promemoria automatico si
ignora, una persona che ti aspetta no. Su Android la notifica porta
con sé i due bottoni Presente e Assente.

**La pausa chiede, non vieta.** C’era un divieto secco di un quarto
d’ora, e il bottone si spegneva con sopra «fra 12 min». Serviva a non
tempestare di notifiche chi non aveva ancora risposto, ma frenava
anche quando serviva ripremere davvero: la prima notifica non arriva
perché il telefono è scarico, e chi convoca si trova davanti un
bottone spento e nessun modo di insistere.

Adesso il bottone resta acceso, dice **«Di nuovo»**, e accanto c’è da
quanto: «3 min fa». Se sono passati meno di quindici minuti il server
risponde di no una volta, il sito lo chiede — «Hai già chiamato Tizio
3 minuti fa. Gli faccio suonare di nuovo il telefono?» — e chi preme
decide. Un sì, e la stessa richiesta riparte con un insisti.

Può bastare una domanda perché dall'altra parte **non c'è un
automatismo**: c'è una persona che sceglie un nome e preme. Chi preme
due volte di fila sa cosa sta facendo, e se esagera è un problema fra
lui e la persona che ha davanti, non fra loro e il sito.

Il conto lo tiene il **server**, che è l'unico orologio di cui fidarsi
quando dall'altra parte c'è un telefono col fuso di chissà dove. E il
server rifiuta lo stesso, comunque arrivi la richiesta, di sollecitare
per un giorno senza allenamento, per una giornata ormai chiusa, o una
persona che nel frattempo ha risposto.

Se quella persona non ha acceso le notifiche non parte niente, e lo si
dice apertamente invece di far finta: in quel caso non si segna nemmeno
il sollecito, perché scrivere «chiamato adesso» di una notifica che non
è mai suonata manderebbe il capitano a credere di aver fatto una cosa
che non ha fatto.

### Rispondere in anticipo

In cima all'area riservata, appena c'è un allenamento in calendario,
compare la scheda con **PRESENTE** e **ASSENTE**. Le frecce ‹ › scorrono
tutti i giorni programmati: non serve aspettare il giorno stesso, si può
rispondere per giovedì già di lunedì. Si aprono su oggi se oggi si
allena, altrimenti sul primo che viene, e si fermano ai due capi invece
di girare in tondo.

### Chi c'è stato

Sotto le convocazioni, e **solo per chi può convocare**, la classifica
degli ultimi sette giorni: quante presenze su quanti allenamenti, con
sotto le assenze e i silenzi tenuti distinti — chi ha detto «non ci
sono» ha fatto la sua parte, chi non ha risposto no.

La finestra scorre da sola: sono sempre oggi e i sei giorni prima. Se in
quella settimana non si è tenuto nessun allenamento la scheda **non
compare affatto**: «0 su 0» non è un'informazione, è un riquadro vuoto
che sembra un guasto.

Perché funzioni, i giorni passati restano nell'archivio invece di essere
cancellati a ogni salvataggio del calendario, come succedeva prima:
senza quella storia non si può dire chi c'è stato. Se ne tengono sei
mesi.

### Le due prove, solo per l'amministratore

In fondo alla scheda Notifiche, e visibili **solo all'amministratore**,
ci sono due bottoni:

| Bottone | Cosa fa |
|---|---|
| **Notifica di prova a tutti** | manda subito una notifica a tutti i membri che le hanno accese. Dice a chiare lettere che è una prova, e chiede conferma prima di partire. |
| **Manda il riepilogo adesso** | spedisce la stessa identica mail delle 20:00, agli stessi indirizzi, senza aspettare. |

Servono perché altrimenti, per sapere se qualcosa funziona, bisogna
aspettare le 14:00 di un giorno di allenamento: un tentativo ogni
ventiquattr'ore, e al buio.

Sono riservati all'amministratore perché raggiungono persone vere: uno
fa vibrare i telefoni di tutta la squadra, l'altro spedisce mail e
consuma il piano gratuito di EmailJS.

Si può rispondere anche senza notifica, dal sito, e si può cambiare
idea fino a mezzanotte — anzi, fino alle sei del mattino dopo, perché
una notifica delle 14:00 toccata a mezzanotte e mezza è comunque una
risposta sincera.

## 4-bis. La formazione

Una tab a parte dentro l'area riservata, con un campo visto dall'alto e
il **3-1-4-2**: portiere, tre centrali, un mediano, due esterni e due
centrali di centrocampo, due punte. Le formazioni salvate col 3-4-1-2 di
prima si leggono lo stesso: il trequartista passa nella casella del
mediano.

**La compila chi può convocare** — capitano, amministrazione,
amministratore. Tutti gli altri la vedono e basta: le caselle non si
toccano e i bottoni non ci sono proprio.

### Solo oggi, e fino a tre partite

La formazione è **sempre e solo quella di oggi**. Prima si potevano
preparare anche i giorni successivi, e non serviva a nessuno: chi c'è lo
si sa la sera stessa, e un campo riempito tre giorni prima era lavoro
buttato. Se oggi non si allena, la tab lo dice e basta.

In compenso una serata sono più partite, e ognuna vuole la sua: ci sono
**tre formazioni**, «Partita 1 / 2 / 3», indipendenti fra loro. Cambiare
undici caselle fra un fischio e l'altro, e perdere quella di prima, non è
un modo di lavorare.

**Durano quanto la serata.** Non c'è nessuna scadenza da far scattare: la
chiave dell'archivio comincia con la data, quindi al prossimo allenamento
sono tre caselle nuove e vuote.

Chi segna assente esce **da tutte e tre**, non solo da quella aperta:
lasciarlo schierato nella seconda perché il capitano stava guardando la
prima sarebbe proprio il buco che quella pulizia esiste per chiudere. E
cambiare partita con del lavoro non salvato lo chiede prima, invece di
farlo scoprire dopo.

### I provinanti

Chi viene a fare una prova non ha un account, non riceve notifiche e
non segna presente: c’è perché il capitano lo ha invitato. Fino a ieri
non si poteva schierare.

Ora nella tab **Formazione** c’è **Aggiungi provinante** — per chi può
convocare, cioè capitano, amministrazione e admin. Si scrive un ID e si
sceglie un ruolo, e da quel momento è in panchina come tutti gli altri.

Il ruolo non è una scritta: da lì si ricava il reparto, quindi un
portiere in prova compare **fra i consigliati della porta** e non
sotto «da altri reparti». Ed è il motivo per cui lo si chiede.

I ruoli possono essere **due**, e sono gli stessi sette del modulo
pubblico, parola per parola. Chi ne ha due compare fra i consigliati di
**entrambi** i reparti.

#### Dalla candidatura al campo, con un bottone

Nel pannello **Gestione**, su ogni candidatura, c’è **Metti in
formazione**: prende l’ID e i ruoli da lì e lo mette in panchina, senza
ricopiare niente a mano.

È il motivo per cui i due elenchi di ruoli devono combaciare: se il
modulo pubblico dicesse «Esterno sinistro» e il provino solo «Esterno»,
quel bottone dovrebbe indovinare. Una prova verifica che i sette nomi
restino identici.

Dopo averlo premuto il bottone resta lì spento con scritto **è in
panchina**: premerlo due volte risponderebbe «quell’ID è già in campo»,
che è un errore per una cosa che invece era andata bene.

In campo e in panchina porta scritto **in prova**: guardando l’undici si
deve capire subito chi è della squadra e chi sta facendo un provino.

**Resta finché non lo si toglie.** Prima spariva da solo dopo due
giorni, e sembrava comodo: nessuna lista da pulire. Nella pratica
voleva dire che uno provato di giovedì non c’era più il martedì — e i
provini si guardano su più serate, non su una. Quando ha finito lo dice
il capitano, non un contatore.

Si toglie dalla ✕ accanto al nome — e se era in campo, esce: la regola
«in campo va solo chi c’è» vale anche per chi non c’è più perché lo
abbiamo cancellato noi.

Due nomi uguali non si accettano: in campo sarebbero indistinguibili e
la formazione li tratterebbe come una sola persona.

Di quella persona si tiene **solo un nome e un reparto**: niente email,
niente telefono, niente di personale.

### Chi arriva tardi

Accanto alla faccia, in campo e in panchina, compare l'ora di chi arriva
**dopo le 21:30** — 21:30 escluse. L'ora di tutti gli altri non è una
notizia, e scriverla accanto a undici facce su undici sarebbe rumore.
Sopra il campo c'è anche la frase per esteso, perché prima di schierare
la cosa da sapere è chi manca all'inizio.

Due regole, e sono di natura diversa:

- **In campo va solo chi ha segnato presente** quel giorno, e vale in
  ogni momento, non solo quando si schiera. Chi segna assente dopo
  essere stato messo in campo **esce dalle caselle da solo**; e in
  lettura la formazione viene comunque filtrata contro i presenti di
  quel giorno, così un assente non può comparire nemmeno se
  nell'archivio fosse rimasto scritto. L'altra metà della regola viene
  da sé: la panchina è «i presenti meno quelli in campo», quindi chi è
  presente sta sempre da una delle due parti e non sparisce mai.
- **Ogni casella suggerisce un reparto, ma non lo impone.** Il sito
  propone per primi quelli del ruolo giusto e mette gli altri sotto
  una riga che lo dice; **si mette comunque chiunque ovunque**. Un
  centrocampista in difesa o il portiere in punta sono cose che
  succedono, e chi allena sa perché: un server che glielo impedisse
  pretenderebbe di capire di calcio più di lui.

#### Due tocchi: chi, e dove

**Si tocca chi, si tocca dove.**

- Un giocatore in **panchina** → lo si ha in mano; poi una casella per
  metterlo lì, o il bottone **In campo** per la prima libera del suo
  reparto.
- Un giocatore **in campo** → lo si ha in mano; poi un’altra casella
  per scambiare i due, la panchina o **Togli dal campo** per farlo
  uscire.
- Una casella **vuota** senza nessuno in mano → si apre la lista di chi
  ci si può mettere, come prima.
- Toccarlo di nuovo, **Annulla** o **Esc** → lo si rimette giù.

Fra un tocco e l’altro, in fondo allo schermo, c’è una barra che dice
chi si ha in mano: fissa e non dentro il riquadro, perché si sceglie
guardando la panchina e si mette guardando il campo, e fra i due c’è
uno scorrimento.

Prima si trascinava. Funzionava, ma male: il drag&drop nativo sul
telefono non esiste, e quello finto — pointer events, un fantasma che
segue il dito, `elementFromPoint` all’arrivo — chiedeva al pollice di
tenere premuto e mirare a un cerchio di sessanta pixel mentre la pagina
sotto voleva scorrere. Peggio: per prendere qualcuno bisognava
**impedire lo scorrimento** proprio dove le dita lo cercano.

Due tocchi costano mezzo secondo in più e sono molto più difficili da
sbagliare. E funzionano identici da tastiera, perché sono click su
bottoni veri — il trascinamento non era usabile in nessun modo senza un
puntatore.

Gli **Icons** non compaiono fra i consigliati di nessuna casella, ma se
hanno segnato presente si possono schierare come tutti gli altri.

Chi ha segnato presente ma non è nella rosa del sito non ha un reparto,
e in quel caso lo si può mettere ovunque: non poterlo schierare
sarebbe peggio che schierarlo nel posto sbagliato.

Il campo è disegnato in SVG, non è un'immagine: resta nitido a ogni
dimensione, non pesa niente e prende i colori del tema. Le posizioni
delle undici caselle stanno in un elenco solo, `CASELLE`, usato sia dal
disegno sia dai controlli del server — così non possono disallinearsi.

## 4-ter. Gli annunci

Una bacheca dentro l'area riservata, e qui **non comanda nessuno**:
scrivono tutti i membri approvati, giocatori compresi. A ogni annuncio
parte una notifica con **chi ha scritto nel titolo e il testo nel
corpo**, così si legge dalla schermata bloccata senza aprire niente.

Ognuno cancella i propri annunci; l'amministratore può cancellare anche
quelli degli altri, ed è la sua unica prerogativa qui.

**Un annuncio al minuto a testa**, e il freno sta sul server, non nel
sito. Qui chiunque può far vibrare venti telefoni: senza un limite
basta una persona annoiata per far spegnere le notifiche a tutta la
squadra — e con quelle se ne vanno anche le convocazioni. Un minuto non
dà fastidio a chi ha davvero qualcosa da dire e rende impossibile il
tormento. Massimo 500 caratteri.

La notifica porta a `?tab=annunci`, che apre direttamente la bacheca.
Gli annunci vivono in `annunci/<chiave>` nello stesso store, uno per
annuncio: se due persone scrivono nello stesso momento su un unico
documento, una delle due sparisce.

## 5. La notifica: si tocca e si apre l'app

**La notifica non ha bottoni.** Si tocca, si apre il sito già sulla
giornata giusta, e si risponde lì — dove i due bottoni sono grandi e
lontani fra loro. Su iPhone è sempre stato così, perché Safari i
bottoni dentro le notifiche non li ha mai mostrati; adesso vale anche
su Android.

### Perché sono stati tolti

C'erano, e su Android funzionavano: si toccava «Presente» e la risposta
partiva senza aprire niente. Poi è arrivata una segnalazione — *premo
presente e mi segna assente* — e si è ripetuta **tre volte su tre**.

La traccia (§ più sotto) ha detto ogni volta la stessa cosa: **una
richiesta sola**, dalla notifica giusta, con tutti e due i bottoni
addosso e nell'ordine giusto, e l'azione riferita dal browser era **la
seconda**.

Da dentro un service worker **non si vede quale bottone venga toccato**,
e non si vedrà mai. Quindi ogni rimedio era una scommessa su quale
fosse il pezzo rotto:

| tentativo | scommessa | esito |
| --- | --- | --- |
| etichette `✅ Ci sono` / `❌ Non ci sono` | «PRESENTE e ASSENTE si somigliano» | risultato uguale |
| tolto il bottone dalla conferma | «il secondo tocco finisce lì» | risultato uguale |
| ordine invertito | «sbaglia posizione» | ritirato: mai arrivato su quel telefono |

Tre scommesse, tre volte lo stesso finale. Allora si toglie la
scommessa invece di rilanciare: **senza bottoni non esiste più nessun
gesto — né umano né del sistema — che possa registrare una risposta che
nessuno ha voluto dare.** Il tocco fa una cosa sola, e la fa sotto gli
occhi di chi lo dà.

Il codice che risponde all'azione resta al suo posto, e con lui la
traccia: il giorno che i bottoni tornassero, tornerebbe anche il modo
di sapere cosa hanno fatto.

**Su iPhone**, per ricevere qualsiasi notifica il sito deve stare nella
schermata Home: Condividi → «Aggiungi alla schermata Home», poi si
riapre da lì. Senza, iOS non consegna niente. La scheda delle notifiche
lo spiega da sola a chi apre da iPhone.

### Il service worker si aggiorna da solo

Una correzione ai bottoni non serve a niente se sul telefono continua a
girare la versione di ieri. Ed è successo: per un'ora intera abbiamo
guardato le prove di un telefono che aveva ancora addosso il codice di
prima, e ogni ragionamento su «adesso dovrebbe funzionare» era campato
per aria. Si riconosceva da un dettaglio nelle foto — quella conferma
aveva ancora un bottone che era già stato rimosso.

Il file non è in cache — glielo dice `netlify.toml` — ma **nessuno
chiedeva mai al browser di andare a rileggerlo**. Adesso il sito lo
chiede a ogni apertura: `registration.update()` è silenzioso, non
chiede permessi, e se non c'è niente di nuovo non fa niente.
`skipWaiting` e `clients.claim`, dentro il service worker, fanno il
resto: la versione nuova entra in servizio subito invece di aspettare
che si chiudano tutte le schede.

### La conferma dice quel che ha scritto il server

Dopo aver premuto arriva una seconda notifica: «Segnato presente —
arrivi alle 21:30», o «Segnato assente».

Quel titolo **lo detta la risposta del server**, non il bottone
premuto. Prima ripeteva l'azione, e quindi non poteva contraddire
nessuno: se dall'altra parte fosse finita una cosa diversa, avrebbe
detto lo stesso che era andato tutto bene. Una conferma che non può
sbagliare è un'eco. Adesso, se i due non combaciano, si vede sul
telefono nel momento esatto in cui succede.

Se il server rifiuta — sessione scaduta, giornata chiusa, rete assente
— **non compare nessuna conferma**: si apre il sito, dove la persona
vede cosa è successo. Dire «segnato presente» quando non è stato
segnato niente è il modo più sicuro di ritrovarsi con una squadra in
meno.

### Nemmeno la conferma ha bottoni

Per mezza giornata ne ha avuto uno: l’opposto di quel che era stato
registrato, per riparare in un tocco. Idea giusta, posto sbagliato.

Su Android la conferma compare come striscia in cima, cioè **esattamente
dove il dito ha appena premuto**, un istante dopo averlo fatto. Un
secondo tocco — uno di quelli che partono da soli quando il primo
sembra non aver fatto niente — finiva sul contrario e capovolgeva la
risposta appena data.

Un rimedio che può causare la cosa da cui ripara è peggio del danno.

La correzione resta, per la via lunga: si tocca la conferma, si apre il
sito sulla giornata giusta. Una prova tiene fermo che la conferma non
abbia bottoni, così non tornano per distrazione.

### Da dove è arrivata la risposta

Ogni risposta salvata porta con sé un campo `da`: `notifica` se nata
dai bottoni dentro la notifica, `app` se dal sito.

Non cambia niente di come funziona. Serve a poterlo guardare dopo: chi
risponde da un telefono non ha modo di mostrare cosa è partito, e senza
questa riga una segnalazione come «ho premuto presente e mi segna
assente» si può solo provare a indovinare.

### La campanella nell’elenco

Chi convoca vede una 🔔 accanto a chi ha risposto **dai bottoni della
notifica**. Risponde a una domanda sola, e senza chiedere niente a
nessuno: quella risposta l’ha scritta la notifica o il sito? Chi
risponde da un telefono non ha modo di far vedere cosa è partito, e
finora l’unico modo di saperlo era fidarsi del racconto.

Sulle risposte scritte prima che il campo esistesse non compare: di
quelle non lo sappiamo, e inventarlo sarebbe peggio che non dirlo.

### La traccia: cosa aveva visto il service worker

Quando la risposta arriva dai bottoni della notifica, il service
worker manda anche **quel che aveva sotto gli occhi**: l’azione che il
browser dice sia stata premuta, l’etichetta della notifica, e **i
bottoni che quella notifica aveva davvero addosso**, uno per uno.

Si legge dal pannello dell’amministratore, in fondo a **«Perché non è
arrivata?»**:

```
Risposte arrivate oggi dalla notifica:
  18:04:12  RageeVII → assente   (prima: presente da notifica)
        azione premuta: assente
        bottoni sulla notifica: presente·✅ Ci sono   assente·❌ Non ci sono
        etichetta: convocazione-2026-09-07
```

Serve a una segnalazione che senza questo non si chiude: *premo
presente e mi segna assente, sempre*. Da dentro il service worker il
dito non si vede — ma si vede se il browser ha riferito l’azione
sbagliata, se i bottoni erano in ordine rovesciato, o se è arrivata
roba che non abbiamo mai scritto noi.

La traccia arriva dal telefono di qualcun altro: si prende quel che
serve, tagliato corto, e si butta il resto.

### La risposta di prima

Ogni risposta si porta dentro **quella che ha sovrascritto**: stato,
provenienza e ora. Una sola, non uno storico — la vecchia «prima»
viene buttata a ogni scrittura, quindi non cresce niente.

Nell’elenco, a chi convoca, compare in piccolo sotto il nome quando le
due sono diverse: «prima presente 🔔».

Senza, «assente» non dice niente. Con, si legge una diagnosi:
*presente dalla notifica, poi assente dalla notifica nello stesso
minuto* è una cosa; *presente dalla notifica, poi assente dal sito* è
un’altra, e vuol dire semplicemente che qualcuno ha cambiato idea.

### Le prove

I bottoni della notifica erano l'unico pezzo del sito **senza nessuna
prova addosso**, ed è quello che si controlla meno: gira dentro il
telefono, senza pagina, e non lascia traccia.

`strumenti/sw-finto.mjs` carica `monsha/sw.js` — il file vero, non una
copia — dentro una `vm` con attorno un mondo finto: `self`, `fetch`, le
notifiche. Poi gli si premono i bottoni e si guarda cosa parte.

Non è un browser e non pretende di esserlo: **non prova che Android
consegni l'azione giusta**. Prova che, data l'azione, il service worker
mandi la cosa giusta — che è la metà di cui rispondiamo noi.

## 6. Dove sta il codice

| File | Cosa fa |
|---|---|
| `netlify/lib/comune.mjs` | sessione, cookie, utenti, date italiane — condiviso |
| `netlify/lib/convocazioni.mjs` | giorni e risposte nell'archivio |
| `netlify/lib/formazione.mjs` | il 3-1-4-2, le undici caselle e le loro regole |
| `netlify/lib/provinanti.mjs` | chi viene a fare una prova, e in che ruoli |
| `netlify/lib/annunci.mjs` | la bacheca: testo, freno di un minuto, cancellazioni |
| `netlify/functions/annunci.mjs` | le API `/api/annunci/:azione` |
| `netlify/lib/push.mjs` | invio delle notifiche, sottoscrizioni |
| `netlify/lib/posta.mjs` | invio delle mail via EmailJS |
| `netlify/lib/mail-riepilogo.mjs` | la grafica della mail: testata, numeri, facce |
| `netlify/functions/convocazioni.mjs` | le API `/api/convocazioni/:azione` |
| `netlify/lib/orologio.mjs` | il lavoro dell'orologio: 8:30, 14:00, 18:00 e 20:00 |
| `netlify/functions/convocazioni-cron.mjs` | lo chiama allo scoccare dell'ora |
| `netlify/functions/convocazioni-cron-mezza.mjs` | lo chiama alla mezza |
| `strumenti/anteprima-mail.mjs` | `npm run anteprima-mail` — genera la mail su file per guardarla |
| `monsha/sw.js` | la notifica e i suoi due bottoni |
| `strumenti/sw-finto.mjs` | il service worker in provetta, per premerne i bottoni |
| `monsha/manifest.webmanifest` | l'aggiunta alla schermata Home |
| `monsha/index.html` | il markup, dentro `#arDentro` |
| `monsha/app.js` | in fondo, il modulo `convocazioni` |
| `strumenti/prove.mjs` | `npm run prove` — date, fusi, sessioni |
| `strumenti/icone.mjs` | `npm run icone` — rigenera le icone dell'app |

I dati stanno in **Netlify Blobs**, store `area-convocazioni`, incluso
nel piano gratuito:

```
giorni                        i giorni scelti dal capitano
risposte/<data>/<chiave>      una voce per persona e per giornata
formazione/<data>             gli undici schierati quel giorno
push/<chiave>                 i dispositivi iscritti alle notifiche
inviate/<data>/<ora>          segno di spunta contro il doppio invio
```

Le risposte hanno una chiave per persona invece di un unico documento
per giornata, e non è pignoleria: se venti persone rispondono nello
stesso minuto alle 14:00, venti scritture sullo stesso documento si
sovrascrivono a vicenda e qualcuno sparisce dall'elenco senza che
nessuno se ne accorga.

## 7. Se qualcosa non va

- **"Le notifiche non sono ancora configurate sul server"** → mancano
  `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`.
- **Nessuna notifica arriva, ma la tab funziona** → guarda Netlify →
  Logs → Functions, riga `convocazioni-cron`. Se non compare niente
  alle 14:00 italiane, la funzione programmata non sta girando; se
  compare "notifiche saltate, mancano le chiavi VAPID", vedi sopra.
- **Il riepilogo non arriva** → manca `EMAILJS_TEMPLATE_CONVOCAZIONI`,
  oppure il template non ha `{{to_email}}` nel campo destinatario.
- **Il riepilogo arriva alle persone sbagliate** → controlla
  `EMAIL_RIEPILOGO`. Nei log della funzione `convocazioni-cron` c'è
  scritto a quante persone è partito.
- **Su iPhone non arriva niente** → il sito non è nella schermata Home,
  o il permesso è stato negato.
- **Un membro non si vede in faccia nella sua scheda** → il suo ID di
  gioco non coincide con nessun `nick` in `monsha/rosa.json`. Il
  confronto ignora maiuscole e spazi, ma non i caratteri diversi.
