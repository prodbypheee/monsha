/* =============================================================
   MONACI SHAOLIN — convocazioni, archivio e regole
   -------------------------------------------------------------
   Due cose vivono qui dentro, nello store `area-convocazioni`:

     giorni                        i giorni di allenamento scelti dal
                                   capitano, una voce sola
     risposte/<data>/<chiaveMail>  presente o assente, UNA VOCE PER
                                   PERSONA E PER GIORNO

   La seconda struttura sembra piu complicata del necessario — sarebbe
   piu comodo un unico documento per giornata — ed e invece la parte
   importante: se venti persone rispondono nello stesso minuto alle
   14:00, venti scritture sullo stesso documento si sovrascrivono a
   vicenda e qualcuno sparisce dall'elenco senza accorgersene. Con una
   chiave per persona non esiste proprio la possibilita di scontrarsi.
   ============================================================= */

import { convoc, chiave, oggiRoma, oraRoma, dataValida, incaricoDi } from './comune.mjs';
import { siConvoca } from './rosa.mjs';

const GIORNI    = 'giorni';
const RISPOSTE  = 'risposte/';

/* Quanto in la si puo programmare: quattro settimane oltre a quella
   in corso. Serve anche come controllo lato server — il calendario
   del sito si ferma li, ma il server non si fida del sito. */
export const ORIZZONTE_GIORNI = 35;

/* ---------- giorni di allenamento ----------------------------- */

/* I giorni passati vengono buttati via a ogni lettura invece che con
   una pulizia periodica: l'elenco resta corto da solo e non serve
   ricordarsi di far girare niente. */
export async function leggiGiorni(da) {
  const v = await convoc().get(GIORNI, { type: 'json' }).catch(() => null);
  const grezzi = (v && Array.isArray(v.giorni)) ? v.giorni : [];
  const soglia = da || oggiRoma();
  return grezzi.filter(g => dataValida(g) && g >= soglia).sort();
}

/* Quanta storia si tiene. Sei mesi bastano a qualunque statistica che
   abbia senso guardare, e l'elenco resta corto abbastanza da leggerlo
   tutto in un colpo. */
export const MEMORIA_GIORNI = 180;

/* Il capitano sceglie solo il futuro, ma i giorni passati NON si
   buttano: sono la storia degli allenamenti, e senza di quella non si
   puo dire chi c'e stato e chi no. Prima venivano cancellati a ogni
   salvataggio, e ogni volta si perdeva quello che era gia successo. */
export async function salvaGiorni(giorni, autore) {
  const oggi   = oggiRoma();
  const limite = fraGiorni(oggi, ORIZZONTE_GIORNI);
  const soglia = fraGiorni(oggi, -MEMORIA_GIORNI);

  const futuri = [...new Set(
    (Array.isArray(giorni) ? giorni : [])
      .map(g => String(g).trim())
      .filter(g => dataValida(g) && g >= oggi && g <= limite)
  )];

  // Quel che c'era prima di oggi resta, entro la memoria che teniamo.
  const passati = (await leggiTuttiIGiorni()).filter(g => g < oggi && g >= soglia);

  const tutti = [...new Set([...passati, ...futuri])].sort();

  await convoc().setJSON(GIORNI, {
    giorni: tutti,
    aggiornato: new Date().toISOString(),
    da: autore || null
  });

  // A chi salva si risponde con i suoi giorni futuri: la storia non
  // gli interessa, e vedersela comparire nel calendario sarebbe strano.
  return futuri.sort();
}

/* L'elenco grezzo, storia compresa. Serve alle statistiche; il resto
   del sito usa leggiGiorni, che taglia via il passato. */
export async function leggiTuttiIGiorni() {
  const v = await convoc().get(GIORNI, { type: 'json' }).catch(() => null);
  const grezzi = (v && Array.isArray(v.giorni)) ? v.giorni : [];
  return grezzi.filter(dataValida).sort();
}

/* Somma di giorni fatta sul calendario UTC: nessun fuso di mezzo,
   quindi nessun 31 marzo che diventa 30 per via dell'ora legale. */
export function fraGiorni(data, quanti) {
  const [a, m, g] = String(data).split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, g));
  d.setUTCDate(d.getUTCDate() + quanti);
  return d.toISOString().slice(0, 10);
}

/* Il primo allenamento utile: oggi se c'e, altrimenti il prossimo. */
export const prossimoGiorno = giorni => {
  const oggi = oggiRoma();
  return giorni.find(g => g >= oggi) || null;
};

