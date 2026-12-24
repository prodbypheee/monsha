/* =============================================================
   MONACI SHAOLIN — il campionato, letto da eLudo
   -------------------------------------------------------------
   eLudo e il sito dove si gioca davvero il campionato. Il loro sito
   e un'applicazione Flutter — nell'HTML non c'e un solo dato, e
   raschiare la pagina non porterebbe da nessuna parte — ma sotto c'e
   un'API pubblica che risponde senza credenziali. E quella che si usa
   qui.

   IL PUNTO PIU IMPORTANTE DI TUTTO IL FILE: la squadra ha due
   identita. Ogni stagione ne crea una nuova (475 per la Eludo League
   appena finita), mentre il club ne ha una permanente che non cambia
   mai — la 265. Se qui dentro ci fosse scritto l'id della stagione,
   il giorno che ne comincia un'altra la pagina resterebbe ferma al
   passato senza dire niente. Con l'id permanente si chiede a eLudo "a
   quali campionati partecipa questo club?" e la stagione nuova si
   trova da sola.

   Cosa NON si chiama, di proposito: l'endpoint che risale dalla
   squadra della stagione a quella permanente restituisce anche le
   email dei membri, in chiaro e senza autenticazione. Non ci serve —
   il 265 lo sappiamo — e roba del genere non deve passare nemmeno di
   sfuggita da un nostro server. Gli endpoint usati qui sotto sono
   stati controllati: non contengono nessun indirizzo.
   ============================================================= */

const API = 'https://esport.api.eludo.co/';

/* L'identita permanente del club su eLudo. Questo e l'unico numero
   scritto a mano in tutto il file, ed e quello che non cambia. */
export const CLUB = 265;

async function chiama(endpoint, corpo) {
  const r = await fetch(API + endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(9000)
  });
  if (!r.ok) throw new Error('eludo ' + endpoint + ': ' + r.status);
  return r.json();
}

/* ---------- quale campionato ----------------------------------
   Prima quelli in corso, poi quelli che devono cominciare, in fondo
   quelli finiti; a parita il piu recente. Cosi fra una stagione e
   l'altra la pagina racconta com'e andata invece di restare vuota.

   E un ORDINE e non una scelta secca, e la differenza e un guasto
   vero. Il club gioca insieme la Serie C e la Coppa Italia: si
   prendeva il primo evento in corso, capitava la coppa, dentro la
   coppa un girone all'italiana non c'e, e la pagina restava ferma alla
   stagione prima. Adesso si provano in fila, e vince il primo dentro
   cui c'e davvero un campionato. */

const finito = e => e.eventStatus === 'ended';

export function ordinaEventi(eventi) {
  const rango = e => finito(e) ? 2 : (e.eventStatus === 'started' ? 0 : 1);
  return (eventi || []).filter(e => e && e.eventId)
    .sort((a, b) => rango(a) - rango(b) || b.eventId - a.eventId);
}

/* ---------- dove giochiamo ------------------------------------
   Serie e girone non si scrivono a mano: si cercano. Il giorno che
   saliamo di categoria non c'e una riga da cambiare.

   Dentro l'evento la nostra squadra si riconosce dal campo
   `originalTeam`, che punta all'identita permanente. E il modo piu
   solido: il nome si puo scrivere diverso, l'id della stagione
   cambia ogni anno, quello no. */

export function trovaNoi(ev, club = CLUB) {
  const voce = (ev.teams || []).find(t => t.originalTeam === club);
  if (!voce) return null;

  for (const se of ev.subEvents || [])
    for (const f of se.phases || [])
      if (f.eventType === 'roundRobin')
        for (const t of f.teams || [])
          if (t.teamId === voce.teamId)
            return { idStagione: voce.teamId, serie: se.name, fase: f, girone: t.group };

  return null;
}

/* ---------- i conti sui singoli -------------------------------
   I gol dei giocatori non stanno in una classifica gia pronta —
   quella torna vuota — ma dentro ogni partita, una riga per
   giocatore. Si sommano da li, e in cambio si ottengono anche i voti
   e le porte inviolate che una classifica marcatori non avrebbe.

   SI AGGREGA PER IDENTIFICATIVO, MAI PER NOME. Su eLudo lo stesso
   giocatore compare a volte con uno spazio in fondo al nome
   ("rageevii " invece di "rageevii"): contando per nome, il capitano
   risultava due persone diverse con i gol divisi a meta.

   E si guardano solo le partite del nostro girone: la fase ne
   contiene due, e una classifica marcatori che mescola A e B direbbe
   una cosa che nessuno ha giocato. */

