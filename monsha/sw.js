/* =============================================================
   MONACI SHAOLIN — service worker
   -------------------------------------------------------------
   Serve a una cosa sola: ricevere le notifiche delle convocazioni
   e far funzionare i due bottoni PRESENTE / ASSENTE che ci stanno
   dentro.

   Cosa NON fa, di proposito: non mette niente in cache. Un service
   worker che salva le pagine e la maniera piu comune di ritrovarsi
   il sito vecchio addosso per giorni dopo un aggiornamento, e qui
   non ci sarebbe nessun vantaggio in cambio.

   I due bottoni della notifica funzionano su Android: il browser
   chiama /api/convocazioni/rispondi da qui dentro, con il cookie di
   sessione, e il sito non si apre nemmeno. Su iPhone Safari ignora
   i bottoni: il tocco apre il sito, che si trova gia sulla giornata
   giusta grazie a ?giorno=... nell'indirizzo.
   ============================================================= */

const ICONA = '/immagini/icona-192.png';
const SEGNO = '/immagini/icona-badge.png';

/* Il service worker appena installato prende servizio subito invece
   di aspettare la chiusura di tutte le schede: senza, una correzione
   alle notifiche entrerebbe in vigore chissa quando. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

/* ---------- arrivo della notifica ----------------------------- */