/* ---------- risposte ------------------------------------------ */

export async function leggiRisposte(data) {
  const { blobs } = await convoc().list({ prefix: RISPOSTE + data + '/' });
  const voci = await Promise.all(
    blobs.map(b => convoc().get(b.key, { type: 'json' }).catch(() => null))
  );
  const mappa = {};
  voci.filter(Boolean).forEach(v => { if (v.chiave) mappa[v.chiave] = v; });
  return mappa;
}

/* `da` dice da dove e nata la risposta: 'notifica' se dai bottoni
   dentro la notifica su Android, 'app' se dal sito. Non cambia niente
   di come funziona — serve a poterlo guardare dopo. Chi risponde da
   un telefono non ha modo di mostrare cosa e partito, e senza questa
   riga una segnalazione come "ho premuto presente e mi segna assente"
   si puo solo provare a indovinare. */
/* La traccia arriva dal telefono di qualcun altro: si prende quel che
   serve, tagliato corto, e si butta il resto. Non e sfiducia verso
   Rage, e che qui dentro finisce roba che nessuno di noi ha scritto e
   che verra riletta e mostrata: un tetto alla lunghezza costa una
   riga e toglie di mezzo la questione. */
export function ripulisciTraccia(t) {
  if (!t || typeof t !== 'object') return null;
  const testo = (v, n) => String(v == null ? '' : v).slice(0, n);
  const bottoni = Array.isArray(t.bottoni)
    ? t.bottoni.slice(0, 4).map(v => testo(v, 60)) : [];
  return {
    azione:  testo(t.azione, 20),
    tag:     testo(t.tag, 60),
    titolo:  testo(t.titolo, 80),
    bottoni
  };
}

/* `da` dice da dove e arrivata: 'notifica', 'app', oppure 'capitano'
   quando l'ha scritta chi convoca al posto di quella persona. In quel
   caso `autore` e l'ID di gioco di chi l'ha segnata: una presenza messa
   da un altro deve dirlo, altrimenti il giocatore si ritrova "presente"
   senza ricordarsi di averlo premuto. */
const PROVENIENZE = ['notifica', 'app', 'capitano'];

export async function salvaRisposta(data, utente, stato, ora, da, traccia, autore) {
  const k = chiave(utente.email);
  const dove = RISPOSTE + data + '/' + k;

  /* La risposta di prima resta scritta dentro quella nuova: una sola,
     non uno storico. Costa una lettura e non fa crescere niente,
     perche la vecchia "prima" viene buttata ogni volta.

     Serve a una cosa che senza di lei non si vede: se una risposta ne
     ha sovrascritta un'altra, e da dove. "Presente dalla notifica alle
     18:03, poi assente dalla notifica alle 18:03" e una diagnosi;
     "assente" e basta non dice niente. Chi risponde da un telefono non
     ha modo di far vedere cosa e partito. */
  const vecchia = await convoc().get(dove, { type: 'json' }).catch(() => null);

  await convoc().setJSON(dove, {
    chiave:  k,
    email:   utente.email,
    idGioco: utente.idGioco,
    stato,                      // 'presente' oppure 'assente'
    ora:     ora || null,       // a che ora arriva; solo per i presenti
    da:      PROVENIENZE.includes(da) ? da : 'app',
    autore:  da === 'capitano' ? String(autore || '') : null,
    traccia: ripulisciTraccia(traccia),
    quando:  new Date().toISOString(),
    prima:   vecchia
      ? { stato: vecchia.stato, da: vecchia.da || null, autore: vecchia.autore || null,
          quando: vecchia.quando || null }
      : null
  });
}

/* ---------- a che ora arrivi ----------------------------------
   Chi dice "ci sono" dice anche a che ora, a passi di mezz'ora. Chi
   non tocca niente arriva all'ora solita, che e il caso di quasi
   tutti: il valore di partenza deve essere quello giusto per la
   maggioranza, altrimenti diventa un bottone in piu da premere ogni
   volta.

   Dalle 21:30 si sale e basta: e l'ora in cui si comincia, e prima di
   quella non c'e niente a cui arrivare. La freccia che scende resta
   spenta finche non si e saliti, e il tetto e mezzanotte meno mezza —
   oltre quell'ora l'allenamento e finito.

   I due capi esistono anche per non ritrovarsi orari senza senso in
   archivio: un'ora sballata sballerebbe il riepilogo che il capitano
   legge alle 20:00.

   Il sito ha le sue frecce e i suoi limiti, ma non e lui a decidere:
   qualunque cosa arrivi passa di qui, e quel che non torna viene
   riportato dentro i limiti invece di essere rifiutato. Una risposta
   con l'ora storta resta una risposta, e perderla per colpa di un
   numero sarebbe il modo peggiore di trattarla. */