export const piatto = v => String(v || '').trim().toLowerCase();

export function raccogliStatistiche(partite, nomiSquadre, girone, soloSquadra) {
  const per = new Map();

  (partite || [])
    .filter(m => !girone || m.matchGroup === girone)
    .forEach(m => (m.playerStats || []).forEach(s => {
      if (soloSquadra && s.teamId !== soloSquadra) return;
      /* In qualche partita l'identificativo non c'e proprio. Usarlo lo
         stesso voleva dire una sola chiave — undefined — per tutti
         quelli che ne sono privi: i loro gol finivano sommati sul primo
         che capitava. Li il nome e l'unica cosa che resta, e il
         passaggio qui sotto lo riunisce alla persona giusta. */
      const chi = s.playerId ?? (s.teamId + '|' + piatto(s.gamerTag));
      if (!per.has(chi)) per.set(chi, {
        nome: piatto(s.gamerTag),
        squadra: nomiSquadre[s.teamId] || 'squadra ritirata',
        nostro: s.teamId === soloSquadra || false,
        partite: 0, gol: 0, assist: 0, porteInviolate: 0,
        _somma: 0, _conVoto: 0
      });
      const p = per.get(chi);
      p.partite++;
      p.gol += s.goal || 0;
      p.assist += s.assists || 0;
      p.porteInviolate += s.cleanSheetsGk || 0;
      if (s.vote) { p._somma += s.vote; p._conVoto++; }
    }));

  /* Il contrario del guasto di prima: la stessa persona sotto due voci
     — un identificativo in una partita, nessuno in un'altra — con lo
     stesso nome nella stessa squadra. Senza questo passaggio compare due
     volte, con i gol divisi. */
  const unici = new Map();
  for (const p of per.values()) {
    const k = p.squadra + '|' + p.nome;
    const gia = unici.get(k);
    if (!gia) { unici.set(k, p); continue; }
    ['partite', 'gol', 'assist', 'porteInviolate', '_somma', '_conVoto']
      .forEach(c => { gia[c] += p[c]; });
  }

  return [...unici.values()].map(p => {
    const { _somma, _conVoto, ...resto } = p;
    return { ...resto, voto: _conVoto ? +(_somma / _conVoto).toFixed(2) : null };
  });
}

/* ---------- il distillato -------------------------------------
   L'evento intero pesa cinque megabyte. Quello che serve a una
   pagina sono otto chilobyte: qui si butta via il resto.

   La classifica NON si ricalcola dalle partite. I punti li fa il
   campionato con le sue regole sui pari punti, e rifare il conto
   vorrebbe dire indovinarle e sbagliare. */

export function righeClassifica(grezza, nomi, idNostro) {
  return (grezza || []).map(r => ({
    id: r.participantId,
    pos: r.position,
    squadra: nomi[r.participantId] || ('#' + r.participantId),
    noi: r.participantId === idNostro,
    giocate: r.wins + r.draws + r.losses,
    v: r.wins, n: r.draws, p: r.losses,
    gf: r.goalsFor, gs: r.goalsAgainst, dr: r.goalsFor - r.goalsAgainst,
    punti: r.points
  })).sort((a, b) => a.pos - b.pos);
}

/* La nostra riga, nel formato della testata. Uguale per tutte le fonti. */
export function nostraSquadra(classifica) {
  const r = classifica.find(x => x.noi) || {};
  return {
    posizione: r.pos || null,
    punti: r.punti || 0,
    giocate: r.giocate || 0,
    v: r.v || 0, n: r.n || 0, p: r.p || 0,
    gf: r.gf || 0, gs: r.gs || 0,
    squadre: classifica.length
  };
}

/* In che serie siamo. Nella Eludo League la serie era il nome della
   sezione ("Serie B"); nella stagione dopo la sezione si chiama solo
   "Campionato" e la serie sta nel nome dell'evento. Si guarda in tutti
   e due i posti prima di arrendersi al nome cosi com'e. */
export function nomeSerie(ev, noi) {
  const trova = v => (String(v || '').match(/\bserie\s+\w+/i) || [])[0];
  return trova(noi.serie) || trova(ev.name) || noi.serie || ev.name;
}