self.addEventListener('push', evento => {
  let d = {};
  try { d = evento.data ? evento.data.json() : {}; } catch { d = {}; }

  const titolo = d.titolo || 'Monaci Shaolin';

  /* Senza bottoni, la notifica deve dire da sola cosa fare. Vale solo
     per le notifiche di una giornata: su un avviso della bacheca non
     vorrebbe dire niente. */
  const corpo = d.data
    ? (d.testo ? d.testo + '\nTocca qui per rispondere.' : 'Tocca qui per rispondere.')
    : (d.testo || '');

  const opzioni = {
    body:  corpo,
    /* Quando la notizia ha un autore, la sua faccia al posto
       dell'icona del club: si riconosce chi ha scritto prima ancora
       di leggere il nome. Se manca, si torna al torii. */
    icon:  d.ritratto || ICONA,
    badge: SEGNO,
    // Stesso tag per la stessa giornata: la seconda notifica sostituisce
    // la prima invece di accatastarsi, e renotify la fa comunque
    // suonare, altrimenti la sostituzione passerebbe inosservata.
    // Chi manda puo dare un'etichetta sua: due candidature sono due
    // notizie, e la seconda non deve cancellare la prima.
    tag:   d.tag || 'convocazione-' + (d.data || 'oggi'),
    renotify: true,
    requireInteraction: true,
    /* Su Android la notifica aperta mostra anche un'immagine grande:
       la stessa faccia. iOS la ignora e non fa danni. */
    image: d.ritratto || undefined,
    data: { data: d.data || '', vai: d.vai || '/area-riservata' },
    /* I due bottoni solo dove hanno un senso, cioe quando la notifica
       riguarda una giornata di allenamento. Su un annuncio della
       bacheca "Presente / Assente" non vorrebbe dire niente, e
       toccarli non avrebbe nessun effetto. */
    /* I due bottoni NON si chiamano piu Presente e Assente.

       PRESENTE e ASSENTE finiscono uguali per cinque lettere su
       sette, sono larghi uguale, e Android li scrive in maiuscolo uno
       accanto all'altro in una striscia alta un dito. Da mezzo metro,
       col telefono in mano mentre si fa altro, sono la stessa parola.

       Qualcuno ha premuto Presente e il server ha ricevuto assente.
       Il codice qui sotto manda quel che riceve — c'e una prova che lo
       verifica — e la conferma ha confermato che dall'altra parte e
       arrivato assente. Quindi quel che e andato storto sta fra il
       dito e l'azione. Fra le spiegazioni possibili, due parole che si
       somigliano cosi e la piu semplice, ed e anche l'unica che si
       puo togliere di mezzo invece di discuterne.

       Adesso sono lunghe diverse, cominciano diverse, e portano
       ognuna il suo segno davanti. Gli identificativi restano quelli
       di prima: cambia cosa legge chi preme, non cosa capisce il
       server. */
    /* ORDINE NATURALE: prima il si, poi il no.

       Per un'ora sono stati invertiti, come esperimento: un telefono
       riferiva sempre il secondo bottone qualunque cosa venisse
       premuta, e scambiandoli si sarebbe capito se il guasto era
       nella posizione.

       L'esperimento e stato ritirato prima ancora di partire, perche
       le foto di quel telefono hanno mostrato una cosa che cambia il
       quadro: quella conferma aveva ANCORA il bottone del contrario,
       cioe girava una versione precedente. Ne la rimozione di quel
       bottone ne l'inversione erano mai arrivate fin li.

       E allora c'erano due rimedi in volo per lo stesso sintomo, che
       e il modo migliore di non capire quale dei due funzioni.
       Peggio: se quel telefono sbaglia davvero posizione, con
       l'ordine rovesciato quella persona premerebbe il no e
       risulterebbe presente — la risposta giusta per il motivo
       sbagliato, e l'indagine si chiuderebbe in bianco.

       Quindi si cambia una cosa alla volta. Per ora resta in campo
       solo la conferma senza bottoni, che e un guaio nostro certo. Se
       il sintomo sopravvive a quella, allora e la posizione, e a quel
       punto invertire diventa una correzione invece di una scommessa.

       I titoli restano quelli nuovi: ✅ e ❌ non si possono
       confondere, e PRESENTE e ASSENTE finivano uguali per cinque
       lettere su sette.

       Quel che segue e la storia di come ci siamo arrivati.

       La traccia di una risposta sbagliata diceva questo:

         azione premuta: assente
         bottoni: presente·✅ Ci sono   assente·❌ Non ci sono
         etichetta: convocazione-2026-09-07

       Cioe: una richiesta sola, la notifica giusta, i bottoni giusti
       e nell'ordine giusto, con le etichette nuove che non si possono
       confondere — e il browser che riferisce il SECONDO. Sempre, a
       ogni tentativo.

       Da qui dentro non si vede quale pixel venga toccato, e non si
       vedra mai. Ma c'e un'altra strada che spiega la stessa cosa
       senza guasti misteriosi, ed e nostra:

         preme "Ci sono"  ->  registrato presente
         la conferma compare NELLO STESSO PUNTO un istante dopo,
         col bottone "Non ci sono" sotto
         un secondo tocco finisce li  ->  registrato assente
         la conferma si riscrive: "Segnato assente"

       Che e esattamente quel che si vedeva sul telefono. Per questo
       il bottone della conferma e stato tolto, ed e la sola cosa che
       adesso resta in campo.

       La traccia lo dira in tutti e due i casi, perche registra anche
       l'etichetta della notifica da cui veniva il tocco — convocazione
       o esito — e l'ordine dei bottoni: ogni risposta si porta dietro
       con quale versione e stata data. */
    /* NIENTE BOTTONI. La notifica torna a essere un avviso: si tocca,
       si apre il sito sulla giornata giusta, e si risponde li.

       Tre tentativi, tre volte lo stesso finale: preme e risulta
       assente. La traccia ha detto ogni volta la stessa cosa — una
       richiesta sola, dalla notifica giusta, con tutti e due i bottoni
       addosso e nell'ordine giusto, e l'azione riferita e la SECONDA.

       Da qui dentro non si vede quale bottone venga toccato, e ogni
       rimedio provato era una scommessa su quale fosse il pezzo rotto:
       le etichette, la posizione, il bottone della conferma. Tre
       scommesse, tre volte lo stesso risultato.

       Quindi si toglie la scommessa invece di rilanciare. Senza
       bottoni non esiste piu nessun gesto — ne umano ne del sistema —
       che possa registrare una risposta che nessuno ha voluto dare. Il
       tocco fa una cosa sola, e la fa sotto gli occhi di chi lo dà:
       apre l'app, sulla giornata giusta, con i due bottoni grandi e
       lontani in mezzo allo schermo.

       Su iPhone e sempre stato cosi, perche Safari i bottoni non li ha
       mai mostrati. Funziona: un tocco in piu, e nessuno che risulti
       assente per sbaglio.

       Il codice che risponde all'azione resta dov'e, qualche riga piu
       sotto. Non costa niente tenerlo, e il giorno che i bottoni
       tornano — se torneranno — deve tornare anche la sua traccia. */
    actions: []
  };

  evento.waitUntil((async () => {
    await self.registration.showNotification(titolo, opzioni);
    /* La prova sul proprio telefono: la pagina aperta deve sapere che
       e arrivata fin qui, anche se poi il telefono non la fa sentire. */
    if (d.prova) {
      const pagine = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      pagine.forEach(p => p.postMessage({ tipo: 'prova-arrivata' }));
    }
  })());
});