export const ORA_DEFAULT = '21:30';
export const ORA_PRIMA   = '21:30';
export const ORA_ULTIMA  = '23:30';

const inMinuti = v => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || '').trim());
  if (!m) return null;
  const ore = Number(m[1]), min = Number(m[2]);
  if (ore < 0 || ore > 23) return null;
  if (min !== 0 && min !== 30) return null;   // solo mezz'ore
  return ore * 60 + min;
};

const inOra = m =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

const PRIMA  = 21 * 60 + 30;
const ULTIMA = 23 * 60 + 30;

/* Toglie la risposta di qualcuno: quella giornata torna a non avere
   niente scritto, come prima che rispondesse.

   Non e "segnalo assente": sono due cose diverse. Assente vuol dire
   "ho chiesto e mi ha detto che non viene"; nessuna risposta vuol
   dire "non lo so ancora", ed e l'unica che rimette quella persona
   nell'elenco di chi va sollecitato. */
export async function cancellaRisposta(data, utente) {
  await convoc().delete(RISPOSTE + data + '/' + chiave(utente.email));
}

export function oraArrivo(v) {
  const m = inMinuti(v);
  if (m === null) return ORA_DEFAULT;
  return inOra(Math.min(ULTIMA, Math.max(PRIMA, m)));
}

/* Chi arriva all'ora solita non ha un orario da mostrare: e l'ora di
   tutti, e scriverla accanto a undici facce su undici sarebbe rumore.
   Si mostra solo chi arriva DOPO — le 21:30 escluse — perche quello
   e l'unico caso in cui l'ora cambia qualcosa per chi schiera. */
export function oraTardi(ora) {
  const v = oraArrivo(ora);
  return v > ORA_DEFAULT ? v : null;
}

/* Una mezz'ora avanti o indietro, fermandosi ai due capi invece di
   girare in tondo: dalle 23:30 si deve poter tornare indietro, non
   ricominciare dal mattino. */
export function scorriOra(v, passo) {
  const m = inMinuti(v);
  const base = m === null ? inMinuti(ORA_DEFAULT) : m;
  return inOra(Math.min(ULTIMA, Math.max(PRIMA, base + passo * 30)));
}

/* Fino a quando si accetta una risposta. Il giorno stesso e i giorni
   futuri, ovviamente; ma anche il giorno prima fino alle sei del
   mattino, perche una notifica delle 14:00 toccata a mezzanotte e
   mezza e comunque una risposta sincera, e rifiutarla senza spiegare
   perche sarebbe solo scortese. */
export function rispostaAmmessa(data) {
  const oggi = oggiRoma();
  if (data >= oggi) return true;
  return data === fraGiorni(oggi, -1) && oraRoma() < 6;
}

/* ---------- gli appuntamenti della giornata --------------------
   Che cosa va fatto a quest'ora, o niente. Sta qui e non dentro
   l'orologio perche e una regola, e le regole si provano.

   OGNI FASCIA DURA FINO A QUANDO HA SENSO, non mezz'ora. Con mezz'ora
   di tolleranza bastava che la sveglia arrivasse alle 14:40 e l'avviso
   delle 14:00 non partiva piu, in silenzio. E la sveglia arriva tardi
   quasi sempre: in settantadue giorni di giri di GitHub, fra uno e
   l'altro passavano in media piu di quattro ore, e la finestra delle
   14:00 e stata centrata due volte.

   Meglio tardi che mai, quindi. Del doppio invio si occupa il segno di
   spunta, che e per giornata e per fascia. Il buongiorno si ferma alle
   13: a ridosso del secondo avviso sarebbero due domande uguali di
   fila. */
export const FASCE = [
  { nome: 'mattina',    da:  8 * 60 + 30, a: 13 * 60 },
  { nome: 'pomeriggio', da: 14 * 60,      a: 18 * 60 },
  { nome: 'sera',       da: 18 * 60,      a: 20 * 60 },
  { nome: 'riepilogo',  da: 20 * 60,      a: 24 * 60 }
];