export function distilla(ev, classificaGrezza, noi) {
  const nomi = {};
  (noi.fase.teams || []).forEach(t => {
    nomi[t.teamId] = (t.team || {}).name || ('#' + t.teamId);
  });

  const classifica = righeClassifica(classificaGrezza, nomi, noi.idStagione);

  const partite = noi.fase.matches || [];
  const nostri = raccogliStatistiche(partite, nomi, noi.girone, noi.idStagione)
    .sort((a, b) => b.gol - a.gol || b.assist - a.assist || (b.voto || 0) - (a.voto || 0));

  const tutti = raccogliStatistiche(partite, nomi, noi.girone, null)
    .map(p => ({ ...p, nostro: false }));
  // `nostro` va rimesso guardando la squadra: raccogliStatistiche non
  // lo sa quando non le si passa una squadra da filtrare.
  const nostriNomi = new Set(nostri.map(p => p.nome));
  tutti.forEach(p => { p.nostro = nostriNomi.has(p.nome); });

  const primi = (chiave, minimo = 0) => [...tutti]
    .filter(p => p.partite >= minimo)
    .sort((a, b) => (b[chiave] || 0) - (a[chiave] || 0) || b.gol - a.gol)
    .slice(0, 10)
    .map((p, i) => ({ ...p, posto: i + 1 }));

  return {
    fonte: 'eLudo',
    evento: { id: ev.id, nome: ev.name, stato: ev.status },
    // Quel che serve per rileggere la sola classifica, senza l'evento.
    chiavi: { fase: noi.fase.id, girone: noi.girone, squadra: noi.idStagione },
    noi: {
      serie: nomeSerie(ev, noi),
      girone: noi.girone,
      squadra: nostraSquadra(classifica)
    },
    classifica,
    nostri,
    marcatori: primi('gol'),
    assistman: primi('assist'),
    voti: primi('voto', 8),
    letto: new Date().toISOString()
  };
}

/* ---------- il giro completo ---------------------------------- */

const leggiClassifica = c => chiama('eventOpen', {
  phaseId: null, subPhaseId: c.fase, matchGroup: c.girone, method: 'standings'
});

/* `preferito` e l'evento trovato la volta prima: si prova per primo,
   cosi finche la stagione dura non si scarica anche la coppa — due
   megabyte e mezzo — solo per riscoprire che non e un campionato. */
export async function leggiDaEludo(preferito = null, club = CLUB) {
  const eventi = ordinaEventi(
    await chiama('teamOpen', { teamId: club, method: 'retrieveEventsForTeam' }));
  if (!eventi.length) throw new Error('il club non risulta iscritto a niente');

  const i = eventi.findIndex(e => e.eventId === preferito && e.eventStatus === 'started');
  if (i > 0) eventi.unshift(...eventi.splice(i, 1));

  let inciampo = null;
  for (const e of eventi) {
    /* Se uno in corso non si e lasciato leggere non si ripiega su uno
       finito: sarebbe la classifica dell'anno scorso spacciata per
       quella di oggi. Meglio dire che non risponde. */
    if (finito(e) && inciampo) break;

    try {
      const ev = await chiama('eventOpen', { id: e.eventId, method: 'retrieveById' });
      const noi = trovaNoi(ev, club);
      if (!noi) continue;
      const grezza = await leggiClassifica(
        { fase: noi.fase.id, girone: noi.girone });
      return distilla(ev, grezza, noi);
    } catch (err) { inciampo = err; }
  }
  throw inciampo || new Error('nessun campionato con dentro la squadra');
}

/* La rilettura leggera: due chilobyte invece di due megabyte. Torna
   null quando la classifica si e mossa — vuol dire che e finita una
   partita, e allora anche gol e assist sono da rifare — oppure quando
   non e piu quella che conoscevamo. */
export async function ritoccaEludo(prima) {
  const nomi = {};
  prima.classifica.forEach(r => { nomi[r.id] = r.squadra; });
  const nuova = righeClassifica(
    await leggiClassifica(prima.chiavi), nomi, prima.chiavi.squadra);
  return JSON.stringify(nuova) === JSON.stringify(prima.classifica)
    ? { ...prima, letto: new Date().toISOString() }
    : null;
}
