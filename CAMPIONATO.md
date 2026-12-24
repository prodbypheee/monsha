# I campionati

Una tab dentro l'area riservata: classifiche e statistiche dei campionati
veri, quello su **eLudo** e quello su **FVPA**, uno per bottone. Qui non
si scrive niente — si legge e si mostra. Finché la tab è aperta si
aggiorna da sola: un risultato registrato alla fonte compare entro un
minuto e mezzo, senza ricaricare.

## FVPA

Il sito è un'applicazione, ma prende i numeri da un'API pubblica
(`https://www.fvpa.net/api/v1/`) che risponde senza accesso:

| chiamata | cosa dà |
| --- | --- |
| `competitions/` | le leghe, con stato e fasi |
| `stages/<fase>/standings/` | la classifica |
| `stages/<fase>/scorers/` e `assists/` | gol e assist dei singoli |

A mano c'è solo l'identificativo del club: la lega si trova da sé,
guardando in quale classifica in corso ci siamo. Voti e presenze dei
singoli FVPA non li pubblica, e la pagina non mostra quelle colonne.
L'elenco dei tesserati **non** si chiama: contiene i profili delle
persone e non serve.

## eLudo: da dove arrivano i numeri

Il sito di eLudo è un'applicazione Flutter: nell'HTML non c'è un solo
dato, tutto viene disegnato su tela, e raschiare la pagina non porterebbe
da nessuna parte. Sotto però c'è un'API pubblica che risponde **senza
credenziali**, ed è quella che si usa.

Tre chiamate, due secondi in tutto:

| chiamata | cosa dà |
| --- | --- |
| `teamOpen.retrieveEventsForTeam(265)` | a quali campionati partecipa il club |
| `eventOpen.retrieveById(<id>)` | il campionato intero, ~5 MB |
| `eventOpen.standings(faseId, girone)` | la classifica del nostro girone |

## La cosa più importante: le due identità

Su eLudo la squadra ha **due id**. Ogni stagione ne crea uno nuovo — 475
per la Eludo League appena finita — mentre il club ne ha uno permanente
che non cambia mai: il **265**.

Nel codice è scritto solo il 265, ed è l'unico numero scritto a mano.
Tutto il resto si trova da sé:

- a quale campionato partecipiamo → si chiede a eLudo e si provano in
  fila, prima quelli in corso, finché se ne trova uno con dentro un
  girone all'italiana. Fermarsi al primo in corso non basta: a dicembre
  2026 era la Coppa Italia, e la pagina è rimasta alla stagione prima.
  Se sono tutti finiti si tiene l'ultimo;
- in quale serie e in quale girone → si cerca dentro l'evento la squadra
  il cui `originalTeam` è 265;
- come si chiamano gli avversari, quante giornate, chi ha segnato → tutto
  dall'evento.

**Il giorno che comincia un campionato nuovo, o che si sale di categoria,
non c'è una riga da cambiare.**

## Cosa NON si chiama, di proposito

L'endpoint `teamOpen.retrieveOriginalTeamForEventTeam` restituisce anche
**le email dei membri**, in chiaro e senza autenticazione. Non ci serve —
il 265 lo sappiamo — e roba del genere non deve passare nemmeno di
sfuggita da un nostro server. Gli endpoint elencati sopra sono stati
controllati: nel dato che salviamo non c'è nemmeno una chiocciola.

## Cinque megabyte che diventano otto chilobyte

La risposta con il campionato intero pesa ~5 MB: impensabile farla
scaricare a chi apre la tab dal telefono. La funzione la legge sul
server, tiene solo quello che serve e mette da parte il risultato:
**8 KB**.

La copia ha due velocità, uguali per tutti quelli che guardano: **la
classifica si rilegge ogni minuto** (due chilobyte), l'evento intero solo
quando la classifica si è mossa — cioè è finita una partita — e comunque
ogni quarto d'ora. Venti telefoni aperti non diventano venti scaricamenti.

Le due fonti non si aspettano: se una è giù l'altra si vede. Se una non risponde si servono **gli ultimi dati buoni** con la data in
cui sono stati letti, e la pagina lo dice: una classifica di ieri è
utile, una classifica di ieri spacciata per quella di oggi no.

## Tre trappole trovate guardando i dati veri

**A volte l'identificativo del giocatore manca.** In due partite della
Serie C le righe arrivano senza, e contandole tutte sotto la stessa
chiave vuota un giocatore solo si prendeva i gol di tutti: ne uscivano
capocannonieri da 47 gol. Lì si usa il nome dentro la squadra.

**I nomi hanno gli spazi in fondo.** Su eLudo lo stesso giocatore compare
a volte come `"rageevii "` e a volte come `"rageevii"`. Contando per nome,
il capitano risultava due persone diverse con i gol divisi a metà — 12 e
4 invece di 16. Si aggrega **per identificativo del giocatore**, mai per
nome.

**La fase contiene due gironi.** Una classifica marcatori che mescola il
girone A e il girone B racconta un campionato che nessuno ha giocato. Si
guardano solo le partite del nostro.

## Cosa si vede, e cosa no

- **La classifica** viene dal suo endpoint e non si ricalcola: i punti li
  fa il campionato con le sue regole sui pari punti, e rifare il conto
  vorrebbe dire indovinarle e sbagliare.
- **Le statistiche dei singoli** non stanno in una classifica già pronta
  (quella torna vuota) ma dentro ogni partita, una riga per giocatore. Si
  sommano da lì, e in cambio si ottengono anche i voti e le porte
  inviolate che una classifica marcatori non avrebbe.
- **Le fasi a eliminazione restano fuori.** Nella Eludo League la finale
  non è mai stata registrata su eLudo — la fase esiste, con le due
  finaliste, ma senza risultato. Una sezione che si ferma a metà strada
  racconta la stagione peggio che non raccontarla affatto.

Vale la pena ripeterlo: **si vede quello che eLudo registra**. Se lì manca
un risultato, manca anche qui, e la pagina lo dice apertamente invece di
lasciar credere che sia colpa nostra.

## I file

| file | cosa fa |
| --- | --- |
| `netlify/lib/campionato.mjs` | chiamate a eLudo, distillazione |
| `netlify/lib/fvpa.mjs` | chiamate a FVPA, stessa forma |
| `netlify/lib/classifiche.mjs` | le due insieme, la copia da parte, ogni quanto rileggere |
| `netlify/functions/campionato.mjs` | `/api/campionato/stato` e `/aggiorna` |
| `monsha/app.js` (modulo `campionato`) | la tab |

`POST /api/campionato/aggiorna` rilegge subito tutto da capo: è
solo per l'amministratore, e serve quando eLudo carica un risultato e non
si vuole aspettare.