/* ---------- risposta dai bottoni ------------------------------ */

/* Quel che il service worker aveva sotto gli occhi quando ha deciso.

   Serve a una domanda che senza di questo non ha risposta: uno preme
   il bottone di sinistra e il server riceve assente, sempre, a ogni
   tentativo. Da qui dentro non si vede il dito — ma si vede cosa il
   browser dice sia stato premuto, e soprattutto QUALI BOTTONI la
   notifica avesse davvero addosso in quel momento.

   Se un giorno arrivasse una traccia con i bottoni in ordine
   rovesciato, o con dentro roba che non abbiamo mai scritto noi, la
   caccia finisce li. Se invece dice esattamente quel che ci
   aspettiamo, allora il guasto e piu in la e almeno sappiamo dove non
   e. */
function tracciaDi(evento) {
  const n = evento.notification || {};
  const bottoni = [];
  try {
    (n.actions || []).forEach(a => bottoni.push(a.action + '·' + a.title));
  } catch (e) { /* se il browser non li espone, pazienza */ }
  return { azione: evento.action, tag: n.tag, titolo: n.title, bottoni };
}

async function rispondi(data, stato, traccia) {
  const r = await fetch('/api/convocazioni/rispondi', {
    method: 'POST',
    // Il cookie di sessione e HttpOnly: non lo vediamo, ma il browser
    // lo attacca lui. E per questo che il bottone della notifica sa
    // gia chi sei senza chiedere niente.
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    // "da" serve solo a lasciare traccia di dove e nata la risposta:
    // il server la scrive accanto allo stato, e quando qualcuno dice
    // "ho premuto presente e mi segna assente" si guarda li invece di
    // indovinare.
    body: JSON.stringify({ data, stato, da: 'notifica', traccia })
  });
  if (!r.ok) throw new Error('risposta rifiutata: ' + r.status);
  // Quel che il server dice di aver scritto, non quel che gli abbiamo
  // chiesto: e la differenza fra una conferma e un'eco.
  return await r.json().catch(() => ({}));
}

async function apri(indirizzo) {
  const finestre = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const f of finestre) {
    if (new URL(f.url).origin === self.location.origin) {
      await f.focus();
      if ('navigate' in f) await f.navigate(indirizzo).catch(() => {});
      return;
    }
  }
  await self.clients.openWindow(indirizzo);
}