export function fasciaDi(ora, minuto) {
  const m = ora * 60 + minuto;
  const f = FASCE.find(x => m >= x.da && m < x.a);
  return f ? f.nome : null;
}

/* Quanto deve vivere una notifica che parte adesso: fino al momento in
   cui parte la successiva, non di piu. Un telefono riacceso la sera
   deve trovarsi addosso una domanda sola, quella giusta per l'ora. */
export function validitaDi(fascia, ora, minuto) {
  const i = FASCE.findIndex(x => x.nome === fascia);
  if (i < 0) return 0;
  const fine = i + 1 < FASCE.length ? FASCE[i + 1].da : FASCE[i].a;
  return Math.max(0, fine - (ora * 60 + minuto)) * 60;
}

/* Fra quanti secondi c'e il prossimo appuntamento, guardando oggi e
   domani; null se non si allena nessuno dei due giorni. Lo legge la
   sveglia, per ripassare al minuto giusto invece che quando capita. */
export function secondiAlProssimo(giorni, oggi, ora, minuto) {
  const adesso = ora * 60 + minuto;
  if (giorni.includes(oggi)) {
    const f = FASCE.find(x => x.da > adesso);
    if (f) return (f.da - adesso) * 60;
  }
  if (giorni.includes(fraGiorni(oggi, 1)))
    return (24 * 60 - adesso + FASCE[0].da) * 60;
  return null;
}

/* ---------- solleciti -----------------------------------------
   Il colpetto sulla spalla: chi convoca sceglie una persona sola fra
   quelle che non hanno ancora risposto e le fa suonare il telefono.

   Una voce per persona e per giorno, `solleciti/<data>/<chiaveMail>`,
   per la stessa ragione delle risposte: nessuna scrittura si scontra
   con un'altra.

   La pausa si conta PER CHI LO RICEVE e non per chi lo manda. Se il
   conto fosse di chi manda, capitano e amministrazione potrebbero
   sollecitare la stessa persona a un minuto di distanza e farle
   suonare il telefono due volte — che e esattamente la cosa che la
   pausa deve impedire. Chi riceve non gliene importa niente di chi ha
   premuto il bottone: gli importa di non essere tempestato. */

const SOLLECITI = 'solleciti/';

export const PAUSA_SOLLECITO_MS = 15 * 60 * 1000;

export async function leggiSolleciti(data) {
  const { blobs } = await convoc().list({ prefix: SOLLECITI + data + '/' });
  const voci = await Promise.all(
    blobs.map(b => convoc().get(b.key, { type: 'json' }).catch(() => null))
  );
  const mappa = {};
  voci.filter(Boolean).forEach(v => { if (v.chiave) mappa[v.chiave] = v; });
  return mappa;
}

export async function segnaSollecito(data, utente, da) {
  const k = chiave(utente.email);
  await convoc().setJSON(SOLLECITI + data + '/' + k, {
    chiave:  k,
    idGioco: utente.idGioco,
    da:      da || null,
    quando:  new Date().toISOString()
  });
}

/* Quanto manca alla prossima volta, in millisecondi. Zero vuol dire
   "adesso si puo".

   Il caso strano e l'ultimo: se la data segnata e nel futuro
   l'orologio di qualcuno mente, e allora si aspetta tutta la pausa
   invece di lasciar passare il sollecito. Fra i due sbagli possibili
   e il meno peggio: al massimo si aspetta un quarto d'ora di troppo,
   mentre l'altro sbaglio fa suonare il telefono di qualcuno a
   ripetizione. */
export function attesaSollecito(ultimo, adesso = Date.now(), pausa = PAUSA_SOLLECITO_MS) {
  if (!ultimo) return 0;
  const t = Date.parse(ultimo);
  if (!Number.isFinite(t)) return 0;
  const passato = adesso - t;
  if (passato < 0) return pausa;
  return Math.max(0, pausa - passato);
}

/* Quanto tempo e passato dall'ultimo sollecito, in millisecondi.
   null vuol dire che non e mai stato mandato.

   E il rovescio di attesaSollecito, e serve a un mestiere diverso:
   quella dice se si puo, questa dice cosa scriverci sopra. Da quando
   la pausa non vieta piu ma chiede conferma, e questa la cosa che il
   capitano legge: "l'ho gia chiamato tre minuti fa".

   Una data illeggibile o nel futuro vale null e zero: qui non si
   decide niente, si racconta, e la cosa peggiore che possa fare e
   tacere. */