self.addEventListener('notificationclick', evento => {
  const azione = evento.action;
  const dati = evento.notification.data || {};
  evento.notification.close();

  // Tocco sul corpo della notifica (e sempre questo su iPhone):
  // si apre il sito gia sulla giornata giusta.
  if (azione !== 'presente' && azione !== 'assente') {
    evento.waitUntil(apri(dati.vai || '/area-riservata'));
    return;
  }

  evento.waitUntil((async () => {
    try {
      const esito = await rispondi(dati.data, azione, tracciaDi(evento));

      /* LA CONFERMA DICE QUEL CHE IL SERVER HA SCRITTO, non quel che
         abbiamo premuto. Prima ripeteva l'azione — "Segnato presente"
         perche avevi premuto Presente — e quindi non poteva
         contraddire nessuno: se dall'altra parte fosse finita una
         cosa diversa, la conferma avrebbe detto lo stesso che era
         andato tutto bene.

         Una conferma che non puo sbagliare non e una conferma, e una
         eco. Adesso legge lo stato dalla risposta del server, e se un
         giorno i due non combaciano lo si vede sul telefono nel
         momento esatto in cui succede. */
      const salvato = (esito && esito.stato) || azione;

      /* IL CONTRARIO, A PORTATA DI POLLICE.

         Qualcuno ha premuto Presente e si e visto registrare assente.
         Non sappiamo ancora perche — i due bottoni sono uno accanto
         all'altro e larghi un dito, e fra il dito e il server ci sono
         parecchie mani che non sono le nostre.

         Qualunque sia la causa, il danno e lo stesso e si ripara
         nello stesso modo: la conferma porta con se il bottone per
         dire il contrario. Un tocco, dalla stessa notifica, senza
         aprire niente. Non e la spiegazione, e il modo di non
         pagarla.

         "Puoi cambiarla dal sito" restava vero e non serviva a
         niente: chi ha appena risposto dal telefono non apre il sito
         per controllare che il telefono abbia fatto quel che diceva
         di fare. */
      /* IL BOTTONE DEL CONTRARIO E STATO TOLTO.

         L'avevo messo stamattina: la conferma portava un bottone solo,
         l'opposto di quel che era stato registrato, per riparare in un
         tocco. Idea giusta, posto sbagliato.

         Su Android la conferma compare come striscia in cima, cioe
         ESATTAMENTE DOVE IL DITO HA APPENA PREMUTO, un istante dopo
         averlo fatto. Un secondo tocco — uno di quelli che partono da
         soli quando il primo sembra non aver fatto niente — finiva
         sul contrario e capovolgeva la risposta appena data.

         Un rimedio che puo causare la cosa da cui ripara e peggio del
         danno. La correzione resta, ma per la via lunga: si tocca la
         conferma, si apre il sito sulla giornata giusta, e li i due
         bottoni sono grandi e lontani fra loro.

         Se la traccia dovesse dire che non era questo, si rimette —
         ma altrove, non sotto il dito. */

      await self.registration.showNotification(
        salvato === 'presente'
          ? 'Segnato presente' + (esito && esito.ora ? ' — arrivi alle ' + esito.ora : '')
          : 'Segnato assente',
        {
          body:  'Se volevi dire il contrario, tocca qui e cambia dal sito.',
          icon:  ICONA,
          badge: SEGNO,
          tag:   'esito-' + dati.data,
          silent: true,
          /* La data se la porta dietro: toccare la conferma apre il
             sito sulla giornata giusta, dove i due bottoni sono
             grandi e lontani fra loro. */
          data:  { data: dati.data, vai: dati.vai },
          // Nessun bottone: vedi sopra.
          actions: []
        });
    } catch {
      // Sessione scaduta, accesso revocato, rete assente: invece di
      // sparire in silenzio si apre il sito, dove la persona vede
      // cosa e successo e puo rispondere a mano.
      await apri(dati.vai || '/area-riservata');
    }
  })());
});

/* ---------- rinnovo della sottoscrizione ----------------------
   Ogni tanto il browser rigenera da solo le chiavi del dispositivo.
   Se non gliene diamo notizia, quel telefono smette di ricevere
   notifiche senza che nessuno se ne accorga. */

self.addEventListener('pushsubscriptionchange', evento => {
  evento.waitUntil((async () => {
    try {
      const vecchia = evento.oldSubscription || await self.registration.pushManager.getSubscription();
      const chiave = evento.newSubscription
        ? null
        : (vecchia && vecchia.options && vecchia.options.applicationServerKey);

      const nuova = evento.newSubscription ||
        await self.registration.pushManager.subscribe({
          userVisibleOnly: true, applicationServerKey: chiave });

      await fetch('/api/convocazioni/push-iscrivi', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sottoscrizione: nuova.toJSON() })
      });
    } catch (e) {
      // Non c'e niente da fare qui: al prossimo accesso al sito la
      // pagina si riscrive da sola nell'elenco.
    }
  })());
});