export function daSollecito(ultimo, adesso = Date.now()) {
  if (!ultimo) return null;
  const t = Date.parse(ultimo);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, adesso - t);
}

/* ---------- chi va convocato -----------------------------------
   I membri approvati, capitano compreso: anche lui deve dire se c'e,
   altrimenti la lista che gli arriva alle 20:00 e monca proprio della
   persona che la legge.

   Meno le leggende del club: hanno un account e lo tengono, ma non si
   allenano. Chi sono lo dice la rosa, vedi rosa.mjs. */
export const daConvocare = utenti =>
  approvati(utenti).filter(siConvoca);

/* Tutti quelli che possono entrare, leggende comprese. Serve per gli
   annunci, che sono la bacheca di tutto il club, e per sapere quali
   nomi sono gia presi. */
export const approvati = utenti =>
  utenti.filter(u => u.stato === 'approvato');

export const riceveIlRiepilogo = utenti =>
  utenti.filter(u => u.stato === 'approvato' &&
    (u.ruolo === 'admin' || incaricoDi(u) !== 'giocatore'));

/* ---------- a chi va il riepilogo delle 20:00 -----------------
   Gli indirizzi stanno nella variabile EMAIL_RIEPILOGO su Netlify,
   separati da virgola o a capo, e NON nel codice: questo repository
   e pubblico, e tre indirizzi scritti qui dentro finirebbero
   indicizzati e nella cronologia git per sempre, dove i raccoglitori
   di spam li trovano. Una variabile d'ambiente si cambia in dieci
   secondi e non lascia tracce.

   Se la variabile manca si torna agli account con un incarico:
   meglio mandarlo a chi sta gia dentro che non mandarlo affatto.

   Quando l'indirizzo appartiene a un membro, il suo ID di gioco
   viaggia nella mail come {{capitano}}; per gli altri resta vuoto. */

export function destinatariRiepilogo(utenti) {
  const grezzi = String(process.env.EMAIL_RIEPILOGO || '')
    .split(/[\s,;]+/)
    .map(v => v.trim().toLowerCase())
    .filter(v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) && v.length <= 254);

  const indirizzi = [...new Set(grezzi)];

  if (!indirizzi.length)
    return riceveIlRiepilogo(utenti).map(u => ({ email: u.email, idGioco: u.idGioco }));

  const perEmail = new Map(utenti.map(u => [String(u.email).toLowerCase(), u]));
  return indirizzi.map(email => ({
    email,
    idGioco: (perEmail.get(email) || {}).idGioco || ''
  }));
}

/* ---------- chi c'e stato negli ultimi giorni ------------------
   Una finestra che scorre: oggi e i sei giorni prima, e dentro quella
   si contano solo i giorni in cui c'era davvero allenamento. Se in
   quella settimana non se ne e tenuto nessuno non si dice niente —
   "0 su 0" non e un'informazione, e una tabella vuota che sembra un
   guasto.

   Si contano le presenze, ma si riportano anche assenze e silenzi:
   chi ha detto "non ci sono" ha fatto la sua parte, chi non ha
   risposto no, e per un capitano sono due cose diverse. */

export async function presenzeRecenti(utenti, quantiGiorni = 7) {
  const oggi = oggiRoma();
  const primo = fraGiorni(oggi, -(quantiGiorni - 1));

  const allenamenti = (await leggiTuttiIGiorni())
    .filter(g => g >= primo && g <= oggi);

  if (!allenamenti.length) return { da: primo, a: oggi, allenamenti: [], righe: [] };

  const risposte = await Promise.all(allenamenti.map(leggiRisposte));

  const righe = daConvocare(utenti).map(u => {
    const k = chiave(u.email);
    let presenti = 0, assenti = 0, muti = 0;
    risposte.forEach(giorno => {
      const s = (giorno[k] || {}).stato;
      if (s === 'presente') presenti++;
      else if (s === 'assente') assenti++;
      else muti++;
    });
    return { idGioco: u.idGioco, presenti, assenti, muti };
  });

  /* Prima chi c'e stato di piu; a parita, prima chi almeno ha
     risposto; a parita ancora, in ordine alfabetico, cosi la classifica
     non balla da un caricamento all'altro. */
  righe.sort((a, b) =>
    b.presenti - a.presenti ||
    a.muti - b.muti ||
    a.idGioco.localeCompare(b.idGioco, 'it'));

  return { da: primo, a: oggi, allenamenti, righe };
}
