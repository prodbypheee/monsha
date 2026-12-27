/* =============================================================
   MONACI SHAOLIN — logica di pagina
   Tab con URL propri, rosa costruita da rosa.json, filtri,
   foglio dettaglio su telefono, invio candidatura.
   ============================================================= */

(function () {
  'use strict';

  const MOBILE = 768;
  const stretto = () => window.innerWidth <= MOBILE;

  /* ---------- niente zoom -------------------------------------
     La pagina non si ingrandisce: resta com'e disegnata, e si scorre
     e basta. Il meta viewport lo dice gia, ma iOS lo ignora dal 2016
     — Safari decise che vietare lo zoom era una cattiveria verso chi
     ci vede poco, e in generale ha ragione. Qui il conto e diverso:
     con undici caselle da toccare in un campo, il pizzico partiva per
     sbaglio in continuazione e lasciava il sito storto, e rimetterlo
     dritto voleva dire un altro pizzico fatto bene.

     Questi tre eventi sono di Safari e di nessun altro. Fermare
     gesturestart basta a fermare tutto il gesto, gli altri due sono
     la cintura per quando il pizzico e gia partito.

     Resta lo zoom del browser da computer, quello con Ctrl e la
     rotellina: non e un gesto della pagina, e chi ne ha bisogno per
     leggere deve poterlo usare. */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(quale =>
    document.addEventListener(quale, e => e.preventDefault(), { passive: false }));

  /* Del doppio tocco non c'e niente qui, e non e una dimenticanza:
     lo toglie touch-action nel foglio di stile, che iOS rispetta.
     La strada dell'annullare a mano il secondo tocco quando arriva
     entro trecento millisecondi dal primo — che e come si faceva
     prima che touch-action esistesse — qui sarebbe un difetto:
     annullare quel tocco annulla anche il click che ne nasce, e due
     tocchi in fretta su due bottoni diversi sono esattamente come si
     schiera. Si guadagnava una cosa gia fatta e si perdeva il campo. */

  /* ---------- TAB E INDIRIZZI ---------------------------------- */

  const PERCORSI = {
    home:     '/',
    rosa:     '/noi',
    albo:     '/albo-doro',
    unisciti: '/unisciti-a-noi',
    area:     '/area-riservata'
  };
  const DA_PERCORSO = {
    '/':               'home',
    '/noi':            'rosa',
    '/albo-doro':      'albo',
    '/albodoro':       'albo',
    '/unisciti-a-noi': 'unisciti',
    '/uniscitianoi':   'unisciti',
    '/area-riservata': 'area',
    '/areariservata':  'area',
    // Indirizzo del pannello: sta qui solo perche la SPA sappia che tab
    // aprire. Non compare nel menu e non e linkato da nessuna parte.
    '/area-riservata-nimda': 'area'
  };

  function percorso() {
    const p = location.pathname.toLowerCase().replace(/\/+$/, '');
    return p === '' ? '/' : p;
  }

  function mostra(tab, spingi) {
    const el = document.getElementById('tab-' + tab);
    if (!el) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('attiva'));
    el.classList.add('attiva');
    document.querySelectorAll('.nav button').forEach(b => {
      if (b.dataset.va === tab) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    if (spingi !== false && PERCORSI[tab] && percorso() !== PERCORSI[tab] && DA_PERCORSO[percorso()] !== tab) {
      history.pushState({ tab }, '', PERCORSI[tab]);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // L'area riservata si carica solo quando serve: senza questo segnale
    // il sito chiamerebbe il server a ogni visita, anche in home.
    if (tab === 'area') document.dispatchEvent(new CustomEvent('area:aperta'));
    // Lo stesso per i ruoli al completo: si chiedono a chi apre il modulo.
    if (tab === 'unisciti') document.dispatchEvent(new CustomEvent('unisciti:aperta'));
    rivela();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-va]');
    if (!t) return;
    e.preventDefault();
    mostra(t.dataset.va);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('[data-va]');
    if (!t || t.tagName === 'BUTTON') return;
    e.preventDefault();
    mostra(t.dataset.va);
  });

  window.addEventListener('popstate', e => {
    const tab = (e.state && e.state.tab) || DA_PERCORSO[percorso()] || 'home';
    mostra(tab, false);
  });

  /* ---------- ANIMAZIONE DI COMPARSA --------------------------- */

  let osservatore = null;
  function rivela() {
    const elementi = document.querySelectorAll('.tab.attiva [data-reveal]:not(.visibile)');
    if (!('IntersectionObserver' in window)) {
      elementi.forEach(el => el.classList.add('visibile'));
      return;
    }
    if (!osservatore) {
      osservatore = new IntersectionObserver(voci => {
        voci.forEach((v, i) => {
          if (!v.isIntersecting) return;
          setTimeout(() => v.target.classList.add('visibile'), i * 70);
          osservatore.unobserve(v.target);
        });
      }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    }
    elementi.forEach(el => osservatore.observe(el));
  }

  /* ---------- IL CODICE DEL MONACO ----------------------------- */

  (function codice() {
    const track = document.getElementById('codiceTrack');
    const punti = document.getElementById('codiceDot');
    if (!track || !punti) return;
    let i = 0;
    const n = track.children.length;
    setInterval(() => {
      i = (i + 1) % n;
      const alt = track.children[0].offsetHeight;
      track.style.transform = 'translateY(-' + (i * alt) + 'px)';
      [...punti.children].forEach((d, k) => d.classList.toggle('on', k === i));
    }, 3800);
  })();

  /* ---------- GALLERIA SCORREVOLE ------------------------------ */
  // Il nastro scorre in continuo: le immagini vanno duplicate, altrimenti
  // a meta animazione resterebbe una fascia vuota.
  (function galleria() {
    const box = document.getElementById('nastroFoto');
    if (!box) return;
    const foto = [
      ['gal-1-tempio',      'Il cancello del tempio'],
      ['gal-2-controller',  'Dove si decide tutto'],
      ['gal-3-bacheca',     'Ventuno titoli in bacheca'],
      ['gal-4-curva',       'La curva sotto i fumogeni'],
      ['gal-5-lavagna',     'Moduli provati, non improvvisati'],
      ['gal-6-spogliatoio', "Prima dell'ingresso in campo"],
      ['gal-7-campo',       'Il campo alle undici di sera'],
      ['gal-8-cerchio',     'Il cerchio prima del fischio']
    ];
    const html = foto.map(f =>
      '<figure><img src="./immagini/' + f[0] + '.jpeg" alt="' + f[1] + '" loading="lazy">' +
      '<figcaption>' + f[1] + '</figcaption></figure>').join('');
    box.innerHTML = html + html;
  })();

  /* ---------- LA STORIA: LINEA TEMPORALE -----------------------
     I punti si costruiscono dalle tappe che stanno gia nel markup,
     leggendo il loro data-anno: gli anni non sono scritti due volte,
     quindi non possono discordare. Se JavaScript non gira, le tappe
     restano tutte visibili una sotto l'altra e la storia si legge
     lo stesso — e per questo che la classe che le nasconde la mette
     il codice, non il foglio di stile. */

  (function storia() {
    const linea = document.getElementById('storiaLinea');
    const box = document.getElementById('storiaTappe');
    if (!linea || !box) return;

    const tappe = [...box.querySelectorAll('.storia-tappa')];
    if (tappe.length < 2) return;

    function scegli(i) {
      tappe.forEach((t, k) => t.classList.toggle('attiva', k === i));
      [...linea.children].forEach((b, k) =>
        b.setAttribute('aria-selected', String(k === i)));
    }

    tappe.forEach((tappa, i) => {
      const anno = tappa.dataset.anno || '';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'storia-punto';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(i === 0));
      b.setAttribute('aria-label', 'Il ' + anno);
      b.textContent = anno;
      b.addEventListener('click', () => scegli(i));
      // Frecce destra e sinistra: e una fila di punti, ci si aspetta
      // di poterla percorrere da tastiera.
      b.addEventListener('keydown', e => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const dove = (i + (e.key === 'ArrowRight' ? 1 : -1) + tappe.length) % tappe.length;
        scegli(dove);
        linea.children[dove].focus();
      });
      linea.appendChild(b);
    });

    box.classList.add('pronte');
    scegli(0);
  })();

  /* ---------- ROSA --------------------------------------------- */

  const REPARTI = [
    { id: 'tutti',         nome: 'Tutti' },
    { id: 'portieri',      nome: 'Portieri' },
    { id: 'difensori',     nome: 'Difensori' },
    { id: 'centrocampisti', nome: 'Centrocampo' },
    { id: 'attaccanti',    nome: 'Attacco' },
    { id: 'icons',         nome: 'Icons' }
  ];

  let giocatori = [];
  let filtro = 'tutti';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function disegnaFiltri() {
    const box = document.getElementById('filtri');
    if (!box) return;
    box.innerHTML = REPARTI.map(r => {
      const n = r.id === 'tutti' ? giocatori.length : giocatori.filter(g => g.reparto === r.id).length;
      if (!n) return '';
      return '<button type="button" class="filtro" data-rep="' + r.id + '" aria-pressed="' +
             (filtro === r.id) + '">' + esc(r.nome) + ' · ' + n + '</button>';
    }).join('');
  }

  function disegnaRosa() {
    const box = document.getElementById('rosa');
    if (!box) return;
    const lista = filtro === 'tutti' ? giocatori : giocatori.filter(g => g.reparto === filtro);
    box.innerHTML = lista.map((g, i) => {
      const sfondo = "url('./immagini/" + g.img + "')";
      return '' +
        '<button type="button" class="scheda" data-i="' + giocatori.indexOf(g) + '" data-reveal>' +
          '<span class="scheda-mob-pos">' + esc(g.ruolo) + '</span>' +
          '<span class="scheda-testa">' +
            '<span class="scheda-riga">' +
              '<span class="pos">' + esc(g.ruolo) + '</span>' +
              '<span class="tagname">' + esc(g.reparto) + '</span>' +
            '</span>' +
            '<ul class="punti">' + g.punti.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
          '</span>' +
          '<span class="scheda-foto"><i style="background-image:' + sfondo + '"></i></span>' +
          '<span class="scheda-nome">' +
            '<span class="scheda-ep">' + esc(g.epiteto) + '</span>' +
            '<span class="scheda-nick">' + esc(g.nick) + '</span>' +
          '</span>' +
        '</button>';
    }).join('');
    rivela();
  }

  document.addEventListener('click', e => {
    const f = e.target.closest('.filtro');
    if (f) {
      filtro = f.dataset.rep;
      disegnaFiltri();
      disegnaRosa();
      return;
    }
    const s = e.target.closest('.scheda');
    if (s && stretto()) apriFoglio(giocatori[+s.dataset.i]);
  });

  /* La promessa viene tenuta da parte: l'area riservata deve poter
     aspettare la rosa per mostrare a ciascuno la propria foto, e non
     puo sapere se il caricamento e gia finito o no. */
  const rosaPronta = fetch('./rosa.json')
    .then(r => r.json())
    .then(d => {
      giocatori = d.giocatori || [];
      disegnaFiltri();
      disegnaRosa();
      return giocatori;
    })
    .catch(() => {
      const box = document.getElementById('rosa');
      if (box) box.innerHTML = '<p class="sottotesto">Non riesco a caricare la rosa. Ricarica la pagina.</p>';
      return [];
    });

  /* Accostamento fra ID di gioco e rosa. Il confronto ignora maiuscole
     e spazi ai bordi, esattamente come fa il server quando controlla
     l'ID all'accesso: se le due regole divergessero, uno entrerebbe nel
     sito ma non si riconoscerebbe nella propria scheda. */
  const idPiatto = v => String(v || '').trim().toLowerCase();
  const trovaGiocatore = id => {
    const k = idPiatto(id);
    if (!k) return null;
    /* Prima il nick, poi i nomi vecchi. L'ordine conta: se due schede
       si contendessero lo stesso nome, quella che ce l'ha come nick e
       quella giusta. */
    return giocatori.find(g => idPiatto(g.nick) === k)
        || giocatori.find(g => (g.altriId || []).some(a => idPiatto(a) === k))
        || null;
  };

  /* ---------- FOGLIO DETTAGLIO (telefono) ---------------------- */

  const bg = document.getElementById('foglioBg');
  const foglio = document.getElementById('foglio');

  function apriFoglio(g) {
    if (!g || !foglio) return;
    document.getElementById('foglioFoto').style.backgroundImage = "url('./immagini/" + g.img + "')";
    document.getElementById('foglioPos').textContent = g.ruolo;
    document.getElementById('foglioRep').textContent = g.reparto;
    document.getElementById('foglioEp').textContent = g.epiteto;
    document.getElementById('foglioNome').textContent = g.nick;
    document.getElementById('foglioPunti').innerHTML = g.punti.map(p => '<li>' + esc(p) + '</li>').join('');
    foglio.classList.add('aperto');
    bg.classList.add('aperto');
    document.body.style.overflow = 'hidden';
  }
  function chiudiFoglio() {
    if (!foglio) return;
    foglio.classList.remove('aperto');
    bg.classList.remove('aperto');
    document.body.style.overflow = '';
  }
  if (bg) bg.addEventListener('click', chiudiFoglio);
  const chiudi = document.getElementById('foglioChiudi');
  if (chiudi) chiudi.addEventListener('click', chiudiFoglio);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') chiudiFoglio(); });
  window.addEventListener('resize', () => { if (!stretto()) chiudiFoglio(); });

  /* ---------- IL CAMPO DEI RUOLI --------------------------------
     Lo usano in due: il modulo in "Unisciti", per scegliere, e la
     Gestione, per dire quali ruoli sono al completo. */

  /* IL 3-1-4-2, quello vero: le undici caselle della formazione,
     con le stesse identiche coordinate. La fonte e
     netlify/lib/formazione.mjs — se un giorno il modulo cambia, va
     cambiato li e ricopiato qui, perche questa tab e pubblica e non
     puo chiedere niente al server.

     Undici caselle e sette ruoli: tre difensori centrali sono la
     stessa cosa quando uno dice dove gioca, e due attaccanti pure.
     Si tocca la casella, si salva il ruolo — e se uno tocca due
     caselle dello stesso ruolo, il ruolo resta uno. */
  const RUOLI = [
    ['por',  'POR', 'Portiere',              50, 90],
    ['dcs',  'DC',  'Difensore centrale',    20, 67],
    ['dcc',  'DC',  'Difensore centrale',    50, 72],
    ['dcd',  'DC',  'Difensore centrale',    80, 67],
    ['cdc',  'CDC', 'Mediano',               50, 52],
    ['es',   'ES',  'Esterno sinistro',      11, 33],
    ['ccs',  'CC',  'Centrocampista',        37, 35],
    ['ccd',  'CC',  'Centrocampista',        63, 35],
    ['ed',   'ED',  'Esterno destro',        89, 33],
    ['atts', 'ATT', 'Attaccante',            33, 13],
    ['attd', 'ATT', 'Attaccante',            67, 13]
  ];

  function costruisciCampoRuoli(box) {
    RUOLI.forEach(([casella, sigla, nome, x, y]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'casella';
      b.dataset.v = casella;
      b.dataset.ruolo = nome;
      b.style.left = x + '%';
      b.style.top  = y + '%';

      const cerchio = document.createElement('span');
      cerchio.className = 'casella-cerchio';
      const s = document.createElement('span');
      s.className = 'ruolo-sigla';
      s.textContent = sigla;

      const pieno = document.createElement('span');
      pieno.className = 'casella-pieno';
      pieno.textContent = 'pieno';

      cerchio.append(s, pieno);
      b.appendChild(cerchio);
      box.appendChild(b);
    });
  }

  /* I nomi dei ruoli senza doppioni: undici caselle, sette ruoli. */
  const NOMI_RUOLI = [...new Set(RUOLI.map(r => r[2]))];

  /* ---------- MODULO CANDIDATURA: quattro passi ---------------- */

  const wizard = document.getElementById('wizard');
  if (wizard) (function () {

    const AIUTO = {
      PlayStation: 'Il tuo PSN ID (PlayStation Network)',
      Xbox:        'Il tuo Xbox Gamertag',
      PC:          'Il tuo ID Origin, Steam o Epic Games'
    };
    // Competizioni reali in cui si puo aver militato, con le rispettive
    // divisioni: sono quelle del form precedente alla rifacitura grafica,
    // dove la scelta avveniva in un menu a tendina annidato.
    const COMP_GRUPPI = [
      ['FVPA',            ['Serie A', 'Serie B', 'Serie C']],
      ['FVPA San Marino', ['Serie A', 'Serie B']],
      ['Eludo',           ['Serie A', 'Serie B', 'Serie C', 'Serie D']],
      ['VPG',             ['Serie A', 'Serie B', 'Serie C', 'Serie D1', 'Serie D2']]
    ];
    // valore salvato e inviato: "FVPA — Serie A", cosi resta leggibile
    // nella mail senza dover ricostruire il gruppo di appartenenza
    const COMP = COMP_GRUPPI.reduce((acc, g) =>
      acc.concat(g[1].map(d => g[0] + ' — ' + d)), []);
    const GIORNI = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Weekend'];

    const dati = { piatt: '', id: '', ruoli: [], comp: [], club: [], giorni: [], tel: '', note: '' };
    let passo = 1;
    const TOT = 4;

    const $ = id => document.getElementById(id);

    /* I ruoli dove la squadra e al completo, decisi dal capitano in
       Gestione. Finche il server non risponde — o se non risponde —
       restano tutti aperti: il controllo vero lo rifa lui all'invio. */
    let chiusi = [];

    function segnaChiusi(elenco) {
      chiusi = NOMI_RUOLI.filter(r => Array.isArray(elenco) && elenco.includes(r));
      // Chi aveva gia scelto un ruolo che nel frattempo si e riempito
      // se lo ritrova tolto, e gli si dice perche.
      const persi = RUOLI.filter(r => dati.ruoli.includes(r[0]) && chiusi.includes(r[2]));
      dati.ruoli = dati.ruoli.filter(v => !persi.some(r => r[0] === v));
      disegnaCampoRuoli();
      if (persi.length) {
        $('esito').textContent = persi[0][2] + ': adesso siamo al completo, scegli un altro ruolo.';
        $('esito').style.color = '#ff9a4d';
      }
    }

    async function caricaChiusi() {
      try {
        const r = await fetch('/api/candidature/ruoli');
        if (r.ok) segnaChiusi((await r.json()).chiusi);
      } catch { /* restano com'erano */ }
    }

    const tuttiPieni = () => chiusi.length === NOMI_RUOLI.length;

    // etichetta: se passata, e cio che si legge sul pulsante; il valore
    // salvato resta quello completo in data-v
    function chip(testo, attivo, extra, etichetta) {
      return '<button type="button" class="chip' + (extra || '') + '" data-v="' + esc(testo) +
             '" aria-pressed="' + attivo + '">' + esc(etichetta || testo) + '</button>';
    }

    function disegna() {
      disegnaCampoRuoli();
      // raggruppate per lega, come nel menu del form precedente: con
      // quattordici voci di fila non si capirebbe a quale lega appartengono
      $('comp').innerHTML = COMP_GRUPPI.map(g =>
        '<div class="comp-gruppo"><span class="comp-lega">' + esc(g[0]) + '</span>' +
        '<div class="comp-voci">' +
        g[1].map(d => {
          const valore = g[0] + ' — ' + d;
          return chip(valore, dati.comp.includes(valore), ' comp-chip', d);
        }).join('') +
        '</div></div>').join('');
      $('giorni').innerHTML = GIORNI.map(g => chip(g, dati.giorni.includes(g), ' quadra')).join('');
      disegnaClub();
      $('idAiuto').textContent = AIUTO[dati.piatt] || '';
      [...$('piatt').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.piatt === dati.piatt));
    }

    function disegnaClub() {
      $('clubList').innerHTML = dati.club.map(c =>
        '<button type="button" class="chip tolgo" data-club="' + esc(c) + '">' + esc(c) + ' ✕</button>').join('');
    }

    /* Dentro il modulo viaggiano le caselle, che sono le chiavi dei
       bottoni sul campo; fuori — riepilogo, mail, archivio, messaggio
       su WhatsApp — deve uscire il ruolo per esteso. «Si è candidato
       come dcs» non lo scriverebbe nessuno.

       Senza doppioni: chi tocca due caselle di difesa gioca in un
       ruolo solo, e scriverlo due volte sarebbe una svista che si
       vede. */
    const ruoliPerEsteso = () =>
      [...new Set(RUOLI.filter(r => dati.ruoli.includes(r[0])).map(r => r[2]))];

    function riepilogo() {
      const righe = [
        ['Piattaforma', dati.piatt || '—'],
        ['ID player', dati.id || '—'],
        ['Ruoli', ruoliPerEsteso().join(', ') || '—'],
        ['Competizioni', dati.comp.join(', ') || '—'],
        ['Club', dati.club.join(', ') || '—'],
        ['Giorni', dati.giorni.join(', ') || '—']
      ];
      $('riepilogo').innerHTML = righe.map(r =>
        '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>').join('');
    }

    /* Il campo si costruisce una volta sola: ridisegnarlo a ogni tocco
       distruggerebbe il bottone appena premuto, e con lui il fuoco da
       tastiera. Dopo, si accende e si spegne e basta. */
    function disegnaCampoRuoli() {
      const box = $('ruoli');

      if (!box.children.length) costruisciCampoRuoli(box);

      /* aria-disabled e non disabled: un bottone disabilitato non sente
         il tocco, e chi prova a sceglierlo non saprebbe mai perche. */
      [...box.children].forEach(b => {
        const pieno = chiusi.includes(b.dataset.ruolo);
        b.classList.toggle('pieno-ruolo', pieno);
        b.setAttribute('aria-disabled', String(pieno));
        b.setAttribute('aria-label', b.dataset.ruolo + (pieno ? ', al completo' : ''));
        b.setAttribute('aria-pressed', String(dati.ruoli.includes(b.dataset.v)));
      });

      $('nRuoli').textContent = dati.ruoli.length;

      /* Sotto il campo si scrive per esteso solo quello che si e scelto,
         che e l'unica cosa che serve leggere. */
      $('ruoliScelti').textContent = ruoliPerEsteso().join(' · ');
    }

    function vai(n) {
      passo = Math.min(TOT, Math.max(1, n));
      document.querySelectorAll('.wiz-pass').forEach(s =>
        s.classList.toggle('attivo', +s.dataset.pass === passo));
      document.querySelectorAll('.passo').forEach(p => {
        const i = +p.dataset.p;
        p.classList.toggle('attivo', i === passo);
        p.classList.toggle('fatto', i < passo);
      });
      $('barra').style.width = ((passo - 1) / (TOT - 1) * 100) + '%';
      $('indietro').hidden = passo === 1;
      $('avanti').hidden = passo === TOT;
      $('invia').hidden = passo !== TOT;
      $('esito').textContent = '';
      if (passo === TOT) riepilogo();
      if (passo === 2) caricaChiusi();
      wizard.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function valida() {
      const esito = $('esito');
      if (passo === 1 && !dati.piatt) { esito.textContent = 'Scegli la piattaforma per continuare.'; esito.style.color = '#ff9a4d'; return false; }
      if (passo === 1 && !dati.id.trim()) { esito.textContent = 'Serve il tuo ID player.'; esito.style.color = '#ff9a4d'; $('idPlayer').focus(); return false; }
      if (passo === 2 && !dati.ruoli.length) { esito.textContent = tuttiPieni() ? 'Adesso siamo al completo in tutti i ruoli.' : 'Indica almeno un ruolo.'; esito.style.color = '#ff9a4d'; return false; }
      return true;
    }

    wizard.addEventListener('click', e => {
      const p = e.target.closest('[data-piatt]');
      if (p) { dati.piatt = p.dataset.piatt; disegna(); return; }

      const c = e.target.closest('[data-club]');
      if (c) { dati.club = dati.club.filter(x => x !== c.dataset.club); disegnaClub(); return; }

      /* Il campo dei ruoli e le due file di bottoncini sotto sono la
         stessa cosa per chi tocca: si accende, si spegne, e il massimo
         di due vale uguale. */
      const ch = e.target.closest('.casella[data-v], .chip');
      if (ch && ch.dataset.v) {
        const v = ch.dataset.v;
        const dove = ch.closest('#ruoli') ? 'ruoli' : ch.closest('#comp') ? 'comp' : 'giorni';
        const lista = dati[dove];
        if (dove === 'ruoli' && chiusi.includes(ch.dataset.ruolo)) {
          // Il perche e gia scritto nel cerchio: basta farlo notare.
          ch.classList.remove('scossa');
          void ch.offsetWidth;          // senza, la seconda volta non si muove
          ch.classList.add('scossa');
          return;
        }
        const i = lista.indexOf(v);
        if (i > -1) lista.splice(i, 1);
        else if (dove === 'ruoli' && lista.length >= 2) {
          $('esito').textContent = 'Massimo due ruoli: deseleziona prima uno.';
          $('esito').style.color = '#ff9a4d';
          return;
        } else lista.push(v);
        // aggiorno solo il pulsante toccato: ridisegnare tutta la lista
        // distruggerebbe i nodi, perdendo il fuoco da tastiera
        ch.setAttribute('aria-pressed', lista.includes(v));
        if (dove === 'ruoli') disegnaCampoRuoli();
        $('esito').textContent = '';
      }
    });

    $('clubAdd').addEventListener('click', aggiungiClub);
    $('clubIn').addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); aggiungiClub(); }
    });
    function aggiungiClub() {
      const v = $('clubIn').value.trim();
      if (!v || dati.club.includes(v)) return;
      dati.club.push(v);
      $('clubIn').value = '';
      disegnaClub();
    }

    $('idPlayer').addEventListener('input', e => { dati.id = e.target.value; });
    $('telefono').addEventListener('input', e => { dati.tel = e.target.value; });
    $('note').addEventListener('input', e => { dati.note = e.target.value; });

    $('avanti').addEventListener('click', () => { if (valida()) vai(passo + 1); });
    $('indietro').addEventListener('click', () => vai(passo - 1));

    if (window.emailjs) emailjs.init('gYs-un27FZbB_6GZc');

    /* Il modulo ha finito il suo lavoro: sparisce, e resta il grazie.
       Lasciare i passi e i bottoni li sotto inviterebbe a rimandare la
       stessa candidatura una seconda volta. */
    function ringrazia() {
      $('passi').hidden = true;
      document.querySelector('.barra').hidden = true;
      document.querySelector('.wiz-corpo').hidden = true;
      document.querySelector('.wiz-piede').hidden = true;

      const dove = dati.tel && dati.tel.trim()
        ? 'al numero che ci hai lasciato'
        : 'sui social, visto che non ci hai lasciato un numero';

      const t = $('grazieTesto');
      t.textContent = '';
      t.append(
        'Ce l’abbiamo, ',
        Object.assign(document.createElement('b'), { textContent: dati.id.trim() }),
        '. La leggiamo davvero, una per una: se c’è spazio nel tuo ruolo ti scriviamo noi ' +
        dove + '. Se non lo facciamo subito non vuol dire di no — vuol dire che in quel ' +
        'ruolo adesso siamo pieni.'
      );

      $('grazie').hidden = false;
      $('grazie').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    $('invia').addEventListener('click', async () => {
      const btn = $('invia'), esito = $('esito');

      // Rete di sicurezza: nascondere il pulsante non basta a impedire
      // l'invio. Qui si verifica di essere davvero all'ultimo passo e che
      // i dati obbligatori ci siano, qualunque cosa mostri l'interfaccia.
      if (passo !== TOT) {
        esito.textContent = 'Completa prima tutti i passi.';
        esito.style.color = '#ff9a4d';
        return;
      }
      const mancanti = [];
      if (!dati.piatt) mancanti.push('la piattaforma');
      if (!dati.id.trim()) mancanti.push("l'ID player");
      if (!dati.ruoli.length) mancanti.push('almeno un ruolo');
      if (mancanti.length) {
        esito.textContent = 'Manca ' + mancanti.join(', ') + '.';
        esito.style.color = '#ff9a4d';
        vai(mancanti[0] === 'almeno un ruolo' ? 2 : 1);
        return;
      }

      btn.disabled = true;
      const testo = btn.textContent;
      btn.textContent = 'Invio in corso…';
      esito.textContent = '';

      /* Due strade verso la stessa notizia, e si prova prima la
         nostra: la mail puo finire nello spam o perdersi, l'archivio
         no. Se il salvataggio va storto si manda comunque la mail —
         una candidatura ricevita male e sempre meglio di una
         candidatura persa. */
      let salvata = false;
      try {
        const r = await fetch('/api/candidature/invia', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            id: dati.id, piattaforma: dati.piatt, ruoli: ruoliPerEsteso(),
            comp: dati.comp, club: dati.club, giorni: dati.giorni,
            telefono: dati.tel, note: dati.note
          })
        });
        salvata = r.ok;
        /* Il ruolo si e riempito mentre compilava. Non e un guasto,
           quindi la mail non parte: si torna al campo a sceglierne un
           altro, con tutto il resto gia scritto. */
        if (r.status === 409) {
          const d = await r.json().catch(() => ({}));
          btn.disabled = false;
          btn.textContent = testo;
          segnaChiusi(d.chiusi);
          vai(2);
          esito.textContent = d.errore || 'Quel ruolo adesso è al completo: scegline un altro.';
          esito.style.color = '#ff9a4d';
          return;
        }
      } catch { /* si prosegue con la mail */ }

      if (!window.emailjs) {
        btn.disabled = false;
        btn.textContent = testo;
        if (salvata) { ringrazia(); }
        else {
          esito.textContent = 'Invio non riuscito. Riprova fra un minuto, o scrivici sui social: ti rispondiamo lo stesso.';
          esito.style.color = '#ff9a4d';
        }
        return;
      }

      try {
        await emailjs.send('Angelica70', 'template_atxhyt9', {
          from_email: 'candidatura@monacishaolin.com',
          platform: dati.piatt || 'Non specificata',
          player_id: dati.id || 'Non specificato',
          selected_roles: ruoliPerEsteso().map(r => '- ' + r).join('\n') || 'Nessun ruolo selezionato',
          selected_competitions: dati.comp.map(c => '- ' + c).join('\n') || 'Nessuna competizione',
          clubs: dati.club.map(c => '- ' + c).join('\n') || 'Nessun club',
          available_days: dati.giorni.map(g => '- ' + g).join('\n') || 'Nessun giorno',
          phone: dati.tel || 'Non specificato',
          additional_info: dati.note || 'Nessuna informazione aggiuntiva'
        });
        ringrazia();
      } catch (err) {
        // La mail non e partita, ma se la candidatura e nel nostro
        // archivio la persona non e persa: non la si manda via.
        // La mail non e partita, ma se la candidatura e nel nostro
        // archivio la persona non e persa: si ringrazia lo stesso,
        // perche e vero che l'abbiamo ricevuta.
        if (salvata) { ringrazia(); }
        else {
          esito.textContent = 'Invio non riuscito. Riprova fra un minuto, o scrivici sui social: ti rispondiamo lo stesso.';
          esito.style.color = '#ff9a4d';
        }
      } finally {
        btn.disabled = false;
        btn.textContent = testo;
      }
    });

    document.addEventListener('unisciti:aperta', caricaChiusi);
    disegna();
    vai(1);
  })();

  /* ---------- AREA RISERVATA -----------------------------------
     Qui non c'e nessun controllo di sicurezza: e tutto lato server,
     in netlify/functions/area.mjs. Questo codice si limita a mostrare
     cio che il server risponde. Chiunque puo falsificare quello che
     succede in questa pagina, ma non puo falsificare il cookie di
     sessione, ed e quello a decidere.

     La tab si sveglia da sola: mostra() emette 'area:aperta', cosi
     la chiamata al server parte solo se qualcuno entra davvero qui,
     non a ogni caricamento del sito. */

  (function areaRiservata() {
    const $ = id => document.getElementById(id);
    if (!$('tab-area')) return;

    const AIUTO_ID = {
      PlayStation: 'Il tuo PSN ID (PlayStation Network)',
      Xbox:        'Il tuo Xbox Gamertag',
      PC:          'Il tuo ID Origin, Steam o Epic Games'
    };

    let avviata = false;
    let piattaforma = '';
    let ioSono = null;      // l'utente della sessione, quando c'e

    /* L'indirizzo riservato non e una difesa — chi lo scopre non guadagna
       niente, a fermarlo e la password. Serve a non mettere davanti ai
       membri un campo che non li riguarda, e a tenere il pannello fuori
       dal menu. Il modulo e lo stesso, cambia solo cosa si vede. */
    const modoAdmin = () => /nimda/.test(location.pathname);

    function vestiDaAdmin() {
      $('arAccChiave').hidden = false;
      $('arAccTit').textContent = 'Accesso amministratore';
      $('arAccSub').textContent = 'Email, ID di gioco e la password del pannello.';
      // La registrazione resta raggiungibile: e l'unico modo di creare
      // il primo account admin, e senza il campo password fallirebbe.
      $('arRegChiave').hidden = false;
      $('arRegTit').textContent = 'Crea l’account amministratore';
      $('arRegSub').textContent = 'Serve la password del pannello. Da fare una volta sola.';
    }

    /* ---- dialogo col server ---- */

    async function chiama(indirizzo, corpo) {
      const opzioni = { credentials: 'same-origin', method: corpo === undefined ? 'GET' : 'POST' };
      if (corpo !== undefined && corpo !== null) {
        opzioni.headers = { 'content-type': 'application/json' };
        opzioni.body = JSON.stringify(corpo);
      }
      let risposta;
      try {
        risposta = await fetch(indirizzo, opzioni);
      } catch {
        return { ok: false, stato: 0, dati: { errore: 'Connessione non riuscita. Riprova.' } };
      }
      let dati = {};
      try { dati = await risposta.json(); } catch { /* risposta senza corpo */ }
      return { ok: risposta.ok, stato: risposta.status, dati };
    }

    const api     = (azione, corpo) => chiama('/api/area/' + azione, corpo);
    const apiConv = (azione, corpo) => chiama('/api/convocazioni/' + azione, corpo);

    /* ---- schermate ---- */

    const SCHERMATE = ['arCarico', 'arOspite', 'arAvviso', 'arDentro'];
    function schermata(quale) {
      SCHERMATE.forEach(id => { $(id).hidden = (id !== quale); });
    }

    function esito(elemento, testo, buono) {
      elemento.textContent = testo || '';
      elemento.style.color = buono ? '#7fd6a0' : '#ff9a4d';
    }

    function avviso(segno, titolo, testo) {
      $('arAvvisoSegno').textContent = segno;
      $('arAvvisoTit').textContent = titolo;
      $('arAvvisoTesto').textContent = testo;
      $('arAvvisoRiprova').hidden = true;
      schermata('arAvviso');
    }

    /* ---- linguette accedi / registrati ---- */

    document.querySelectorAll('#arOspite .ar-linguetta').forEach(linguetta => {
      linguetta.addEventListener('click', () => {
        const quale = linguetta.dataset.modulo;
        document.querySelectorAll('#arOspite .ar-linguetta').forEach(l => {
          const attiva = l === linguetta;
          l.classList.toggle('attiva', attiva);
          l.setAttribute('aria-selected', String(attiva));
        });
        $('arFormAccedi').hidden   = quale !== 'accedi';
        $('arFormRegistra').hidden = quale !== 'registra';
      });
    });

    $('arAvvisoIndietro').addEventListener('click', () => schermata('arOspite'));

    /* ---- scelta della piattaforma ---- */

    $('arPiatt').addEventListener('click', e => {
      const bottone = e.target.closest('button[data-piatt]');
      if (!bottone) return;
      piattaforma = bottone.dataset.piatt;
      [...$('arPiatt').children].forEach(b =>
        b.setAttribute('aria-pressed', String(b.dataset.piatt === piattaforma)));
      $('arRegIdAiuto').textContent = AIUTO_ID[piattaforma] || '';
      $('arRegId').placeholder = 'Il tuo ID su ' + piattaforma;
    });

    /* ---- accesso ---- */

    $('arFormAccedi').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('arAccInvia'), box = $('arAccEsito');
      const email = $('arAccEmail').value.trim();
      const idGioco = $('arAccId').value.trim();
      const password = $('arAccPassword').value;

      if (!email || !idGioco) { esito(box, 'Inserisci email e ID di gioco.'); return; }

      btn.disabled = true;
      const testo = btn.textContent;
      btn.textContent = 'Verifico…';
      esito(box, '');

      const r = await api('accedi', { email, idGioco, password });

      btn.disabled = false;
      btn.textContent = testo;

      if (r.ok) {
        $('arAccId').value = '';
        $('arAccPassword').value = '';
        return entra(r.dati.utente);
      }
      // Account amministratore raggiunto dall'indirizzo normale: invece
      // di un errore incomprensibile, si scopre il campo che manca.
      if (r.dati.stato === 'serve-password') {
        vestiDaAdmin();
        $('arAccPassword').focus();
        esito(box, 'Questo account richiede la password del pannello.');
        return;
      }
      if (r.dati.stato === 'in-attesa') {
        return avviso('⏳', 'Richiesta ancora in attesa',
          'Il tuo account esiste ma non e stato ancora approvato. Ti avvisiamo appena un amministratore decide.');
      }
      if (r.dati.stato === 'rifiutato') {
        return avviso('⛔', 'Richiesta rifiutata',
          'Questo account non e stato abilitato. Se pensi ci sia un errore, scrivici sui social.');
      }
      esito(box, r.dati.errore || 'Accesso non riuscito.');
    });

    /* ---- registrazione ---- */

    $('arFormRegistra').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('arRegInvia'), box = $('arRegEsito');
      const email = $('arRegEmail').value.trim();
      const idGioco = $('arRegId').value.trim();

      // Controlli anche qui, non per sicurezza ma per non far fare
      // un giro a vuoto al server su errori evidenti.
      if (!email)             { esito(box, 'Inserisci la tua email.'); return; }
      if (!piattaforma)       { esito(box, 'Scegli la piattaforma su cui giochi.'); return; }
      if (idGioco.length < 2) { esito(box, 'Inserisci il tuo ID di gioco.'); return; }

      btn.disabled = true;
      const testo = btn.textContent;
      btn.textContent = 'Invio…';
      esito(box, '');

      // Vuota per i membri: il server la esige solo se l'indirizzo e
      // quello dell'amministratore.
      const password = $('arRegPassword').value;

      const r = await api('registrati', { email, piattaforma, idGioco, password });

      btn.disabled = false;
      btn.textContent = testo;

      if (!r.ok) { esito(box, r.dati.errore || 'Registrazione non riuscita.'); return; }

      $('arFormRegistra').reset();
      piattaforma = '';
      [...$('arPiatt').children].forEach(b => b.setAttribute('aria-pressed', 'false'));
      $('arRegIdAiuto').textContent = '';

      // L'amministratore e gia dentro: il server gli ha dato la sessione.
      if (r.dati.utente && r.dati.utente.stato === 'approvato') return entra(r.dati.utente);

      avviso('📨', 'Richiesta inviata',
        'Un amministratore ha ricevuto la tua richiesta. Da qui in poi ti riconosciamo: appena viene approvata entri da solo, senza rifare l’accesso.');
    });

    /* ---- dentro ---- */

    const ETICHETTA = {
      giocatore: 'Giocatore',
      capitano: 'Capitano',
      amministrazione: 'Amministrazione'
    };

    /* La scheda di bentornato. La foto arriva dalla rosa pubblica
       accostando l'ID di gioco al nick: nessun dato nuovo da tenere
       aggiornato in due posti, e chi entra si vede subito in faccia. */
    function vestiBentornato(utente) {
      const ritratto = $('arBentornato').querySelector('.ben-ritratto');

      $('benNick').textContent     = utente.idGioco;
      $('benIniziale').textContent = (utente.idGioco || '?').trim().charAt(0).toUpperCase();

      const targhe = $('benTarghe');
      targhe.textContent = '';
      const targa = (testo, acceso) => {
        const s = document.createElement('span');
        s.className = 'targa' + (acceso ? ' acc' : '');
        s.textContent = testo;
        targhe.appendChild(s);
      };

      /* Sotto il nome resta solo l'incarico: ruolo in campo,
         piattaforma e ID sono nella tab Profilo, e qui rubavano lo
         spazio ai due bottoni dell'allenamento. */
      const inc = utente.incarico || 'giocatore';
      if (inc !== 'giocatore') targa(ETICHETTA[inc], true);
      if (utente.ruolo === 'admin') targa('Amministratore', true);

      rosaPronta.then(() => {
        const g = trovaGiocatore(utente.idGioco);

        if (g) {
          $('benFoto').style.backgroundImage = "url('./immagini/" + g.img + "')";
          ritratto.classList.add('con-foto');
          $('benNota').hidden = true;
        } else {
          ritratto.classList.remove('con-foto');
          $('benFoto').style.backgroundImage = '';
          $('benNota').hidden = false;
          $('benNota').textContent =
            'Il tuo ID di gioco non compare fra quelli della rosa sul sito, ' +
            'quindi non ho una foto da metterti qui. Se dovrebbe esserci, dillo a un amministratore.';
        }
      });
    }

    /* ---- tab interne ---- */

    const PANNELLI = ['convocazioni', 'formazione', 'campionato', 'annunci', 'profilo', 'gestione'];

    function pannello(quale) {
      aperto = quale;
      PANNELLI.forEach(p => {
        const sez = $('pan-' + p);
        if (sez) sez.hidden = p !== quale;
      });
      document.querySelectorAll('.ar-sotto-voce').forEach(v => {
        const attiva = v.dataset.pannello === quale;
        v.classList.toggle('attiva', attiva);
        v.setAttribute('aria-selected', String(attiva));
      });
    }

    document.querySelectorAll('.ar-sotto-voce').forEach(voce => {
      voce.addEventListener('click', () => {
        pannello(voce.dataset.pannello);
        // Ogni pannello si rilegge quando lo si apre: le cose
        // succedono mentre lo si teneva chiuso.
        rinfresca();
      });
    });

    /* ---- rinfresco ----------------------------------------------
       L'area riservata e roba viva: mentre uno la guarda, un altro
       risponde presente, un terzo scrive in bacheca, un quarto chiede
       di entrare. Finche non si rilegge, la pagina racconta com'era il
       mondo nell'istante in cui e stata aperta — ed e per questo che
       sembrava servisse chiudere e riaprire l'app per vedere le
       novita.

       Si rilegge in tre momenti: quando si apre un pannello, quando si
       torna sull'app dopo averla lasciata, e ogni mezzo minuto mentre
       la si tiene aperta.

       Si rilegge solo il pannello che si sta guardando. Leggerli tutti
       e quattro sarebbe lavoro buttato: gli altri tre li si rilegge
       comunque nel momento in cui li si apre.

       Le riletture automatiche sono silenziose — non spengono i
       bottoni "Aggiorna", non svuotano le liste per poi riempirle —
       perche una cosa che succede da sola non deve farsi notare. */

    let aperto = 'convocazioni';
    const OGNI_QUANTO = 30000;

    function rinfresca(zitto) {
      if (!ioSono) return;                                  // non e entrato nessuno
      if (document.hidden) return;                          // app in secondo piano
      if ($('arDentro').hidden) return;                     // non e la schermata di dentro
      const tab = document.getElementById('tab-area');
      if (tab && !tab.classList.contains('attiva')) return; // si sta guardando un'altra tab

      if (aperto === 'convocazioni')    convocazioni.ricarica();
      else if (aperto === 'formazione') formazione.ricarica();
      else if (aperto === 'campionato') campionato.apri(zitto);
      else if (aperto === 'annunci')    annunci.apri(zitto);
      else if (aperto === 'gestione')   { caricaRichieste(zitto); caricaCandidature(zitto); caricaRuoli(zitto); }
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) rinfresca(true);
    });
    setInterval(() => rinfresca(true), OGNI_QUANTO);

    function entra(utente) {
      ioSono = utente;
      $('arProfEmail').textContent    = utente.email;
      $('arProfPiatt').textContent    = utente.piattaforma;
      $('arProfId').textContent       = utente.idGioco;
      $('arProfRuolo').textContent    = utente.ruolo === 'admin' ? 'Amministratore' : 'Membro';
      $('arProfIncarico').textContent = ETICHETTA[utente.incarico || 'giocatore'];

      /* La gestione la vedono anche capitano e amministrazione: sono
         le stesse persone che convocano, ed e lo stesso mestiere —
         chi decide chi gioca decide anche chi entra. Gli incarichi e
         la cancellazione definitiva restano dell'amministratore, e
         infatti quei comandi sotto non gli compaiono nemmeno. */
      const gestisce = utente.ruolo === 'admin' ||
        utente.incarico === 'capitano' || utente.incarico === 'amministrazione';
      $('arVoceGestione').hidden = !gestisce;
      $('arPannelloEti').textContent = utente.ruolo === 'admin'
        ? 'Pannello amministratore'
        : (utente.incarico === 'capitano' ? 'Pannello capitano' : 'Pannello amministrazione');
      // L'introduzione spiega come si entra: a chi e gia dentro toglie
      // solo spazio in cima, e quello spazio serve ai due bottoni.
      $('arIntro').hidden = true;
      vestiBentornato(utente);
      schermata('arDentro');

      /* Una spinta all’orologio, di nascosto.

         Le funzioni programmate di Netlify risultano registrate ma
         non vengono mai chiamate, e per cinque giorni non e partita
         una notifica. La sveglia vera e un’azione su GitHub; questa e
         la rete sotto: chi apre l’area riservata sveglia l’orologio
         senza accorgersene.

         Non e affidabile — se alle 8:30 nessuno apre il sito, nessuno
         lo sveglia — ma copre da subito il momento in cui l’app la
         aprono tutti, cioe la sera. E non puo mandare niente due
         volte: il segno di spunta e per giornata e per fascia.

         Si ignora l’esito di proposito: chi e appena entrato non ha
         chiesto un rapporto sull’orologio. */
      chiama('/api/orologio/batti', {}).catch(() => {});

      /* La notifica di un annuncio porta a ?tab=annunci: chi la tocca
         deve trovarsi davanti quello che ha appena letto, non le
         convocazioni. E solo un suggerimento su quale pannello aprire —
         non autentica niente e non salta nessun controllo. */
      const chiesta = new URLSearchParams(location.search).get('tab');
      /* La gestione si apre da un link solo a chi la puo vedere: la
         notifica di una candidatura ci porta dentro, ma a un
         giocatore quel pannello non esiste e mandarcelo lo
         lascerebbe davanti a una pagina vuota. */
      const ammessa = PANNELLI.includes(chiesta) && (chiesta !== 'gestione' || gestisce);
      const dove = ammessa ? chiesta : 'convocazioni';

      pannello(dove);
      if (dove === 'annunci') annunci.apri();

      if (gestisce) { caricaRichieste(); caricaCandidature(true); caricaRuoli(true); }
      convocazioni.avvia(utente);
    }

    $('arEsci').addEventListener('click', async () => {
      await api('esci', {});
      ioSono = null;
      // Chi esce torna a essere uno di fuori: l'introduzione riappare.
      $('arIntro').hidden = false;
      convocazioni.chiudi();
      annunci.chiudi();
      campionato.chiudi();
      $('arFormAccedi').reset();
      schermata('arOspite');
    });

    /* ---- pannello amministratore ----
       Le righe si costruiscono con createElement e textContent: email e
       ID di gioco li scrive chi si registra, e con innerHTML basterebbe
       un ID fatto di tag per eseguire codice nel browser dell'admin. */

    function riga(utente, azioni, conIncarico) {
      const el = document.createElement('div');
      el.className = 'ar-voce';

      const info = document.createElement('div');
      info.className = 'ar-voce-info';

      const mail = document.createElement('b');
      mail.textContent = utente.email;

      const meta = document.createElement('span');
      const quando = new Date(utente.creato).toLocaleDateString('it-IT',
        { day: '2-digit', month: 'short', year: 'numeric' });
      meta.textContent = utente.piattaforma + ' · ' + utente.idGioco + ' · ' + quando;

      info.append(mail, meta);

      const gruppo = document.createElement('div');
      gruppo.className = 'ar-voce-azioni';

      /* Correggere l'ID di gioco. Lo scrive la persona quando si
         registra, e chi sbaglia una lettera se la porta dietro
         dappertutto: rosa, convocazioni, campo, mail.

         Chi e connesso NON viene buttato fuori: il gettone di sessione
         contiene l'email, non l'ID, e l'utente si rilegge per email a
         ogni richiesta. L'ID serve a entrare, non a restare dentro. */
      const soloAdmin = ioSono && ioSono.ruolo === 'admin';

      const idBtn = document.createElement('button');
      idBtn.type = 'button';
      idBtn.className = 'ar-mini';
      idBtn.textContent = 'Cambia ID';
      idBtn.addEventListener('click', async () => {
        const nuovo = prompt(
          'ID di gioco di ' + utente.email + '\n\n' +
          'Chi è connesso resta connesso: userà quello nuovo al prossimo accesso.',
          utente.idGioco);
        if (nuovo === null) return;

        const pulito = nuovo.trim();
        if (pulito === utente.idGioco) return;

        idBtn.disabled = true;
        const r = await api('id', { email: utente.email, idGioco: pulito });
        idBtn.disabled = false;

        if (!r.ok) { alert(r.dati.errore || 'Non sono riuscito a cambiarlo.'); return; }

        utente.idGioco = r.dati.utente.idGioco;
        meta.textContent = utente.piattaforma + ' · ' + utente.idGioco + ' · ' + quando;

        // Se l'admin ha corretto il proprio ID, la sua scheda di
        // bentornato e la sua foto devono aggiornarsi subito.
        if (ioSono && utente.email === ioSono.email) {
          ioSono.idGioco = utente.idGioco;
          $('arProfId').textContent = utente.idGioco;
          vestiBentornato(ioSono);
        }
      });
      gruppo.appendChild(idBtn);

      /* L'incarico si cambia da un menu invece che da tre bottoni: le
         voci sono poche ma si escludono a vicenda, e un menu dice da
         solo qual e quella in vigore. Compare solo sugli approvati:
         nominare capitano qualcuno che non puo ancora entrare sarebbe
         una promessa a vuoto. */
      if (conIncarico && soloAdmin) {
        const menu = document.createElement('select');
        menu.className = 'ar-incarico';
        menu.setAttribute('aria-label', 'Incarico di ' + utente.email);
        [['giocatore', 'Giocatore'],
         ['capitano', 'Capitano'],
         ['amministrazione', 'Amministrazione']].forEach(([v, t]) => {
          const o = document.createElement('option');
          o.value = v; o.textContent = t;
          o.selected = (utente.incarico || 'giocatore') === v;
          menu.appendChild(o);
        });
        menu.addEventListener('change', async () => {
          menu.disabled = true;
          const r = await api('incarico', { email: utente.email, incarico: menu.value });
          menu.disabled = false;
          if (!r.ok) {
            alert(r.dati.errore || 'Non sono riuscito a cambiare l\'incarico.');
            menu.value = utente.incarico || 'giocatore';
            return;
          }
          utente.incarico = menu.value;
          // Se l'admin ha cambiato il proprio incarico, la scheda di
          // bentornato e le convocazioni devono accorgersene subito.
          if (ioSono && utente.email === ioSono.email) {
            ioSono.incarico = menu.value;
            $('arProfIncarico').textContent = ETICHETTA[menu.value];
            vestiBentornato(ioSono);
            convocazioni.avvia(ioSono);
          }
        });
        gruppo.appendChild(menu);
      }

      azioni.forEach(([etichetta, esitoAzione, stile]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ar-mini' + (stile ? ' ' + stile : '');
        b.textContent = etichetta;
        b.addEventListener('click', () => decidi(utente.email, esitoAzione, b));
        gruppo.appendChild(b);
      });

      el.append(info, gruppo);
      return el;
    }

    function riempi(contenitore, utenti, azioni, vuoto, conIncarico) {
      contenitore.textContent = '';
      if (!utenti.length) {
        const p = document.createElement('p');
        p.className = 'ar-vuoto';
        p.textContent = vuoto;
        contenitore.appendChild(p);
        return;
      }
      utenti.forEach(u => contenitore.appendChild(riga(u, azioni, conIncarico)));
    }

    async function caricaRichieste(zitto) {
      const btn = $('arAggiorna');
      if (!zitto) btn.disabled = true;
      const r = await api('richieste');
      if (!zitto) btn.disabled = false;
      if (!r.ok) return;

      const { attesa, approvati, rifiutati } = r.dati;
      $('arContaAttesa').textContent     = attesa.length;
      $('arContaApprovati').textContent  = approvati.length;
      $('arContaRifiutati').textContent  = rifiutati.length;

      riempi($('arListaAttesa'), attesa,
        [['Approva', 'approva', 'si'], ['Rifiuta', 'rifiuta', 'no']],
        'Nessuna richiesta in attesa.');

      riempi($('arListaApprovati'), approvati,
        [['Revoca', 'rifiuta', 'no']],
        'Nessun membro approvato.', true);

      riempi($('arListaRifiutati'), rifiutati,
        [['Riammetti', 'approva', 'si'], ['Elimina', 'elimina', 'no']],
        'Nessuna richiesta rifiutata.');
    }

    async function decidi(email, esitoAzione, bottone) {
      if (esitoAzione === 'elimina' &&
          !confirm('Eliminare definitivamente l\'account di ' + email + '?')) return;
      bottone.disabled = true;
      const r = await api('decidi', { email, esito: esitoAzione });
      bottone.disabled = false;
      if (!r.ok) { alert(r.dati.errore || 'Operazione non riuscita.'); return; }
      caricaRichieste();
      /* Un approvato deve comparire subito fra i convocati: e la
         ragione per cui lo si approva. Le convocazioni le tiene in
         mano un altro pannello, che non sa niente di quel che e appena
         successo qui — glielo si dice. */
      convocazioni.ricarica();
    }

    $('arAggiorna').addEventListener('click', () => caricaRichieste());

    /* ---- candidature dei provini ----
       Le legge chi gestisce: qui dentro ci sono numeri di telefono di
       persone che non fanno parte del club, e non e roba da lasciare
       a chiunque abbia un accesso. */

    /* Il link d'invito al gruppo provini, come lo manda il server.
       Se manca, il bottone lo dice invece di aprire una chat con
       dentro un messaggio monco. */
    let invitoProvini = null;

    const CAMPI = [
      ['ruoli',  'Ruoli'],
      ['comp',   'Competizioni'],
      ['club',   'Club'],
      ['giorni', 'Giorni'],
      ['telefono', 'Telefono'],
      ['note',   'Note']
    ];

    /* ---- quali ruoli si possono scegliere in "Unisciti" ---- */

    function disegnaRuoli(chiusi) {
      const box = $('ruoliGestione');
      if (!box.children.length) {
        // Le linee si copiano dal campo del modulo: un disegno solo.
        $('campoGestione').prepend(document.querySelector('#campoRuoli .campo-linee').cloneNode(true));
        costruisciCampoRuoli(box);
      }
      [...box.children].forEach(b => {
        const pieno = chiusi.includes(b.dataset.ruolo);
        b.classList.toggle('pieno-ruolo', pieno);
        b.setAttribute('aria-pressed', String(!pieno));
        b.setAttribute('aria-label', b.dataset.ruolo + (pieno ? ', al completo' : ', aperto'));
      });
      $('ruoliConta').textContent = !chiusi.length ? 'tutti aperti'
        : chiusi.length === NOMI_RUOLI.length ? 'tutti al completo'
        : chiusi.length + ' al completo';
      $('ruoliConta').classList.toggle('on', !chiusi.length);
    }

    async function caricaRuoli(zitto) {
      const r = await chiama('/api/candidature/ruoli');
      if (r.ok) disegnaRuoli(r.dati.chiusi || []);
      else if (!zitto) esito($('ruoliEsito'), r.dati.errore || 'Non riesco a leggere i ruoli.');
    }

    /* Un tocco alla volta: finche il server non ha risposto il campo sta
       fermo, cosi quello che si vede e sempre quello che e salvato. */
    let ruoliInCorso = false;
    $('ruoliGestione').addEventListener('click', async e => {
      const b = e.target.closest('.casella');
      if (!b || ruoliInCorso) return;
      const ruolo = b.dataset.ruolo;
      const aperto = b.classList.contains('pieno-ruolo');

      ruoliInCorso = true;
      esito($('ruoliEsito'), 'Salvo…', true);
      const r = await chiama('/api/candidature/ruoli', { ruolo, aperto });
      ruoliInCorso = false;

      if (!r.ok) {
        esito($('ruoliEsito'), r.dati.errore || 'Non salvato. Riprova.');
        return;
      }
      disegnaRuoli(r.dati.chiusi);
      esito($('ruoliEsito'), ruolo + (aperto
        ? ': riaperto. In «Unisciti» si può scegliere di nuovo.'
        : ': al completo. In «Unisciti» adesso è grigio.'), true);
    });

    async function caricaCandidature(zitto) {
      const r = await chiama('/api/candidature/elenco');
      if (!r.ok) {
        if (!zitto) esito($('candEsito'), r.dati.errore || 'Non riesco a leggere le candidature.');
        return;
      }

      const voci = r.dati.candidature || [];
      invitoProvini = r.dati.invito || null;
      $('candConta').textContent = voci.length
        ? voci.length + (voci.length === 1 ? ' candidatura' : ' candidature')
        : 'nessuna';
      esito($('candEsito'), '');

      const box = $('candElenco');
      box.textContent = '';

      if (!voci.length) {
        const p = document.createElement('p');
        p.className = 'cand-vuoto';
        p.textContent = 'Ancora nessuna candidatura.';
        box.appendChild(p);
        return;
      }

      voci.forEach(v => box.appendChild(schedaCandidatura(v)));
    }

    /* Tutto con textContent: quello che c'e scritto qui dentro l'ha
       battuto uno sconosciuto dal modulo pubblico, ed e l'ultimo
       posto al mondo dove infilare dell'HTML. */
    function schedaCandidatura(v) {
      const d = document.createElement('div');
      d.className = 'cand-voce';

      const capo = document.createElement('div');
      capo.className = 'cand-capo';

      const id = document.createElement('span');
      id.className = 'cand-id';
      id.textContent = v.id;

      const piatt = document.createElement('span');
      piatt.className = 'cand-piatt';
      piatt.textContent = v.piattaforma;

      const quando = document.createElement('span');
      quando.className = 'cand-quando';
      quando.textContent = daQuando(v.quando);

      capo.append(id, piatt, quando);

      const campi = document.createElement('dl');
      campi.className = 'cand-campi';

      CAMPI.forEach(([chiave, eti]) => {
        const val = v[chiave];
        const testo = Array.isArray(val) ? val.join(', ') : (val || '');
        if (!testo) return;
        const riga = document.createElement('div');
        riga.className = 'cand-campo';
        const dt = document.createElement('dt');
        dt.textContent = eti;
        const dd = document.createElement('dd');
        if (chiave === 'note') dd.className = 'note';
        dd.textContent = testo;
        riga.append(dt, dd);
        campi.appendChild(riga);
      });

      /* ---- al gruppo provini ----
         Aggiungere qualcuno a un gruppo WhatsApp da un sito non si
         puo: WhatsApp non lo permette a nessuno, e le librerie che ci
         riescono pilotando WhatsApp Web violano i termini e fanno
         bannare il numero. Il massimo che esiste e questo: si apre la
         chat di quella persona col messaggio gia scritto e l'invito
         dentro. Un tocco qui, un tocco suo.

         Il numero ripulito si mostra sul bottone: se la ripulitura ha
         sbagliato, si vede prima di premere e non dopo. */
      const azioni = document.createElement('div');
      azioni.className = 'cand-azioni';

      /* ---- dalla candidatura al campo ----
         Chi legge una candidatura e chi schiera sono la stessa
         persona, e fino a ieri fra le due cose c'era un travaso a
         mano: si apriva la formazione, si premeva "aggiungi
         provinante", si ricopiava l'ID guardando l'altra scheda e si
         sceglieva il ruolo a memoria. Tre occasioni di sbagliare per
         una cosa che il sito sapeva gia.

         L'ID e i ruoli li prende da qui: sono le parole che ha scritto
         lui, non una traduzione. E per questo che i ruoli del provino
         sono gli stessi sette del modulo pubblico — se i due
         vocabolari non combaciassero, questo bottone dovrebbe
         indovinare. */
      const inCampo = document.createElement('button');
      inCampo.type = 'button';
      inCampo.className = 'ar-mini si cand-campo-btn';
      inCampo.textContent = 'Metti in formazione';
      inCampo.title = v.ruoli && v.ruoli.length
        ? 'Lo aggiunge come provinante: ' + v.ruoli.join(', ')
        : 'Lo aggiunge come provinante';

      inCampo.addEventListener('click', async () => {
        inCampo.disabled = true;
        const prima = inCampo.textContent;
        inCampo.textContent = 'Aggiungo…';

        const r = await chiama('/api/convocazioni/provinante',
          { id: v.id, ruoli: v.ruoli || [] });

        inCampo.textContent = prima;

        if (!r.ok) {
          inCampo.disabled = false;
          alert(r.dati.errore || 'Non riuscito.');
          return;
        }

        /* Resta spento con scritto cosa e successo: premerlo due volte
           darebbe soltanto "quell'ID e gia in campo", che e un errore
           per una cosa che invece era andata bene. */
        inCampo.textContent = 'È in panchina';
        inCampo.classList.remove('si');
        inCampo.classList.add('fatto');
      });

      azioni.appendChild(inCampo);

      if (v.whatsapp) {
        const wa = document.createElement('button');
        wa.type = 'button';
        wa.className = 'ar-mini cand-wa';
        wa.textContent = 'Inserisci al gruppo provini';
        wa.title = 'Apre WhatsApp su +' + v.whatsapp;

        wa.addEventListener('click', () => {
          if (!invitoProvini) {
            alert('Manca il link del gruppo provini.\n\n' +
                  'Va messo su Netlify come variabile d’ambiente ' +
                  'WHATSAPP_PROVINI: si copia da WhatsApp, dal gruppo, ' +
                  '«Invita tramite link».');
            return;
          }

          /* Il messaggio si apre gia scritto, e il capitano puo
             cambiarlo prima di premere invio: non e una mail
             automatica, e la prima riga che uno sconosciuto legge dal
             club. Percio dice il suo ruolo e la sua piattaforma —
             cose che ha scritto lui e che dimostrano che qualcuno ha
             letto davvero, invece di un ciao uguale per tutti.

             Corto di proposito: su WhatsApp un messaggio lungo da un
             numero sconosciuto sembra spam, e il link in fondo su una
             riga sua diventa toccabile con l'anteprima del gruppo. */
          const ruoli = v.ruoli && v.ruoli.length
            ? (v.ruoli.length > 1
                ? v.ruoli.slice(0, -1).join(', ') + ' e ' + v.ruoli[v.ruoli.length - 1]
                : v.ruoli[0]).toLowerCase()
            : null;

          const chiSei = ruoli
            ? ' — ' + ruoli + (v.piattaforma ? ' su ' + v.piattaforma : '') + ' —'
            : '';

          const testo =
            'Ciao ' + v.id + ' 👋\n\n' +
            'Siamo i Monaci Shaolin. Abbiamo letto la tua candidatura' + chiSei +
            ' e ci piacerebbe vederti giocare.\n\n' +
            'Questo è il gruppo dei provini: entra quando vuoi, è lì che ci ' +
            'organizziamo per le partite di prova.\n' +
            invitoProvini + '\n\n' +
            'Ci vediamo dentro ⛩';

          /* wa.me e l'indirizzo ufficiale: apre l'app sul telefono e
             WhatsApp Web sul computer, senza doverli distinguere. */
          window.open('https://wa.me/' + v.whatsapp +
            '?text=' + encodeURIComponent(testo), '_blank', 'noopener');
        });

        azioni.appendChild(wa);
      }

      const via = document.createElement('button');
      via.type = 'button';
      via.className = 'ar-mini cand-via';
      via.textContent = 'Elimina';
      via.addEventListener('click', async () => {
        if (!confirm('Eliminare la candidatura di ' + v.id + '?')) return;
        via.disabled = true;
        const r = await chiama('/api/candidature/elimina', { chiave: v.chiave });
        if (!r.ok) { via.disabled = false; alert(r.dati.errore || 'Non riuscito.'); return; }
        d.remove();
        caricaCandidature(true);
      });

      azioni.appendChild(via);
      d.append(capo, campi, azioni);
      return d;
    }

    function daQuando(iso) {
      const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
      if (!Number.isFinite(min)) return '';
      if (min < 60) return min < 2 ? 'adesso' : min + ' minuti fa';
      const ore = Math.round(min / 60);
      if (ore < 24) return ore === 1 ? 'un\'ora fa' : ore + ' ore fa';
      const gg = Math.round(ore / 24);
      if (gg < 30) return gg === 1 ? 'ieri' : gg + ' giorni fa';
      return new Date(iso).toLocaleDateString('it-IT',
        { day: 'numeric', month: 'long', year: 'numeric' });
    }

    /* ================= CONVOCAZIONI =================
       La prima tab interna dell'area. Tre mestieri in una schermata
       sola, perche sono la stessa cosa vista da altezze diverse:

         chiunque       dice presente o assente e vede chi c'e
         capitano       in piu sceglie i giorni di allenamento
         amministrazione stessa cosa del capitano
         admin          ha entrambe, piu la gestione accessi altrove

       Il calendario e il pezzo delicato: le date sono stringhe
       AAAA-MM-GG e i conti si fanno su un calendario UTC, mai con
       l'orologio del telefono. Un telefono col fuso sbagliato o in
       viaggio non deve poter spostare un allenamento di un giorno,
       e la data di "oggi" arriva comunque dal server. */

    /* ---- conti sulle date, in comune fra convocazioni e formazione ----
       Le date sono stringhe AAAA-MM-GG e i conti si fanno su un
       calendario UTC, mai con l'orologio del telefono: un telefono col
       fuso sbagliato o in viaggio non deve poter spostare un
       allenamento di un giorno. Stanno qui fuori e non dentro un
       modulo perche servono a due tab, e la stessa formula scritta due
       volte prima o poi diverge. */

    const GIORNI_NOME = ['domenica', 'lunedì', 'martedì', 'mercoledì',
                         'giovedì', 'venerdì', 'sabato'];
    const GIORNI_CORTI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
    const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
                  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

    function piu(data, n) {
      const [a, m, g] = data.split('-').map(Number);
      const d = new Date(Date.UTC(a, m - 1, g));
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    }
    function settimana(data) {
      const [a, m, g] = data.split('-').map(Number);
      return new Date(Date.UTC(a, m - 1, g)).getUTCDay();
    }
    const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
    const inLettere = d =>
      GIORNI_NOME[settimana(d)] + ' ' + Number(d.slice(8)) + ' ' + MESI[Number(d.slice(5, 7)) - 1];
    const cortissima = d => GIORNI_CORTI[settimana(d)] + ' ' + Number(d.slice(8));

    const convocazioni = (function () {

      const INIZIALI = ['D', 'L', 'M', 'M', 'G', 'V', 'S'];
      const SETTIMANE = ['Questa settimana', 'La prossima', 'Fra due settimane',
                         'Fra tre settimane', 'Fra quattro settimane'];

      let io = null;
      let oggi = '';
      let orizzonte = 35;
      let giorni = [];
      let scelti = new Set();
      let attivo = null;
      let chiavePush = '';
      /* Il giorno mostrato dalla scheda in cima. Non e per forza oggi:
         con le frecce si scorrono tutti gli allenamenti programmati e
         si puo rispondere in anticipo. */
      let sopra = null;

      /* Quando si potra risollecitare ciascuno, per ID di gioco
         appiattito. Sono istanti dell'orologio di QUESTO telefono,
         ricavati dai secondi che manda il server: se il telefono e
         sfasato si sbaglia di poco e per poco, perche a ogni rilettura
         della giornata arrivano i secondi giusti — e comunque la pausa
         vera la fa rispettare il server, non questo conto. */
      /* Quando e partito l'ultimo sollecito, per persona. Non frena
         niente: e solo quel che il bottone racconta. */
      let mandati = {};
      let bottoniSollecito = {};

      /* ---- a che ora arrivi ----
         L'ora scelta per ciascuna giornata, e la risposta che ho gia
         dato per ciascuna. La seconda serve perche cambiare l'ora dopo
         aver gia detto "ci sono" deve ri-registrarla subito: altrimenti
         il numero direbbe una cosa e l'archivio un'altra, e nell'elenco
         gli altri leggerebbero l'ora vecchia.

         Le regole per muovere le frecce sono le stesse del server,
         ripetute qui solo per far muovere i numeri. A decidere e il
         server: qualunque cosa gli arrivi, la riporta dentro i limiti. */
      const ORA_DEFAULT = '21:30';
      const ORA_PRIMA  = 21 * 60 + 30;
      const ORA_ULTIMA = 23 * 60 + 30;

      let oreScelte = {};
      let mioStato  = {};

      const OROLOGI = { convScelta: ['convOra', 'convOraNum'],
                        oggiScelta: ['oggiOra', 'oggiOraNum'] };

      const inMinuti = v => {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
        if (!m) return null;
        const ore = Number(m[1]), min = Number(m[2]);
        if (ore < 0 || ore > 23 || (min !== 0 && min !== 30)) return null;
        return ore * 60 + min;
      };
      const inOra = m =>
        String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

      const oraDi = data => oreScelte[data] || ORA_DEFAULT;

      /* Ridipinge l'orologio di un contenitore: il numero e le due
         frecce, spente ai capi o quando la giornata e chiusa. */
      function pittaOrologio(idScelta) {
        const par = OROLOGI[idScelta];
        if (!par) return;
        const box = $(par[0]);
        const data = idScelta === 'convScelta' ? attivo : sopra;
        if (!data) return;

        const ora = oraDi(data);
        $(par[1]).textContent = ora;

        const m = inMinuti(ora);
        const chiusa = box.dataset.bloccata === '1';
        box.querySelectorAll('.oraz-fr').forEach(b => {
          const passo = Number(b.dataset.passo);
          b.disabled = chiusa ||
            (passo < 0 && m <= ORA_PRIMA) ||
            (passo > 0 && m >= ORA_ULTIMA);
        });
      }

      function vestiOra(data) {
        if (attivo === data) pittaOrologio('convScelta');
        if (sopra === data && !$('arOggi').hidden) pittaOrologio('oggiScelta');
      }

      function scorriOra(data, passo, cassetta) {
        const nuova = inOra(Math.min(ORA_ULTIMA,
          Math.max(ORA_PRIMA, inMinuti(oraDi(data)) + passo * 30)));
        if (nuova === oraDi(data)) return;

        oreScelte[data] = nuova;
        vestiOra(data);

        // Gia detto che ci sono: la nuova ora va registrata adesso.
        if (mioStato[data] === 'presente') rispondi(data, 'presente', cassetta);
      }

      $('convOra').addEventListener('click', e => {
        const b = e.target.closest('.oraz-fr');
        if (!b || b.disabled || !attivo) return;
        scorriOra(attivo, Number(b.dataset.passo), $('convEsito'));
      });

      $('oggiOra').addEventListener('click', e => {
        const b = e.target.closest('.oraz-fr');
        if (!b || b.disabled || !sopra) return;
        scorriOra(sopra, Number(b.dataset.passo), $('oggiEsito'));
      });
      /* Quel che ho appena risposto, per giornata: la rete di
         sicurezza contro una rilettura che arriva indietro, partita
         prima della mia risposta e atterrata dopo.

         HA UNA SCADENZA, e la scadenza e la correzione di un difetto
         vero. Prima la rete cadeva a una condizione sola — quando il
         server rimandava la stessa risposta — e finche quella non
         arrivava difendeva la mia scelta contro tutto. Contro tutto
         vuol dire anche contro una risposta PIU RECENTE data da
         un'altra parte, e ce n'e un'altra: i bottoni dentro la
         notifica su Android.

         Si vedeva cosi. Uno segna ASSENTE nell'app e la chiude subito
         (la pagina resta viva, in secondo piano, con la rete alzata).
         Piu tardi gli arriva la notifica e preme PRESENTE: il
         telefono lo registra davvero, il server scrive presente. Poi
         riapre l'app — la stessa pagina di prima — che rilegge,
         riceve presente dal server, e lo copre con l'assente di ore
         prima. La rete non sarebbe mai caduta: il server quell'assente
         non lo avrebbe rimandato mai piu.

         Otto secondi sono la vita di quella rete perche e la vita del
         problema che risolve: una richiesta in volo, non una scelta.
         Passati quelli, il server ha ragione lui. */
      const mieRisposte = {};
      const RETE_MS = 8000;

      const armaRete = (data, scelta) =>
        (mieRisposte[data] = { scelta, fino: Date.now() + RETE_MS });

      /* Legge la rete e la butta se e scaduta: cosi non c'e nessun
         posto dove ricordarsi di ripulirla. */
      function reteAlzata(data) {
        const v = mieRisposte[data];
        if (!v) return undefined;
        if (Date.now() > v.fino) { delete mieRisposte[data]; return undefined; }
        return v.scelta;
      }

      function vicinanza(d) {
        if (d === oggi) return 'Oggi';
        if (d === piu(oggi, 1)) return 'Domani';
        if (d === piu(oggi, 2)) return 'Dopodomani';
        return 'Prossimo allenamento';
      }

      /* ---- calendario del capitano ---- */

      function disegnaCalendario() {
        const box = $('convCalendario');
        box.textContent = '';

        // Si parte dal lunedi di questa settimana anche se e gia
        // giovedi: vedere la settimana intera aiuta a orientarsi, i
        // giorni passati restano li ma spenti.
        const lunedi = piu(oggi, -((settimana(oggi) + 6) % 7));
        const ultimo = piu(oggi, orizzonte);

        SETTIMANE.forEach((nome, s) => {
          const sett = document.createElement('div');
          sett.className = 'cal-sett';

          const eti = document.createElement('div');
          eti.className = 'cal-eti';
          eti.textContent = nome;

          const riga = document.createElement('div');
          riga.className = 'cal-riga';

          for (let g = 0; g < 7; g++) {
            const data = piu(lunedi, s * 7 + g);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'cal-giorno' + (data === oggi ? ' oggi' : '');
            b.disabled = data < oggi || data > ultimo;
            b.setAttribute('aria-pressed', String(scelti.has(data)));
            b.setAttribute('aria-label', inLettere(data));

            const i = document.createElement('small');
            i.textContent = INIZIALI[settimana(data)];
            const n = document.createElement('b');
            n.textContent = Number(data.slice(8));
            b.append(i, n);

            b.addEventListener('click', () => {
              if (scelti.has(data)) scelti.delete(data); else scelti.add(data);
              b.setAttribute('aria-pressed', String(scelti.has(data)));
              esito($('convEsitoGiorni'), '');
            });

            riga.appendChild(b);
          }

          sett.append(eti, riga);
          box.appendChild(sett);
        });
      }

      $('convSalva').addEventListener('click', async () => {
        const btn = $('convSalva'), box = $('convEsitoGiorni');
        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Salvo…';

        const r = await apiConv('giorni', { giorni: [...scelti] });

        btn.disabled = false;
        btn.textContent = testo;

        if (!r.ok) { esito(box, r.dati.errore || 'Non sono riuscito a salvare.'); return; }

        giorni = r.dati.giorni;
        scelti = new Set(giorni);
        esito(box, giorni.length
          ? 'Calendario salvato: ' + giorni.length + (giorni.length === 1 ? ' allenamento.' : ' allenamenti.')
          : 'Calendario svuotato: nessun allenamento in programma.', true);

        disegnaGiorni();
        if (giorni.length) mostraGiorno(giorni.includes(attivo) ? attivo : giorni[0]);
        else svuotaGiornata();

        // Il calendario e cambiato: anche il campo deve seguirlo,
        // altrimenti resta appeso a una giornata che non c'e piu.
        formazione.aggiorna(giorni, oggi, io);
      });

      /* ---- la striscia dei prossimi allenamenti ---- */

      function disegnaGiorni() {
        const box = $('convGiorni');
        box.textContent = '';
        giorni.slice(0, 10).forEach(d => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'conv-chip';
          b.setAttribute('aria-pressed', String(d === attivo));
          b.textContent = d === oggi ? 'oggi' : (d === piu(oggi, 1) ? 'domani' : cortissima(d));
          b.addEventListener('click', () => mostraGiorno(d));
          box.appendChild(b);
        });
      }

      function segnaChip() {
        [...$('convGiorni').children].forEach((b, i) =>
          b.setAttribute('aria-pressed', String(giorni[i] === attivo)));
      }

      /* Le leggende del club guardano e non rispondono: chi e fuori
         dalle convocazioni lo dice il server. */
      const risponde = () => !(io && io.convocato === false);

      function svuotaGiornata() {
        attivo = null;
        $('convSolleciti').hidden = true;
        $('convSegna').hidden = true;
        $('convEtichetta').textContent = 'Allenamenti';
        $('convQuando').textContent = 'Nessun allenamento in calendario';
        $('convScelta').hidden = true;
        $('convConta').hidden = true;
        $('convElenco').textContent = '';
        esito($('convEsito'), io && io.convoca
          ? 'Scegli i giorni qui sopra e salva: da quel momento partono le notifiche.'
          : 'Quando il capitano fissa un allenamento lo trovi qui, e ti arriva una notifica.');
      }

      /* ---- una giornata ---- */

      /* Cambio di giornata: qui si azzera tutto e si aspetta, perche
         di quel giorno non sappiamo ancora niente. */
      async function mostraGiorno(data) {
        attivo = data;
        segnaChip();
        $('convEtichetta').textContent = vicinanza(data);
        $('convQuando').textContent = maiuscola(inLettere(data));
        $('convScelta').hidden = $('convOra').hidden = !risponde();
        esito($('convEsito'), risponde() ? ''
          : 'Sei fra le Icons del club: puoi guardare chi c’è, ma non fai parte delle convocazioni.');
        segnaScelta(null, true);
        await caricaGiornata(data, true);
      }

      /* Rilettura della stessa giornata. `toccaBottoni` esiste per un
         motivo preciso: dopo che hai premuto Presente, i due bottoni
         dicono gia la verita e non vanno rimessi a zero. Prima li
         spegneva e li disabilitava mentre il server rispondeva, e chi
         premeva in quel mezzo secondo trovava un bottone morto — da
         cui l'impressione di doverlo premere due volte. */
      /* Ogni lettura prende un numero. Due letture della STESSA
         giornata possono accavallarsi — una automatica e una partita
         da un tocco — e tornare in ordine sparso: senza un numero, la
         piu vecchia arriva per ultima e riscrive quello che la piu
         nuova aveva gia messo a posto. Il controllo sulla data non
         bastava, perche la data e la stessa. */
      let letturaNumero = 0;

      async function caricaGiornata(data, toccaBottoni) {
        const questaLettura = ++letturaNumero;
        const r = await apiConv('giorno?data=' + encodeURIComponent(data));
        // Nel frattempo si puo aver toccato un altro giorno, o puo
        // essere arrivata una lettura piu recente di questa.
        if (!r.ok || attivo !== data || questaLettura !== letturaNumero) {
          if (!r.ok) esito($('convEsito'), r.dati.errore || 'Non riesco a leggere la giornata.');
          return;
        }

        /* Rete di sicurezza: quel che ho appena scelto vale piu di
           quel che il server mi rimanda, finche i due non concordano.
           Serviva perche l'archivio poteva restituire il valore
           precedente per un istante, e si vedeva il bottone ASSENTE
           acceso e la propria faccia ancora con la spunta verde nella
           lista sotto. Appena il server concorda, l'eccezione cade. */
        const mia = r.dati.elenco.find(v => v.io) || {};
        mioStato[data] = mia.stato || null;
        // L'ora gia registrata vince su quella di partenza: chi torna
        // sulla pagina deve ritrovare l'ora che ha scelto, non le 21:30.
        if (mia.stato === 'presente' && mia.ora) oreScelte[data] = mia.ora;

        const miaSalvata = reteAlzata(data);
        const suaVersione = mia.stato || null;
        if (miaSalvata && suaVersione === miaSalvata) delete mieRisposte[data];

        const elenco = miaSalvata
          ? r.dati.elenco.map(v => (v.io ? { ...v, stato: miaSalvata } : v))
          : r.dati.elenco;

        if (toccaBottoni) {
          const mia = (elenco.find(v => v.io) || {}).stato || null;
          // Anche la scheda in cima, se e la stessa giornata.
          segnaOvunque(data, mia, !r.dati.apribile);
          if (!r.dati.apribile)
            esito($('convEsito'), 'Questa giornata è chiusa: non si può più cambiare.');
        }

        // I conteggi si ricavano dall'elenco appena corretto, non da
        // quelli del server: altrimenti direbbero un numero e le facce
        // sotto ne mostrerebbero un altro.
        disegnaConta({
          presenti: elenco.filter(v => v.stato === 'presente').length,
          assenti:  elenco.filter(v => v.stato === 'assente').length,
          muti:     elenco.filter(v => !v.stato).length
        });
        giornataAperta = !!r.dati.apribile;
        disegnaElenco(elenco);
        vestiOra(data);
        mostraSolleciti(r.dati, elenco);
        mostraSegna(r.dati, elenco);
      }

      /* ---- il colpetto sulla spalla ----
         In fondo alla tab, e solo per chi convoca: l'elenco di chi non
         ha ancora detto niente, con un bottone per persona.

         Uno alla volta e non "sollecita tutti", ed e la ragione per cui
         il richiamo automatico delle 17:00 non c'e piu: una notifica
         che arriva a venti telefoni si ignora, una persona che ti sta
         cercando no. La pausa di un quarto d'ora e per persona, non per
         chi preme: due capitani che sollecitano lo stesso giocatore a
         un minuto di distanza gli farebbero suonare il telefono due
         volte, che e la cosa che la pausa deve impedire. */

      /* Toglie la risposta di una persona: quella giornata torna a non
         avere niente scritto per lei.

         Si chiede conferma col nome dentro, perche il bottoncino e
         piccolo e sta sopra una faccia in mezzo ad altre venti: un
         tocco per sbaglio qui vuol dire una risposta cancellata a
         qualcun altro. */
      /* `cassetta` e dove scrivere com'e andata: la ✕ sopra le facce
         scrive sotto la giornata, la lista in fondo scrive in fondo —
         altrimenti l'esito finirebbe fuori schermo, due schede sopra. */
      async function togliRisposta(id, data, bottone, cassetta) {
        const dove = cassetta || $('convEsito');
        if (!confirm('Togliere la risposta di ' + id + '?\n\n' +
                     'Tornerà fra chi non ha ancora risposto, e potrai sollecitarlo.'))
          return;

        bottone.disabled = true;
        const r = await apiConv('togli-risposta', { data, id });

        if (!r.ok) {
          bottone.disabled = false;
          esito(dove, r.dati.errore || 'Non riuscito.');
          return;
        }

        await caricaGiornata(data, true);
        esito(dove, 'Risposta di ' + id + ' tolta' +
          (r.dati.toltoDalCampo ? ': era in campo, ed è uscito.' : '.'), true);
      }

      /* ---- segnare al posto loro ----
         Tutta la squadra tranne se stessi — per quello ci sono i due
         bottoni in cima — con presente e assente per ciascuno.

         In ordine alfabetico e fermo: mettere in cima chi non ha
         risposto farebbe saltare la riga appena toccata in un altro
         punto della lista, e il tocco dopo cadrebbe sulla persona
         sbagliata. Chi manca si riconosce lo stesso, in penombra. */
      function mostraSegna(dati, elenco) {
        const scheda = $('convSegna');

        if (!io || !io.convoca || !dati.allenamento || !dati.apribile) {
          scheda.hidden = true;
          return;
        }
        scheda.hidden = false;

        const altri = elenco.filter(v => !v.io);
        const muti = altri.filter(v => !v.stato).length;
        $('segQuanti').textContent = muti
          ? muti + ' senza risposta'
          : 'tutti segnati';

        const box = $('segElenco');
        const perQuale = attivo;

        rosaPronta.then(() => {
          if (attivo !== perQuale) return;
          box.textContent = '';

          altri.forEach(v => {
            const g = trovaGiocatore(v.idGioco);

            const riga = document.createElement('div');
            riga.className = 'seg-riga' + (v.stato ? '' : ' zero');

            const faccia = document.createElement('div');
            faccia.className = 'pres-faccia' + (g ? ' con-foto' : '');
            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              faccia.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (v.idGioco || '?').charAt(0).toUpperCase();
            faccia.appendChild(iniziale);

            const nome = document.createElement('div');
            nome.className = 'seg-nome';
            nome.textContent = v.idGioco;

            const nota = document.createElement('em');
            nota.className = 'seg-nota';
            nota.textContent = !v.stato
              ? 'non ha risposto'
              : (v.da === 'capitano'
                  ? 'segnato da ' + (v.autore || 'chi convoca')
                  : 'ha risposto da solo');
            nome.appendChild(nota);

            const scelta = document.createElement('div');
            scelta.className = 'seg-scelta';

            [['presente', 'si', '✓', 'Presente'], ['assente', 'no', '✕', 'Assente']]
              .forEach(([stato, classe, segno, parola]) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'seg-btn ' + classe;
                b.dataset.risposta = stato;
                b.setAttribute('aria-pressed', String(v.stato === stato));
                b.setAttribute('aria-label', parola + ': ' + v.idGioco);
                const s = document.createElement('b');
                s.textContent = segno;
                const p = document.createElement('span');
                p.textContent = parola;
                b.append(s, p);
                b.addEventListener('click', () => segnaPer(v, stato, scelta, perQuale));
                scelta.appendChild(b);
              });

            riga.append(faccia, nome, scelta);
            box.appendChild(riga);
          });
        });
      }

      async function segnaPer(v, stato, scelta, data) {
        const cassetta = $('segEsito');

        // Il bottone gia acceso toglie la risposta: e lo stesso gesto
        // della ✕ sopra la faccia, con la stessa domanda prima.
        if (v.stato === stato)
          return togliRisposta(v.idGioco, data,
            scelta.querySelector('[data-risposta="' + stato + '"]'), cassetta);

        /* Si chiede solo quando si sta per cambiare una risposta che
           ha dato lui: correggere una cosa segnata da chi convoca non
           tocca la parola di nessuno, sovrascrivere la sua si. */
        if (v.stato && v.da !== 'capitano' &&
            !confirm(v.idGioco + ' ha risposto «' + v.stato + '» da solo.\n\n' +
                     'Lo segno ' + stato + ' al posto suo?'))
          return;

        const bottoni = scelta.querySelectorAll('button');
        bottoni.forEach(b => { b.disabled = true; });
        esito(cassetta, '');

        const r = await apiConv('segna-per', { data, id: v.idGioco, stato });

        if (!r.ok) {
          bottoni.forEach(b => { b.disabled = false; });
          esito(cassetta, r.dati.errore || 'Non riuscito.');
          return;
        }

        await caricaGiornata(data, true);
        esito(cassetta, v.idGioco + ' segnato ' + stato +
          (r.dati.toltoDalCampo ? ': era in campo, ed è uscito.' : '.'), true);
      }

      function mostraSolleciti(dati, elenco) {
        const scheda = $('convSolleciti');

        // Niente allenamento o giornata chiusa: non c'e niente da
        // sollecitare, e la scheda sparisce invece di restare li vuota.
        if (!io || !io.convoca || !dati.allenamento || !dati.apribile) {
          scheda.hidden = true;
          return;
        }
        scheda.hidden = false;

        // I secondi del server diventano istanti locali. Si riparte
        // dalla risposta del server ogni volta: e lui che tiene il
        // conto, questo e solo il modo di mostrarlo.
        /* Il server manda i secondi passati; qui diventano un istante
           locale, cosi la scritta invecchia da sola senza chiedere
           niente a nessuno. */
        mandati = {};
        Object.entries(dati.solleciti || {}).forEach(([k, s]) => {
          mandati[k] = Date.now() - s * 1000;
        });

        const muti = elenco.filter(v => !v.stato);

        $('solQuanti').textContent = muti.length
          ? muti.length + (muti.length === 1 ? ' persona' : ' persone')
          : 'nessuno';
        $('solNota').textContent = muti.length
          ? 'Una persona alla volta. Il bottone dice da quanto l’hai già chiamata.'
          : '';

        const box = $('solElenco');
        box.textContent = '';
        bottoniSollecito = {};

        if (!muti.length) {
          const p = document.createElement('p');
          p.className = 'sol-vuoto';
          p.textContent = 'Hanno risposto tutti.';
          box.appendChild(p);
          esito($('solEsito'), '');
          return;
        }

        rosaPronta.then(() => {
          box.textContent = '';

          muti.forEach(v => {
            const g = trovaGiocatore(v.idGioco);

            const riga = document.createElement('div');
            riga.className = 'sol-riga';

            const faccia = document.createElement('div');
            faccia.className = 'pres-faccia' + (g ? ' con-foto' : '');
            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              faccia.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (v.idGioco || '?').charAt(0).toUpperCase();
            faccia.appendChild(iniziale);

            const nome = document.createElement('div');
            nome.className = 'sol-nome';
            nome.textContent = v.idGioco;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sol-btn';
            btn.addEventListener('click', () => sollecita(v.idGioco, btn));

            /* Da quanto e stato chiamato l'ultima volta, accanto al
               bottone: e l'informazione che prima stava dentro il
               conto alla rovescia, senza il divieto che si portava
               dietro. */
            const quando = document.createElement('em');
            quando.className = 'sol-quando';

            bottoniSollecito[idPiatto(v.idGioco)] = btn;
            riga.append(faccia, nome, quando, btn);
            box.appendChild(riga);
          });

          battito();
        });
      }

      /* Aggiorna solo le scritte: si chiama ogni dieci secondi e non
         deve ridisegnare niente, altrimenti la lista sfarfalla sotto
         le dita.

         NON SPEGNE PIU IL BOTTONE. C'era un conto alla rovescia — "fra
         12 min" — e sotto c'era un divieto di un quarto d'ora. Frenava
         anche quando serviva ripremere davvero: la prima notifica non
         arriva perche il telefono era scarico, e ci si trovava davanti
         un bottone spento e nessun modo di insistere.

         Al suo posto, accanto al bottone, da quanto e stato chiamato.
         Non vieta: racconta. Se e passato poco il server chiede
         conferma una volta, e chi preme decide. */
      function battito() {
        Object.entries(bottoniSollecito).forEach(([k, btn]) => {
          const da = mandati[k];
          btn.disabled = false;
          btn.textContent = da === undefined ? 'Sollecita' : 'Di nuovo';

          const nota = btn.parentElement && btn.parentElement.querySelector('.sol-quando');
          if (nota) nota.textContent = da === undefined ? '' : daQuanto(da);
        });
      }
      setInterval(battito, 10000);

      /* "appena adesso", "3 min fa", "un'ora fa". Sotto il minuto non
         si scrive un numero: fra "0 min fa" e "appena adesso", la
         seconda e quella che si legge senza pensarci. */
      function daQuanto(quandoMs) {
        const min = Math.floor((Date.now() - quandoMs) / 60000);
        if (min < 1)  return 'appena adesso';
        if (min < 60) return min + ' min fa';
        const ore = Math.round(min / 60);
        return ore === 1 ? 'un’ora fa' : ore + ' ore fa';
      }

      async function sollecita(idGioco, btn, insisti) {
        const k = idPiatto(idGioco);
        btn.disabled = true;
        btn.textContent = 'Mando…';
        esito($('solEsito'), '');

        const r = await apiConv('sollecita',
          { data: attivo, idGioco, ...(insisti ? { insisti: true } : {}) });

        if (!r.ok) {
          /* Sollecitato da poco. Il server non lo vieta, lo fa notare:
             si chiede una volta e chi preme decide. La domanda dice da
             quanto, perche e l'unica cosa che serve per rispondere. */
          if (r.dati.attesa !== undefined && !insisti) {
            const passati = 15 - Math.ceil(r.dati.attesa / 60);
            const quanto = passati < 1 ? 'meno di un minuto fa' : passati + ' minuti fa';
            if (confirm('Hai già chiamato ' + idGioco + ' ' + quanto + '.\n\n' +
                        'Gli faccio suonare di nuovo il telefono?'))
              return sollecita(idGioco, btn, true);

            esito($('solEsito'), '');
            battito();
            return;
          }

          esito($('solEsito'), r.dati.errore || 'Non sono riuscito a sollecitare.');
          // Puo aver risposto proprio mentre guardavi l'elenco: allora
          // l'elenco e vecchio e va riletto.
          if (r.dati.risposto) caricaGiornata(attivo, true);
          else battito();
          return;
        }

        /* Zero notifiche partite non e un errore: vuol dire che quella
           persona non le ha accese. Va detto, perche il capitano deve
           sapere che quel telefono non ha suonato e che deve cercarla
           in un altro modo. E in quel caso la pausa non parte. */
        if (!r.dati.partite) {
          esito($('solEsito'), idGioco + ' non ha acceso le notifiche: il telefono non gli è suonato. Cercalo in un altro modo.');
          battito();
          return;
        }

        mandati[k] = Date.now();
        esito($('solEsito'), 'Fatto: ' + idGioco + ' è stato avvisato.', true);
        battito();
      }

      /* Il conteggio si scrive a mano invece di stare fisso nel markup
         perche in italiano "1 assenti" non si puo leggere, e la voce a
         zero e rumore: si nasconde. */
      function disegnaConta(c) {
        const box = $('convConta');
        box.textContent = '';
        box.hidden = false;

        const voci = [
          ['si',   c.presenti, 'presente',  'presenti'],
          ['no',   c.assenti,  'assente',   'assenti'],
          ['zero', c.muti,     'non ha ancora risposto', 'non hanno ancora risposto']
        ].filter(v => v[1] > 0);

        if (!voci.length) {
          const p = document.createElement('span');
          p.textContent = 'Nessuno ha ancora risposto.';
          box.appendChild(p);
          return;
        }

        voci.forEach(([classe, n, uno, tanti]) => {
          const gruppo = document.createElement('span');
          gruppo.className = 'conv-voce';

          const pallino = document.createElement('span');
          pallino.className = 'conv-pallino ' + classe;

          const numero = document.createElement('b');
          numero.textContent = n;

          const parola = document.createElement('span');
          parola.textContent = ' ' + (n === 1 ? uno : tanti);

          gruppo.append(pallino, numero, parola);
          box.appendChild(gruppo);
        });
      }

      /* I due bottoni esistono in due copie: quelli della scheda in
         cima, che riguardano sempre oggi, e quelli della giornata che
         si sta guardando. Quando sono la stessa giornata devono dire
         la stessa cosa, altrimenti uno dei due mente. */
      function segnaScelta(stato, bloccata, dove) {
        const box = dove || $('convScelta');
        box.querySelectorAll('.conv-btn').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.risposta === stato));
          b.disabled = !!bloccata;
        });

        /* L'orologio segue i due bottoni: se la giornata e chiusa si
           spegne con loro. Spento e non nascosto — sparire mentre si
           carica farebbe saltare la pagina sotto le dita. */
        const par = OROLOGI[box.id];
        if (par) {
          $(par[0]).dataset.bloccata = bloccata ? '1' : '';
          pittaOrologio(box.id);
        }
      }

      function segnaOvunque(data, stato, bloccata) {
        if (attivo === data) segnaScelta(stato, bloccata, $('convScelta'));
        if (sopra === data && !$('arOggi').hidden)
          segnaScelta(stato, bloccata, $('oggiScelta'));
      }

      /* La griglia delle facce. Le foto vengono dalla rosa pubblica;
         chi non ha ancora risposto resta in penombra, cosi il capitano
         capisce in un colpo d'occhio chi deve ancora sentire. */
      /* Se la giornata si puo ancora cambiare. Lo dice il server a
         ogni lettura, e serve qui perche il bottoncino per togliere
         una risposta non deve comparire su una giornata chiusa: il
         server la rifiuterebbe, ed e meglio non offrire un gesto che
         non si puo fare. */
      let giornataAperta = false;

      function disegnaElenco(voci) {
        const box = $('convElenco');
        const perQuale = attivo;
        box.textContent = '';

        rosaPronta.then(() => {
          if (attivo !== perQuale) return;

          voci.forEach(v => {
            const g = trovaGiocatore(v.idGioco);
            const stato = v.stato === 'presente' ? 'si' : (v.stato === 'assente' ? 'no' : 'zero');

            const tessera = document.createElement('div');
            tessera.className = 'conv-tessera ' + stato + (v.io ? ' io' : '');

            const avatar = document.createElement('div');
            avatar.className = 'conv-avatar' + (g ? ' con-foto' : '');

            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              avatar.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (v.idGioco || '?').charAt(0).toUpperCase();
            avatar.appendChild(iniziale);

            if (v.stato) {
              const segno = document.createElement('em');
              segno.className = 'conv-segno ' + stato;
              segno.textContent = v.stato === 'presente' ? '✓' : '✕';
              segno.title = v.stato;
              avatar.appendChild(segno);
            }

            /* Togliere la risposta di qualcuno. Compare solo a chi
               convoca, solo su chi ha risposto, e solo se la giornata
               e ancora aperta.

               Non e "segnalo assente": quella persona torna a non aver
               detto niente, e quindi torna nell'elenco di chi va
               sollecitato. E la differenza fra "non viene" e "non lo
               so ancora", e sono due informazioni diverse per chi
               deve fare la formazione. */
            if (v.stato && giornataAperta && io && io.convoca) {
              const via = document.createElement('button');
              via.type = 'button';
              via.className = 'conv-togli';
              via.textContent = '✕';
              via.title = 'Togli la risposta di ' + v.idGioco;
              via.setAttribute('aria-label', 'Togli la risposta di ' + v.idGioco);
              via.addEventListener('click', () => togliRisposta(v.idGioco, perQuale, via));
              avatar.appendChild(via);
            }

            const nome = document.createElement('span');
            nome.className = 'conv-nome';
            nome.textContent = v.idGioco;

            /* L'ora solo per chi c'e: "assente alle 21:30" non vuol
               dire niente. E sotto il nome, non accanto: la notizia e
               che c'e, l'ora e il dettaglio. */
            if (v.stato === 'presente' && v.ora) {
              const q = document.createElement('em');
              q.className = 'conv-ora';
              q.textContent = v.ora;
              nome.appendChild(q);
            }

            /* Una campanella su chi ha risposto dai bottoni dentro la
               notifica, e solo per chi convoca.

               Serve a rispondere a una domanda sola, e senza chiedere
               niente a nessuno: quella risposta l'ha scritta la
               notifica o il sito? Chi risponde da un telefono non ha
               modo di far vedere cosa e partito, e finora l'unico modo
               di saperlo era fidarsi del racconto.

               Su chi ha risposto prima che il campo esistesse non
               compare: di quelle risposte non lo sappiamo. */
            if (v.da === 'notifica' && io && io.convoca) {
              const b = document.createElement('em');
              b.className = 'conv-da';
              b.textContent = '🔔';
              b.title = 'Ha risposto dai bottoni della notifica';
              nome.appendChild(b);
            }

            /* Ha cambiato idea: si vede da cosa a cosa, e da dove
               sono arrivate le due risposte. Compare solo quando le
               due sono diverse, e solo a chi convoca — a tutti gli
               altri non serve, e su venti facce sarebbe rumore.

               E scritto in piccolo sotto il nome e non dentro un
               title: mezza squadra risponde dal telefono, e su un
               telefono un suggerimento che appare passandoci sopra
               col mouse non lo legge nessuno. */
            if (v.prima && io && io.convoca) {
              const s = document.createElement('em');
              s.className = 'conv-prima';
              s.textContent = 'prima ' + v.prima.stato +
                (v.prima.da === 'notifica' ? ' 🔔' : '');
              nome.appendChild(s);
            }

            /* Segnato da chi convoca. Lo vede chi convoca e lo vede
               l'interessato: e proprio lui che deve capire perche
               risulta presente senza aver premuto niente. */
            if (v.da === 'capitano' && io && (io.convoca || v.io)) {
              const s = document.createElement('em');
              s.className = 'conv-prima';
              s.textContent = 'segnato da ' + (v.autore || 'chi convoca');
              nome.appendChild(s);
            }

            tessera.append(avatar, nome);

            if (v.incarico && v.incarico !== 'giocatore') {
              const r = document.createElement('span');
              r.className = 'conv-ruolo';
              r.textContent = ETICHETTA[v.incarico];
              tessera.appendChild(r);
            }

            box.appendChild(tessera);
          });
        });
      }

      /* Una sola strada per rispondere, chiamata dai bottoni della
         scheda di oggi e da quelli della giornata: due copie della
         stessa procedura sarebbero due posti dove correggere un
         difetto, e uno dei due resterebbe indietro. */
      async function rispondi(data, scelta, cassetta) {
        // Si colora subito e si corregge dopo se il server dice di no:
        // su un telefono in corsa l'attesa di mezzo secondo sembra un
        // bottone che non ha funzionato, e si finisce per toccarlo due volte.
        segnaOvunque(data, scelta, false);
        esito(cassetta, '');

        /* LA RETE SI ARMA ADESSO, PRIMA DELLA RICHIESTA, e questo mezzo
           secondo di anticipo e tutta la correzione.

           Prima si armava dopo la risposta del server, e nel frattempo
           la pagina era scoperta: la rilettura automatica — quella che
           gira ogni mezzo minuto, o quella che scatta tornando
           sull'app — poteva cadere proprio li in mezzo, leggere dal
           server lo stato VECCHIO (la richiesta non era ancora
           arrivata) e ridipingere i bottoni con quello. Chi aveva
           appena premuto Presente si vedeva tornare Assente.

           Non era una svista rara: con diciotto persone che rispondono
           nello stesso quarto d'ora e una rilettura ogni trenta
           secondi, la finestra la si becca.

           La rete mieRisposte esisteva gia proprio per questo — "quel che ho
           appena scelto vale piu di quel che il server mi rimanda" — ma
           veniva alzata un attimo troppo tardi. */
        const prima = mieRisposte[data];
        const primaStato = mioStato[data];
        armaRete(data, scelta);
        mioStato[data] = scelta;

        const r = await apiConv('rispondi', {
          data, stato: scelta,
          // Solo quando serve: a un assente l'ora di arrivo non si chiede.
          ...(scelta === 'presente' ? { ora: oraDi(data) } : {})
        });
        if (!r.ok) {
          // Non e andata: si rimette com'era, altrimenti la rete
          // continuerebbe a difendere una risposta che non esiste.
          if (prima === undefined) delete mieRisposte[data]; else mieRisposte[data] = prima;
          mioStato[data] = primaStato;
          esito(cassetta, r.dati.errore || 'Non sono riuscito a registrare la risposta.');
          segnaOvunque(data, primaStato || null, false);
          return;
        }

        // L'ora buona e quella che risponde il server, non quella che
        // gli abbiamo mandato: e lui che la riporta dentro i limiti.
        if (scelta === 'presente') { oreScelte[data] = r.dati.ora || oraDi(data); vestiOra(data); }

        esito(cassetta, scelta === 'presente'
          ? 'Segnato presente, arrivo alle ' + oraDi(data) + '.'
          : 'Segnato assente.', true);

        // Elenco e conteggi si aggiornano quando arrivano, senza
        // aspettarli e senza toccare i due bottoni: la risposta e gia
        // registrata, e rimetterli a zero sarebbe una bugia.
        if (attivo) caricaGiornata(attivo, false);
      }

      $('convScelta').addEventListener('click', e => {
        const b = e.target.closest('.conv-btn');
        if (!b || !attivo || b.disabled) return;
        rispondi(attivo, b.dataset.risposta, $('convEsito'));
      });

      $('oggiScelta').addEventListener('click', e => {
        const b = e.target.closest('.conv-btn');
        if (!b || !sopra || b.disabled) return;
        rispondi(sopra, b.dataset.risposta, $('oggiEsito'));
      });

      /* Le frecce scorrono gli allenamenti programmati. Si fermano ai
         due capi invece di girare in tondo: tornare al primo dopo
         l'ultimo fa perdere il filo di dove si e arrivati. */
      function scorriSopra(passo) {
        const dove = giorni[giorni.indexOf(sopra) + passo];
        if (dove) mostraSopra(dove);
      }

      $('oggiPrima').addEventListener('click', () => scorriSopra(-1));
      $('oggiDopo').addEventListener('click',  () => scorriSopra(1));

      /* Mostra una giornata nella scheda in cima: etichetta, data,
         frecce che si spengono ai capi, e la risposta gia data. */
      async function mostraSopra(data, zitto) {
        sopra = data;
        const i = giorni.indexOf(data);
        $('oggiPrima').disabled = i <= 0;
        $('oggiDopo').disabled  = i < 0 || i >= giorni.length - 1;

        $('oggiEtichetta').textContent = data === oggi
          ? 'Oggi si allena'
          : (data === piu(oggi, 1) ? 'Domani si allena' : 'Prossimo allenamento');
        $('oggiQuando').textContent = maiuscola(inLettere(data));
        esito($('oggiEsito'), '');
        // Cambiando giornata i bottoni si spengono perche di quel
        // giorno non sappiamo ancora niente. Nella rilettura della
        // STESSA giornata no: spegnerli ogni volta li farebbe
        // lampeggiare sotto le dita di chi sta per premerli.
        if (!zitto) segnaScelta(null, true, $('oggiScelta'));

        const r = await apiConv('giorno?data=' + encodeURIComponent(data));
        if (!r.ok || sopra !== data) return;

        const mio = r.dati.elenco.find(v => v.io) || {};
        mioStato[data] = mio.stato || null;
        if (mio.stato === 'presente' && mio.ora) oreScelte[data] = mio.ora;

        const mia = reteAlzata(data) || mio.stato || null;
        segnaScelta(mia, !r.dati.apribile, $('oggiScelta'));
        vestiOra(data);
        if (!r.dati.apribile)
          esito($('oggiEsito'), 'Questa giornata è chiusa: non si può più cambiare.');
      }

      /* ---- notifiche del telefono ----
         Su iPhone Safari consegna le notifiche solo a un sito aggiunto
         alla schermata Home, e ignora i bottoni dentro la notifica: li
         il tocco apre il sito, gia sulla giornata giusta. Su Android
         funziona tutto, bottoni compresi. */

      const iPhone = () =>
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      const inHome = () =>
        window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

      const supportate = () =>
        'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

      /* La chiave pubblica viaggia in base64url e il browser la vuole
         in byte: questa e la conversione, ed e sempre la stessa. */
      function daBase64(chiave) {
        const pieno = (chiave + '='.repeat((4 - chiave.length % 4) % 4))
          .replace(/-/g, '+').replace(/_/g, '/');
        const grezzo = atob(pieno);
        const byte = new Uint8Array(grezzo.length);
        for (let i = 0; i < grezzo.length; i++) byte[i] = grezzo.charCodeAt(i);
        return byte;
      }

      async function sottoscrizione() {
        if (!supportate()) return null;
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return null;
        return await reg.pushManager.getSubscription();
      }

      /* ---- tenere aggiornato il service worker ----
         Una correzione ai bottoni della notifica non serve a niente se
         sul telefono continua a girare la versione di ieri. Ed e
         successo: per un'ora intera abbiamo guardato le prove di un
         telefono che aveva ancora addosso il codice di prima, e ogni
         ragionamento su "adesso dovrebbe funzionare" era campato per
         aria.

         Il file non e in cache — glielo dice netlify.toml — ma nessuno
         chiedeva mai al browser di andare a rileggerlo. Adesso lo si
         chiede a ogni apertura del sito: update() e silenzioso, non
         chiede permessi, e se non c'e niente di nuovo non fa niente.

         skipWaiting e clients.claim, dentro il service worker, fanno
         il resto: la versione nuova entra in servizio subito invece di
         aspettare che si chiudano tutte le schede. */
      async function aggiornaSW() {
        if (!('serviceWorker' in navigator)) return;
        try {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) await reg.update();
        } catch { /* offline, o il browser non vuole: si riprova alla prossima apertura */ }
      }
      aggiornaSW();

      /* ---- la pagina e il server devono raccontare la stessa cosa ----
         "Attive" qui sopra lo dice il browser: ha una sottoscrizione in
         tasca. Ma a mandare e il server, e il suo elenco puo averla
         persa — Google e Apple ogni tanto le cambiano, e il server
         cancella quelle che tornano indietro. Il telefono restava
         "attivo" per sempre e non suonava piu.

         Quindi a ogni ingresso la si riconsegna: stesso indirizzo,
         stessa voce, nessun doppione. E se le notifiche erano accese ma
         la sottoscrizione e sparita, o e stata fatta con una chiave che
         il server non usa piu, se ne fa una nuova. Il permesso c'e gia,
         quindi non compare nessuna domanda.

         Chi le ha spente dal bottone resta spento: e a questo che serve
         il segno in memoria. */
      const SEGNO_PUSH = 'ms_notifiche';
      const segnaPush = v => { try { localStorage.setItem(SEGNO_PUSH, v); } catch { /* memoria negata */ } };
      const segnoPush = () => { try { return localStorage.getItem(SEGNO_PUSH); } catch { return null; } };

      const stessaChiave = sub => {
        const sua = sub.options && sub.options.applicationServerKey;
        if (!sua) return true;            // il browser non la dice: ci si fida
        const a = new Uint8Array(sua), b = daBase64(chiavePush);
        return a.length === b.length && a.every((x, i) => x === b[i]);
      };

      async function allineaPush() {
        if (!supportate() || !chiavePush || Notification.permission !== 'granted') return;
        try {
          let sub = await sottoscrizione();
          let rifare = !sub && segnoPush() === 'accese';

          if (sub && !stessaChiave(sub)) {
            await sub.unsubscribe();
            sub = null; rifare = true;
          }
          if (rifare) {
            const reg = await navigator.serviceWorker.register('/sw.js');
            await navigator.serviceWorker.ready;
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true, applicationServerKey: daBase64(chiavePush) });
          }
          if (!sub) return;

          segnaPush('accese');
          await apiConv('push-iscrivi', { sottoscrizione: sub.toJSON() });
        } catch { /* si riprova al prossimo ingresso */ }
      }

      async function mostraStatoPush() {
        const attiva = !!(await sottoscrizione()) && Notification.permission === 'granted';
        $('pushStato').textContent = attiva ? 'attive' : 'spente';
        $('pushStato').classList.toggle('on', attiva);
        $('pushAccendi').hidden = attiva;
        $('pushSpegni').hidden = !attiva;
        $('pushMia').hidden = !attiva;
        if (!supportate()) {
          $('pushAccendi').hidden = true;
          esito($('pushEsito'),
            'Questo browser non sa ricevere notifiche. Puoi comunque rispondere da questa pagina.');
        } else if (iPhone() && !inHome()) {
          esito($('pushEsito'),
            'Su iPhone le notifiche arrivano solo se il sito sta nella schermata Home: ' +
            'tocca Condividi, poi «Aggiungi alla schermata Home», riapri il sito da lì e torna qui.');
        } else if (Notification.permission === 'denied') {
          // Il bottone sparisce: una volta negato il permesso, il browser
          // non ripropone la domanda, e lasciarlo li vorrebbe dire offrire
          // un bottone che non puo funzionare.
          $('pushAccendi').hidden = true;
          esito($('pushEsito'),
            'Le notifiche sono bloccate per questo sito. Si riattivano dalle impostazioni del browser, ' +
            'alla voce dei permessi di monacishaolin.it.');
        }
      }

      $('pushAccendi').addEventListener('click', async () => {
        const box = $('pushEsito');
        const btn = $('pushAccendi');

        if (!supportate()) return mostraStatoPush();
        if (iPhone() && !inHome()) return mostraStatoPush();
        if (!chiavePush)
          return esito(box, 'Le notifiche non sono ancora configurate sul server: mancano le chiavi VAPID.');

        // Il permesso si chiede per primo e senza niente prima: Safari
        // lo concede solo se la domanda nasce dal tocco, e qualunque
        // attesa in mezzo fa perdere quel legame.
        let permesso;
        try { permesso = await Notification.requestPermission(); }
        catch { permesso = 'denied'; }

        if (permesso !== 'granted') {
          esito(box, 'Senza il permesso non posso avvisarti. Puoi sempre rispondere da qui.');
          return mostraStatoPush();
        }

        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Attivo…';

        try {
          const reg = await navigator.serviceWorker.register('/sw.js');
          await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: daBase64(chiavePush)
          });
          const r = await apiConv('push-iscrivi', { sottoscrizione: sub.toJSON() });
          if (!r.ok) throw new Error(r.dati.errore || 'rifiutata');
          segnaPush('accese');
          esito(box, 'Fatto: ti avviso io nei giorni di allenamento.', true);
        } catch (e) {
          esito(box, 'Non sono riuscito ad attivarle su questo dispositivo. Riprova, o rispondi da qui.');
        }

        btn.disabled = false;
        btn.textContent = testo;
        mostraStatoPush();
      });

      /* ---- la prova sul proprio telefono ----
         Si percorre la strada intera e si dice dove si ferma: il
         server conosce questo telefono? Apple o Google hanno preso la
         notifica? e arrivata al telefono? Se il collegamento e vecchio
         lo si rifa e si riprova, una volta sola. */
      async function rifaiPush() {
        const reg = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
        const vecchia = await reg.pushManager.getSubscription();
        if (vecchia) {
          await apiConv('push-esci', { endpoint: vecchia.endpoint });
          await vecchia.unsubscribe();
        }
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true, applicationServerKey: daBase64(chiavePush) });
        const r = await apiConv('push-iscrivi', { sottoscrizione: sub.toJSON() });
        if (!r.ok) throw new Error(r.dati.errore || 'rifiutata');
        segnaPush('accese');
        return sub;
      }

      const attendiProva = () => new Promise(ok => {
        const fine = v => { clearTimeout(t); navigator.serviceWorker.removeEventListener('message', senti); ok(v); };
        const senti = e => { if (e.data && e.data.tipo === 'prova-arrivata') fine(true); };
        const t = setTimeout(() => fine(false), 15000);
        navigator.serviceWorker.addEventListener('message', senti);
        // Con addEventListener i messaggi restano in coda finche non lo si dice.
        navigator.serviceWorker.startMessages();
      });

      $('pushMia').addEventListener('click', async () => {
        const btn = $('pushMia'), box = $('pushEsito'), testo = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Provo…';
        esito(box, '');
        try {
          await aggiornaSW();
          let sub = await sottoscrizione();
          let arrivo = attendiProva();
          let r = await apiConv('push-mia', { endpoint: sub && sub.endpoint });
          let rifatto = false;

          if (r.ok && !(r.dati.questo && r.dati.questo.ok)) {
            sub = await rifaiPush();
            rifatto = true;
            arrivo = attendiProva();
            r = await apiConv('push-mia', { endpoint: sub.endpoint });
          }

          const q = r.dati.questo;
          if (!r.ok) esito(box, r.dati.errore || 'La prova non è partita.');
          else if (!q || !q.ok)
            esito(box, 'Il servizio di notifiche ha rifiutato questo telefono (codice ' +
              (q ? q.codice : 'nessuno') + '). Manda questo numero all’amministratore.');
          else if (await arrivo)
            esito(box, (rifatto ? 'Il collegamento era vecchio: l’ho rifatto. ' : '') +
              'Arrivata su questo telefono. Se non l’hai vista o sentita, guarda nelle impostazioni ' +
              'del telefono: notifiche di Monaci o del browser, e modalità Non disturbare.', true);
          else
            esito(box, 'Partita, ma dopo 15 secondi qui non è arrivata. Controlla la connessione e il ' +
              'risparmio energetico, poi riprova. Se non cambia, premi «Spegni» e riattivale.');
        } catch {
          esito(box, 'Non riesco a ricollegare questo telefono. Premi «Spegni», poi «Attiva le notifiche».');
        }
        btn.disabled = false;
        btn.textContent = testo;
        mostraStatoPush();
      });

      $('pushProva').addEventListener('click', async () => {
        // Una conferma prima di far vibrare venti telefoni. Su un
        // telefono un tocco per sbaglio e cosa di tutti i giorni, e
        // questa e una di quelle cose che non si annullano.
        if (!confirm('Mando una notifica di prova a TUTTI i membri con le notifiche accese. Procedo?'))
          return;

        const btn = $('pushProva'), box = $('riepilogoEsito');
        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Mando…';
        esito(box, '');

        const r = await apiConv('push-prova', {});

        btn.disabled = false;
        btn.textContent = testo;

        if (!r.ok) { esito(box, r.dati.errore || 'La prova non e partita.'); return; }

        /* Zero partite su N membri non vuol dire "errore": vuol dire
           che nessuno ha ancora acceso le notifiche. Sono due cose
           diverse e vanno dette diverse, altrimenti si cerca un guasto
           dove non c'e. */
        esito(box, r.dati.partite
          ? 'Partita verso ' + r.dati.partite +
            (r.dati.partite === 1 ? ' dispositivo' : ' dispositivi') +
            ' su ' + r.dati.membri + ' membri. Chi non la riceve non ha ancora acceso le notifiche.'
          : 'Nessuna notifica partita: su ' + r.dati.membri +
            ' membri, nessuno ha ancora acceso le notifiche sul proprio telefono.',
          !!r.dati.partite);
      });

      $('pushSpegni').addEventListener('click', async () => {
        segnaPush('spente');
        const sub = await sottoscrizione();
        if (sub) {
          await apiConv('push-esci', { endpoint: sub.endpoint });
          await sub.unsubscribe().catch(() => {});
        }
        esito($('pushEsito'), 'Spente su questo dispositivo.', true);
        mostraStatoPush();
      });

      $('riepilogoProva').addEventListener('click', async () => {
        const btn = $('riepilogoProva'), box = $('riepilogoEsito');
        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Mando…';
        esito(box, '');

        const r = await apiConv('riepilogo-prova', { data: attivo || oggi });

        btn.disabled = false;
        btn.textContent = testo;

        if (!r.ok) { esito(box, r.dati.errore || 'Non e partito.'); return; }

        // Quando EmailJS rifiuta, dice sempre perche. Si riporta la sua
        // frase invece di indovinare: "controlla il template e la chiave"
        // e un consiglio, "API calls are disabled for non-browser
        // applications" e la soluzione.
        esito(box, r.dati.partite
          ? 'Partito a ' + r.dati.partite + ' di ' + r.dati.destinatari + ': ' + r.dati.indirizzi.join(', ')
          : 'EmailJS ha rifiutato. Risposta testuale: ' + (r.dati.motivo || 'nessuna'),
          !!r.dati.partite);
      });

      /* ---- la prova al prossimo giro ----
         Lascia un biglietto che il primo giro dell'orologio trova.
         Non manda niente adesso: e proprio questo il punto — se la
         notifica arriva fra meno di mezz'ora senza che nessuno abbia
         toccato niente, vuol dire che l'orologio gira da solo. */

      $('provaGiro').addEventListener('click', async () => {
        const btn = $('provaGiro'), box = $('diagnosiEsito');
        btn.disabled = true;
        const r = await apiConv('prova-giro', {});
        btn.disabled = false;

        box.hidden = false;
        box.textContent = r.ok
          ? 'Biglietto lasciato.\n\nAl prossimo passaggio l’orologio fa suonare tutti i ' +
            'telefoni da solo. Se arriva, la catena funziona: GitHub bussa, il sito si ' +
            'sveglia, e manda.\n\n' +
            'Nelle ore prima di un allenamento passa ogni mezz’ora, altrimenti può metterci ' +
            'di più, e dopo un’ora il biglietto scade. Per farlo passare subito: su GitHub, ' +
            'Actions → Orologio → Run workflow.'
          : (r.dati.errore || 'Non riesco a lasciare il biglietto.');
      });

      /* ---- perche non e arrivata ----
         Quando una notifica non arriva le domande sono sempre le
         stesse quattro: oggi si allena? l'orologio ha girato? le
         chiavi ci sono? qualcuno le ha davvero accese? Questo bottone
         risponde a tutte e quattro invece di far tirare a indovinare.
         Non manda niente: guarda e riferisce. */

      $('diagnosi').addEventListener('click', async () => {
        const btn = $('diagnosi'), box = $('diagnosiEsito');
        btn.disabled = true;
        box.hidden = false;
        box.textContent = 'Guardo…';

        const r = await apiConv('diagnosi');
        btn.disabled = false;

        if (!r.ok) { box.textContent = r.dati.errore || 'Non riesco a leggere.'; return; }

        const d = r.dati;
        const si = v => v ? 'sì' : 'NO';
        const fasce = {
          mattina: 'buongiorno 8:30', pomeriggio: 'avviso 14:00',
          sera: 'ultima chiamata 18:00', riepilogo: 'mail 20:00'
        };

        /* La prima cosa da guardare: l'orologio e passato? Senza
           questa riga, "non e arrivata" e indistinguibile da "non era
           giorno di allenamento". */
        const giro = d.orologio
          ? 'Ultimo giro dell’orologio: ' +
            new Date(d.orologio.quando).toLocaleString('it-IT',
              { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) +
            ' — ' + d.orologio.esito
          : 'Ultimo giro dell’orologio: MAI. La funzione programmata non sta girando.';

        const righe = [
          'Sul server sono le ' + String(d.adesso.ora).padStart(2, '0') + ':' +
            String(d.adesso.minuto).padStart(2, '0') + ' di ' + d.adesso.data + '.',
          '',
          giro,
          d.provaInAttesa ? 'C’è un biglietto di prova in attesa: al prossimo giro suona.' : '',
          '',
          'Oggi si allena:        ' + si(d.allenamentoOggi),
          'Prossimi allenamenti:  ' + (d.prossimiGiorni.length ? d.prossimiGiorni.join(', ') : 'nessuno in calendario'),
          '',
          'Oggi è partito:'
        ];

        /* Le risposte arrivate oggi dai bottoni della notifica, con
           dentro quel che il service worker aveva sotto gli occhi.
           Si stampa tutto senza interpretare niente: e materiale da
           indagine, e la prima cosa da non fare e riassumerlo. */
        const notifiche = (d.dallaNotifica || []).length ? (() => {
          const r = ['', 'Risposte arrivate oggi dalla notifica:'];
          d.dallaNotifica.forEach(v => {
            const ora = v.quando
              ? new Date(v.quando).toLocaleTimeString('it-IT',
                  { hour: '2-digit', minute: '2-digit', second: '2-digit' })
              : '?';
            r.push('  ' + ora + '  ' + v.idGioco + ' → ' + v.stato +
              (v.prima ? '   (prima: ' + v.prima.stato +
                (v.prima.da ? ' da ' + v.prima.da : '') + ')' : ''));
            if (v.traccia) {
              r.push('        azione premuta: ' + (v.traccia.azione || '(nessuna)'));
              if (v.traccia.bottoni && v.traccia.bottoni.length)
                r.push('        bottoni sulla notifica: ' + v.traccia.bottoni.join('   '));
              if (v.traccia.tag) r.push('        etichetta: ' + v.traccia.tag);
            } else {
              r.push('        nessuna traccia: telefono con il codice vecchio');
            }
          });
          return r;
        })() : [];

        Object.entries(fasce).forEach(([k, eti]) => {
          const q = d.inviate[k];
          righe.push('  ' + eti.padEnd(22) +
            (q ? 'sì, alle ' + new Date(q).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })
               : 'no'));
        });

        righe.push('',
          'Membri convocati:      ' + d.membri,
          'Con notifiche accese:  ' + d.conNotifiche + ' (su ' + d.telefoni + ' dispositivi)',
          'I tuoi dispositivi:    ' + d.miei,
          '',
          'Chiavi notifiche:      ' + si(d.configurato.push),
          'Posta:                 ' + si(d.configurato.posta),
          'Modello riepilogo:     ' + si(d.configurato.modelloRiepilogo));

        /* La riga che conta: invece di lasciare interpretare
           l'elenco, si dice qual e la causa piu probabile. */
        let verdetto;
        const fermo = !d.orologio || (Date.now() - Date.parse(d.orologio.quando)) > 12 * 3600000;
        if (fermo) verdetto = 'L’orologio non gira: la funzione programmata non viene chiamata. È questo il guasto, non le notifiche.';
        else if (!d.allenamentoOggi) verdetto = 'Oggi non è giorno di allenamento: è normale che non sia arrivato niente.';
        else if (!d.configurato.push) verdetto = 'Mancano le chiavi VAPID sul server: nessuna notifica può partire.';
        else if (!d.conNotifiche) verdetto = 'Nessuno ha acceso le notifiche: non c’è nessun telefono da raggiungere.';
        else if (!d.miei) verdetto = 'Il server non ha nessun tuo dispositivo: su questo telefono riaccendi le notifiche dalla scheda Notifiche.';
        else if (d.adesso.ora >= 13 && !d.inviate.mattina) verdetto = 'Il buongiorno di stamattina non risulta partito: l’orologio non ha girato in tempo.';
        else verdetto = 'Le fasce già passate risultano partite: se un telefono non ha suonato, il problema è su quel telefono.';

        righe.push('', verdetto);
        // In fondo, dopo il verdetto: e materiale da indagine, non
        // la risposta alla domanda del bottone.
        box.textContent = righe.concat(notifiche).join('\n');
      });

      /* Riempie solo i due bottoni in cima, senza toccare la giornata
         aperta sotto: serve quando le due non coincidono. */
      /* ---- chi c'e stato negli ultimi sette giorni ----
         Solo per chi convoca: e uno strumento di chi allena, non una
         graduatoria da appendere in bacheca.

         Se in quella settimana non si e allenato nessun giorno la
         scheda non compare affatto: "0 su 0" non e un'informazione, e
         un riquadro vuoto che sembra un guasto. */

      async function caricaPresenze() {
        if (!io || !io.convoca) { $('convPresenze').hidden = true; return; }

        const r = await apiConv('presenze');
        if (!r.ok) { $('convPresenze').hidden = true; return; }

        const quanti = (r.dati.allenamenti || []).length;
        if (!quanti) { $('convPresenze').hidden = true; return; }

        $('convPresenze').hidden = false;
        $('presQuanti').textContent = quanti + (quanti === 1 ? ' allenamento' : ' allenamenti');

        /* Si nominano i giorni in cui ci si e allenati davvero, non i
           due capi della finestra: "dal 23 al 29" quando in mezzo c'e
           stato un solo allenamento dice una cosa falsa. E col giorno
           della settimana solo quando e uno: "dal sabato 29 al sabato
           29" non si puo leggere. */
        const gg = r.dati.allenamenti;
        const breve = d => Number(d.slice(8)) + ' ' + MESI[Number(d.slice(5, 7)) - 1];
        $('presPeriodo').textContent = quanti === 1
          ? 'Un solo allenamento: ' + inLettere(gg[0]) + '.'
          : quanti + ' allenamenti, dal ' + breve(gg[0]) + ' al ' + breve(gg[gg.length - 1]) + '.';

        const box = $('presElenco');
        box.textContent = '';

        rosaPronta.then(() => {
          box.textContent = '';

          (r.dati.righe || []).forEach(v => {
            const g = trovaGiocatore(v.idGioco);

            const riga = document.createElement('div');
            riga.className = 'pres-riga' +
              (v.presenti === quanti ? ' pieno' : '') +
              (v.presenti === 0 ? ' zero' : '');

            const faccia = document.createElement('div');
            faccia.className = 'pres-faccia' + (g ? ' con-foto' : '');
            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              faccia.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (v.idGioco || '?').charAt(0).toUpperCase();
            faccia.appendChild(iniziale);

            const nome = document.createElement('div');
            nome.className = 'pres-nome';
            nome.textContent = v.idGioco;

            const conto = document.createElement('div');
            conto.className = 'pres-conto';
            conto.textContent = v.presenti + ' su ' + quanti;

            /* Assenze e silenzi si distinguono: chi ha detto "non ci
               sono" ha fatto la sua parte, chi non ha risposto no, e
               per un capitano sono due cose diverse. */
            const pezzi = [];
            if (v.assenti) pezzi.push(v.assenti + (v.assenti === 1 ? ' assenza' : ' assenze'));
            if (v.muti) pezzi.push(v.muti === 1 ? '1 senza risposta' : v.muti + ' senza risposta');
            if (pezzi.length) {
              const sotto = document.createElement('span');
              sotto.className = 'pres-dettaglio';
              sotto.textContent = pezzi.join(' · ');
              conto.appendChild(sotto);
            }

            riga.append(faccia, nome, conto);
            box.appendChild(riga);
          });
        });
      }

      /* ---- avvio e chiusura ---- */

      async function avvia(utente) {
        const r = await apiConv('stato');
        if (!r.ok) {
          esito($('convEsito'), r.dati.errore || 'Non riesco a leggere le convocazioni.');
          return;
        }

        io = r.dati.io;
        oggi = r.dati.oggi;
        giorni = r.dati.giorni;
        orizzonte = r.dati.orizzonte || 35;
        chiavePush = (r.dati.push && r.dati.push.chiave) || '';
        vestiSveglia(r.dati.svegliaFerma);

        $('convCapitano').hidden = !io.convoca;
        if (io.convoca) {
          scelti = new Set(giorni);
          $('convSaluto').textContent = io.incarico === 'capitano'
            ? 'Ciao capitano, quali giorni ci sarà allenamento?'
            : 'Quali giorni ci sarà allenamento?';
          disegnaCalendario();
        }

        disegnaGiorni();

        // Se si arriva da una notifica, l'indirizzo dice quale giornata
        // aprire: ?giorno=AAAA-MM-GG. E solo un suggerimento di
        // navigazione — non autentica niente e non salta nessun
        // controllo: chi apre quel link senza accesso vede il modulo.
        const daLink = new URLSearchParams(location.search).get('giorno');
        const scelto = (daLink && giorni.includes(daLink)) ? daLink : r.dati.prossimo;

        /* La scheda in cima: c'e solo se oggi si allena, ed e la prima
           cosa che si vede. Chi apre da una notifica ha un gesto solo
           da fare e non deve andarselo a cercare piu in basso. */
        /* La scheda in cima c'e appena esiste un allenamento in
           calendario, non solo se e oggi: si puo rispondere in
           anticipo per tutti quelli programmati, scorrendoli con le
           frecce. Si apre su oggi se oggi si allena, altrimenti sul
           primo che viene. */
        $('arOggi').hidden = !giorni.length || !risponde();

        if (scelto) mostraGiorno(scelto);
        else svuotaGiornata();

        if (giorni.length) mostraSopra(giorni.includes(oggi) ? oggi : giorni[0]);
        else sopra = null;

        // Prima si mette d'accordo il server, poi si racconta com'e.
        allineaPush().then(mostraStatoPush);

        // I due bottoni di prova raggiungono persone vere: li vede
        // solo l'amministratore.
        $('convProve').hidden = io.ruolo !== 'admin';

        // I giorni li passiamo alla formazione invece di farglieli
        // richiedere: e la stessa risposta del server, appena letta.
        formazione.aggiorna(giorni, oggi, io);

        caricaPresenze();
      }

      /* La sveglia sta su GitHub e quando si spegne non lo dice a
         nessuno: lo dice il sito, a chi puo riaccenderla. */
      function vestiSveglia(ore) {
        $('arSveglia').hidden = !ore;
        if (!ore) return;
        $('arSvegliaTesto').textContent = 'La sveglia degli avvisi non bussa da ' +
          (ore < 48 ? ore + ' ore' : Math.floor(ore / 24) + ' giorni') +
          ': gli avvisi degli allenamenti potrebbero non partire. Su GitHub premi ' +
          '«Enable workflow» se c’è, altrimenti «Run workflow».';
      }

      function chiudi() {
        formazione.chiudi();
        vestiSveglia(null);
        $('arOggi').hidden = true;
        $('convPresenze').hidden = true;
        $('convSolleciti').hidden = true;
        $('convSegna').hidden = true;
        mandati = {}; bottoniSollecito = {};
        oreScelte = {}; mioStato = {};
        sopra = null;
        io = null; giorni = []; scelti = new Set(); attivo = null;
        $('convCapitano').hidden = true;
        $('convGiorni').textContent = '';
        $('convElenco').textContent = '';
        $('convConta').hidden = true;
      }

      /* ---- rilettura ----
         Tutto quello che avvia() legge dal server puo essere cambiato
         mentre si guardava altro: un nuovo membro approvato, un
         allenamento aggiunto dal capitano, dieci risposte arrivate.
         Qui si rilegge, ma restando dov'eravamo: stessa giornata
         aperta, stessa scheda in cima, e nessun bottone che si spegne
         per un istante. Un aggiornamento che si fa notare e peggio di
         uno in ritardo. */
      async function ricarica() {
        if (!io) return;
        const r = await apiConv('stato');
        if (!r.ok) return;

        /* Il capitano puo avere giorni segnati e non ancora salvati:
           ridisegnargli il calendario glieli cancellerebbe sotto le
           dita. Si guarda prima di sovrascrivere `giorni`. */
        const staScegliendo = io.convoca &&
          (scelti.size !== giorni.length || giorni.some(g => !scelti.has(g)));

        io = r.dati.io;
        oggi = r.dati.oggi;
        giorni = r.dati.giorni;
        vestiSveglia(r.dati.svegliaFerma);

        $('convCapitano').hidden = !io.convoca;
        if (io.convoca && !staScegliendo) { scelti = new Set(giorni); disegnaCalendario(); }

        disegnaGiorni();
        $('arOggi').hidden = !giorni.length || !risponde();

        // Se la giornata aperta esiste ancora si rilegge e basta; solo
        // se e sparita si va da un'altra parte.
        if (attivo && giorni.includes(attivo)) caricaGiornata(attivo, true);
        else if (r.dati.prossimo) mostraGiorno(r.dati.prossimo);
        else svuotaGiornata();

        if (sopra && giorni.includes(sopra)) mostraSopra(sopra, true);
        else if (giorni.length) mostraSopra(giorni.includes(oggi) ? oggi : giorni[0]);
        else sopra = null;

        caricaPresenze();
      }

      return { avvia, chiudi, ricarica };
    })();


    /* ================= FORMAZIONE =================
       Undici caselle su un campo, una formazione per giornata.

       Chi puo convocare schiera, tutti gli altri guardano: la stessa
       divisione della tab convocazioni, e per la stessa ragione — la
       squadra la mette in campo chi la allena.

       Due regole, e sono di natura diversa:

         in campo va solo chi ha segnato PRESENTE quel giorno
             questa la fa rispettare il server, perche riguarda i dati;

         nelle caselle di difesa vanno difensori, a centrocampo
         centrocampisti ed esterni, in attacco attaccanti
             questa e una regola di calcio: il sito propone soltanto
             chi puo starci, cosi non c'e nemmeno modo di sbagliare.

       Gli Icons restano fuori: non appartengono a nessun reparto
       schierabile, quindi non compaiono in nessuna lista. */

    const formazione = (function () {

      let io = null;
      let giorni = [];
      let oggi = '';
      let attivo = null;

      let caselle = [];
      let schieramento = {};
      let presenti = [];
      let modificabile = false;
      let apertaSu = null;      // la casella che il foglio sta compilando
      /* Vero quando il campo e stato toccato e non ancora salvato. Serve
         a non ricaricare la giornata da sotto le mani a chi sta
         schierando: rileggere dal server cancellerebbe il suo lavoro. */
      let sporco = false;

      const REPARTO_ETICHETTA = {
        portieri: 'un portiere',
        difensori: 'un difensore',
        centrocampisti: 'un centrocampista o un esterno',
        attaccanti: 'un attaccante'
      };

      /* ---- le partite della serata ----
         La formazione e sempre e solo quella di OGGI: preparare in
         anticipo il campo di giovedi non serviva a nessuno, perche chi
         c'e lo si sa la sera stessa.

         In compenso una serata sono piu partite, e ognuna vuole la
         sua formazione: tre caselle, che si azzerano da sole al
         prossimo allenamento perche vivono dentro la data. */

      let partita = 1;
      let quantePartite = 3;
      let orari = {};

      /* I provinanti della serata: chi viene a fare una prova e non ha
         un account. Arrivano dal server insieme alla formazione, con
         le ore che restano da vivere. */
      let provinanti = [];
      const provinanteDi = id =>
        provinanti.find(p => idPiatto(p.id) === idPiatto(id)) || null;

      function disegnaPartite() {
        const box = $('formPartite');
        box.textContent = '';
        for (let n = 1; n <= quantePartite; n++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'conv-chip';
          b.setAttribute('aria-pressed', String(n === partita));
          b.textContent = 'Partita ' + n;
          b.addEventListener('click', () => vaiAlla(n));
          box.appendChild(b);
        }
      }

      function segnaChip() {
        [...$('formPartite').children].forEach((b, i) =>
          b.setAttribute('aria-pressed', String(i + 1 === partita)));
      }

      /* Cambiare partita butta via quello che non e stato salvato:
         meglio chiederlo prima che scoprirlo dopo. */
      function vaiAlla(n) {
        if (n === partita) return;
        if (sporco && !confirm('La formazione della partita ' + partita +
            ' non è salvata: cambiando la perdi. Continuare?')) return;
        mostra(n);
      }

      /* ---- il campo ---- */

      function disegnaCampo() {
        const box = $('formCaselle');
        box.textContent = '';

        rosaPronta.then(() => {
          box.textContent = '';

          caselle.forEach(c => {
            const chi = schieramento[c.id] || null;
            const g = chi ? trovaGiocatore(chi) : null;

            const el = document.createElement(modificabile ? 'button' : 'div');
            if (modificabile) {
              el.type = 'button';
              /* Tre casi e nessuna ambiguita: se si ha qualcuno in
                 mano lo si mette qui; se la casella e piena si prende
                 chi c'e dentro, per spostarlo o farlo uscire; se e
                 vuota si apre l'elenco di chi ci si puo mettere. */
              el.addEventListener('click', () => {
                if (preso) metti(c.id);
                else if (chi) prendi(c.id, chi);
                else apriScelta(c);
              });
            }
            el.className = 'casella' + (chi ? ' piena' : '') + (modificabile ? ' tocca' : '') +
              (preso ? (chi ? ' mira' : ' mira libera') : '') +
              (stessoPreso(chi) ? ' in-mano' : '');
            el.dataset.casella = c.id;
            el.style.left = c.x + '%';
            el.style.top  = c.y + '%';
            el.setAttribute('aria-label',
              c.eti + (chi ? ': ' + chi : ': vuoto') +
              (modificabile
                ? (preso ? ' — tocca per metterci ' + preso.id
                         : (chi ? ' — tocca per spostarlo' : ' — tocca per scegliere'))
                : ''));

            const cerchio = document.createElement('span');
            cerchio.className = 'casella-cerchio';

            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              cerchio.appendChild(foto);
            }
            const sigla = document.createElement('span');
            sigla.className = 'casella-sigla';
            sigla.textContent = chi && !g ? (chi.charAt(0).toUpperCase()) : c.eti;
            cerchio.appendChild(sigla);

            const nome = document.createElement('span');
            nome.className = 'casella-nome';
            if (chi) {
              const ruolo = document.createElement('b');
              ruolo.textContent = c.eti;
              nome.append(ruolo, document.createTextNode(chi));

              /* Chi entra tardi lo si vede sulla casella: quel posto,
                 per la prima mezz'ora, e scoperto, ed e una cosa da
                 sapere guardando il campo, non aprendo un elenco. */
              const tardi = orari[idPiatto(chi)];
              if (tardi) {
                const q = document.createElement('em');
                q.className = 'casella-tardi';
                q.textContent = 'dalle ' + tardi;
                nome.appendChild(q);
              }

              /* Chi e di prova lo si dice sul campo: guardando
                 l'undici, il capitano deve sapere subito chi e della
                 squadra e chi sta facendo un provino. */
              if (provinanteDi(chi)) {
                const p = document.createElement('em');
                p.className = 'prova-segno';
                p.textContent = 'in prova';
                nome.appendChild(p);
              }
            }

            el.append(cerchio, nome);
            box.appendChild(el);
          });

          disegnaPanchina();
          disegnaPresa();
        });
      }

      /* La panchina: chi ha segnato presente e non e ancora finito in
         nessuna casella. Non e l'elenco degli assenti — quelli stanno
         nella tab convocazioni — ma la scorta che il capitano ha
         ancora in mano mentre schiera. */
      function disegnaPanchina() {
        const box = $('formPanchinaElenco');
        const riquadro = $('formPanchina');
        box.textContent = '';

        const inCampo = new Set(
          Object.values(schieramento).map(v => String(v).toLowerCase()));
        const fuori = presenti.filter(id => !inCampo.has(String(id).toLowerCase()));

        $('formPanchinaConta').textContent = fuori.length;

        if (!fuori.length) {
          riquadro.hidden = !presenti.length;
          if (presenti.length) {
            const p = document.createElement('p');
            p.className = 'ar-vuoto';
            p.textContent = 'Nessuno: sono tutti in campo.';
            box.appendChild(p);
          }
          return;
        }

        riquadro.hidden = false;

        fuori.forEach(id => {
          const g = trovaGiocatore(id);

          const t = document.createElement(modificabile ? 'button' : 'div');
          t.className = 'conv-tessera' +
            (modificabile ? ' prendibile' : '') + (stessoPreso(id) ? ' in-mano' : '');
          /* Un bottone vero e non un div che ascolta i click: cosi ci
             si arriva col tasto tab e lo si preme con lo spazio,
             senza che qui dentro ci sia una riga in piu. */
          if (modificabile) {
            t.type = 'button';
            t.addEventListener('click', () => prendi('panchina', id));
          }

          const avatar = document.createElement('div');
          avatar.className = 'conv-avatar' + (g ? ' con-foto' : '');
          if (g) {
            const foto = document.createElement('i');
            foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
            avatar.appendChild(foto);
          }
          const iniziale = document.createElement('span');
          iniziale.textContent = id.charAt(0).toUpperCase();
          avatar.appendChild(iniziale);

          const nome = document.createElement('span');
          nome.className = 'conv-nome';
          nome.textContent = id;

          // L'ora serve gia qui: si sceglie chi schierare prima di
          // schierarlo, e sapere che uno arriva alle 22:30 cambia la
          // scelta.
          const tardi = orari[idPiatto(id)];
          if (tardi) {
            const q = document.createElement('em');
            q.className = 'tardi';
            q.textContent = tardi;
            nome.appendChild(q);
          }

          const prova = provinanteDi(id);
          if (prova) {
            const p = document.createElement('em');
            p.className = 'prova-segno';
            p.textContent = 'in prova · ' +
              (prova.ruoli && prova.ruoli.length ? prova.ruoli : [prova.ruolo])
                .filter(Boolean).join(', ');
            nome.appendChild(p);
          }

          t.append(avatar, nome);

          if (g) {
            const r = document.createElement('span');
            r.className = 'conv-ruolo';
            r.textContent = g.ruolo;
            t.appendChild(r);
          }

          box.appendChild(t);
        });
      }

      /* Toccare la panchina con qualcuno in mano lo fa uscire dal
         campo: e il gesto che si prova per primo, e senza questo
         resterebbe solo il bottone nella barra. */
      $('formPanchina').addEventListener('click', e => {
        if (preso && preso.da !== 'panchina' && !e.target.closest('.conv-tessera'))
          faiUscire();
      });

      /* ---- chi puo stare in una casella ----
         Presente quel giorno, non gia schierato altrove, e del
         reparto giusto. Chi non e nella rosa del sito non ha un
         reparto: lo si accetta ovunque, perche non poterlo schierare
         sarebbe peggio che schierarlo nel posto sbagliato. */

      function occupatiTranne(c) {
        return new Set(
          Object.entries(schieramento)
            .filter(([k]) => k !== c.id)
            .map(([, v]) => String(v).toLowerCase()));
      }

      /* Chi puo stare in una casella: TUTTI i presenti non gia
         schierati altrove. Il reparto non vieta piu niente — decide
         solo l'ordine. Prima quelli del ruolo giusto, poi gli altri
         sotto una riga che lo dice: il capitano trova subito la scelta
         ovvia e non gli e impedita quella strana.

         Chi non e nella rosa del sito non ha un reparto e finisce fra
         i consigliati di ogni casella: di lui non sappiamo niente,
         quindi non c'e ragione di metterlo in coda da nessuna parte. */
      function candidati(c) {
        const occupati = occupatiTranne(c);
        const liberi = presenti.filter(id => !occupati.has(String(id).toLowerCase()));

        /* Il reparto vale per chi ce l'ha: dalla rosa per i membri,
           dal ruolo scelto dal capitano per i provinanti. E per questo
           che quel ruolo si chiede — altrimenti sarebbe una scritta e
           niente piu. Chi non ha ne l'uno ne l'altro si accetta
           ovunque: non poterlo schierare sarebbe peggio che
           schierarlo nel posto sbagliato. */
        const suo = id => {
          const g = trovaGiocatore(id);
          if (g) return g.reparto === c.reparto;
          const p = provinanteDi(id);
          if (p) return (p.reparti || [p.reparto]).includes(c.reparto);
          return true;
        };

        return { consigliati: liberi.filter(suo), altri: liberi.filter(id => !suo(id)) };
      }


      /* ---- prendere e mettere ----
         Prima i giocatori si trascinavano. Funzionava, ma male: il
         drag&drop nativo sul telefono non esiste, e quello finto —
         pointer events, un fantasma che segue il dito,
         elementFromPoint all'arrivo — chiedeva al pollice di tenere
         premuto e mirare a un cerchio di sessanta pixel mentre la
         pagina sotto voleva scorrere. Chi schiera lo fa dal divano,
         con una mano.

         Adesso sono due tocchi: si tocca chi, si tocca dove. Piu
         lento di mezzo secondo e molto piu difficile da sbagliare — e
         soprattutto si vede sempre cosa sta per succedere, perche fra
         un tocco e l'altro c'e una barra in fondo che dice chi si ha
         in mano.

         Ne segue un guadagno che non era in preventivo: funziona
         identico da tastiera, perche i tocchi sono click su bottoni
         veri. Il trascinamento invece non era usabile in nessun modo
         senza un puntatore. */

      let preso = null;   // { da: 'panchina' | id della casella, id }

      const stessoPreso = id => !!preso && !!id && idPiatto(preso.id) === idPiatto(id);

      /* Prendere due volte la stessa persona la rimette giu: e il modo
         piu ovvio di annullare, e lo si scopre da soli. */
      function prendi(da, id) {
        if (!modificabile || !id) return;
        preso = stessoPreso(id) ? null : { da, id };
        disegnaCampo();
      }

      function cambiato() {
        disegnaCampo();
        sporco = true;
        esito($('formEsito'), 'Modifica non ancora salvata.', false);
      }

      /* Mettere in una casella: se dentro c'e gia qualcuno, i due si
         scambiano quando chi si ha in mano veniva dal campo, e chi
         c'era torna in panchina quando veniva dalla panchina. */
      function metti(dove) {
        const g = preso;
        if (!g || !dove) return;
        preso = null;

        if (g.da === dove) { disegnaCampo(); return; }

        const altro = schieramento[dove] || null;
        schieramento[dove] = g.id;

        if (g.da !== 'panchina') {
          if (altro) schieramento[g.da] = altro; else delete schieramento[g.da];
        }

        cambiato();
      }

      function faiUscire() {
        const g = preso;
        preso = null;
        if (!g || g.da === 'panchina') { disegnaCampo(); return; }
        delete schieramento[g.da];
        cambiato();
      }

      /* Dove finisce chi si ha in mano se si preme "In campo" invece
         di scegliere una casella: la prima libera del suo reparto, e
         se il reparto e pieno la prima libera qualunque.

         Il reparto non e un vincolo — un difensore lo si puo mettere
         in attacco se serve — ma quando la macchina sceglie da sola
         deve scegliere la cosa ovvia, non una a caso. */
      function primaLibera(id) {
        const g = trovaGiocatore(id);
        const p = provinanteDi(id);
        const suoi = g ? [g.reparto] : (p ? (p.reparti || [p.reparto]).filter(Boolean) : []);
        const vuote = caselle.filter(c => !schieramento[c.id]);
        return vuote.find(c => suoi.includes(c.reparto)) || vuote[0] || null;
      }

      /* ---- la barra di chi si ha in mano ----
         Sta fissa in fondo allo schermo e non dentro il riquadro: si
         sceglie guardando la panchina, si mette guardando il campo, e
         fra i due c'e uno scorrimento. Una barra che scorre via
         sarebbe una barra che al momento di servire non c'e. */

      function disegnaPresa() {
        const barra = $('formPresa');
        barra.textContent = '';

        /* La barra sta sopra la pagina, e in fondo al campo c'e la
           porta: senza questo, tenendo qualcuno in mano la casella
           del portiere finisce sotto la barra e non la si tocca piu.
           Lo spazio in fondo si aggiunge solo mentre serve, cosi il
           campo si scorre di quel tanto e torna tutto raggiungibile. */
        document.body.classList.toggle('con-presa', !!preso && modificabile);

        if (!preso || !modificabile) { barra.hidden = true; return; }
        barra.hidden = false;

        const g = trovaGiocatore(preso.id);

        const chi = document.createElement('span');
        chi.className = 'presa-chi';

        const avatar = document.createElement('div');
        avatar.className = 'conv-avatar' + (g ? ' con-foto' : '');
        if (g) {
          const foto = document.createElement('i');
          foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
          avatar.appendChild(foto);
        }
        const iniziale = document.createElement('span');
        iniziale.textContent = preso.id.charAt(0).toUpperCase();
        avatar.appendChild(iniziale);

        const nome = document.createElement('span');
        nome.className = 'presa-nome';
        nome.textContent = preso.id;
        const dove = document.createElement('em');
        dove.textContent = 'tocca una casella';
        nome.appendChild(dove);

        chi.append(avatar, nome);

        const azioni = document.createElement('span');
        azioni.className = 'presa-azioni';

        if (preso.da === 'panchina') {
          const dentro = document.createElement('button');
          dentro.type = 'button';
          dentro.className = 'ar-mini si';
          dentro.textContent = 'In campo';
          dentro.addEventListener('click', () => {
            const c = primaLibera(preso.id);
            if (!c) {
              esito($('formEsito'),
                'Il campo è pieno: tocca la casella di chi deve uscire.', false);
              return;
            }
            metti(c.id);
          });
          azioni.appendChild(dentro);
        } else {
          const fuori = document.createElement('button');
          fuori.type = 'button';
          fuori.className = 'ar-mini no';
          fuori.textContent = 'Togli dal campo';
          fuori.addEventListener('click', faiUscire);
          azioni.appendChild(fuori);
        }

        const stop = document.createElement('button');
        stop.type = 'button';
        stop.className = 'ar-mini';
        stop.textContent = 'Annulla';
        stop.addEventListener('click', () => { preso = null; disegnaCampo(); });
        azioni.appendChild(stop);

        barra.append(chi, azioni);
      }

      /* Con qualcuno in mano, Esc lo rimette giu: e la stessa uscita
         del foglio di scelta, e chi la conosce la prova per prima. */
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && preso && !apertaSu) { preso = null; disegnaCampo(); }
      });

      /* ---- il foglio di scelta ---- */

      function apriScelta(c) {
        apertaSu = c;
        $('sceltaRuolo').textContent = c.eti;
        $('sceltaTit').textContent = 'Chi ci metti?';
        $('sceltaAiuto').textContent =
          'Qui di solito ci va ' + (REPARTO_ETICHETTA[c.reparto] || 'un giocatore') +
          ', ma puoi metterci chiunque sia presente.';

        const elenco = $('sceltaElenco');
        elenco.textContent = '';

        rosaPronta.then(() => {
          const { consigliati, altri } = candidati(c);

          if (!consigliati.length && !altri.length) {
            const p = document.createElement('p');
            p.className = 'scelta-vuoto';
            p.textContent = presenti.length
              ? 'Sono già tutti in campo: in panchina non è rimasto nessuno.'
              : 'Per questa giornata non ha ancora segnato presente nessuno.';
            elenco.appendChild(p);
          }

          // Prima la voce per svuotare, se c'e gia qualcuno.
          if (schieramento[c.id]) elenco.appendChild(tessera(null, c));
          consigliati.forEach(id => elenco.appendChild(tessera(id, c)));

          /* Gli altri reparti restano disponibili, sotto una riga che
             dice cosa sono: la scelta ovvia si trova per prima, quella
             insolita non e vietata. */
          if (altri.length) {
            const riga = document.createElement('div');
            riga.className = 'scelta-altri';
            riga.textContent = 'Da altri reparti';
            elenco.appendChild(riga);
            altri.forEach(id => elenco.appendChild(tessera(id, c)));
          }

          $('sceltaFoglio').classList.add('aperto');
          $('sceltaBg').classList.add('aperto');
          document.body.style.overflow = 'hidden';
        });
      }

      function tessera(id, c) {
        const g = id ? trovaGiocatore(id) : null;

        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'conv-tessera' + (id ? '' : ' zero');
        t.style.background = 'none';
        t.style.border = '0';
        t.style.cursor = 'pointer';
        t.style.padding = '0';

        const avatar = document.createElement('div');
        avatar.className = 'conv-avatar' + (g ? ' con-foto' : '');
        if (g) {
          const foto = document.createElement('i');
          foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
          avatar.appendChild(foto);
        }
        const iniziale = document.createElement('span');
        iniziale.textContent = id ? id.charAt(0).toUpperCase() : '✕';
        avatar.appendChild(iniziale);

        const nome = document.createElement('span');
        nome.className = 'conv-nome';
        nome.textContent = id || 'Lascia vuota';

        t.append(avatar, nome);

        const suoRuolo = g ? g.ruolo : (provinanteDi(id) || {}).ruolo;
        if (suoRuolo) {
          const r = document.createElement('span');
          r.className = 'conv-ruolo';
          r.textContent = suoRuolo + (g ? '' : ' · in prova');
          t.appendChild(r);
        }

        t.addEventListener('click', () => {
          if (id) schieramento[c.id] = id;
          else delete schieramento[c.id];
          chiudiScelta();
          disegnaCampo();
          sporco = true;
        esito($('formEsito'), 'Modifica non ancora salvata.', false);
        });

        return t;
      }

      function chiudiScelta() {
        apertaSu = null;
        $('sceltaFoglio').classList.remove('aperto');
        $('sceltaBg').classList.remove('aperto');
        document.body.style.overflow = '';
      }

      $('sceltaChiudi').addEventListener('click', chiudiScelta);
      $('sceltaBg').addEventListener('click', chiudiScelta);
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && apertaSu) chiudiScelta();
      });

      /* ---- provinanti ----
         Chi viene a fare una prova non ha un account, non riceve
         notifiche e non segna presente: c'e perche il capitano lo ha
         invitato. Qui gli si da un nome e un ruolo, e da quel momento
         si schiera come tutti gli altri.

         Resta finche non lo si toglie. Prima spariva da solo dopo due
         giorni e sembrava comodo — nessuna lista da pulire — ma voleva
         dire che uno provato di giovedi non c'era piu il martedi, e i
         provini si guardano su piu serate. Quando ha finito lo dice il
         capitano, non un contatore. */

      function riempiRuoliProvino(elenco) {
        const menu = $('provRuolo');
        if (!elenco || !elenco.length || menu.children.length) return;
        elenco.forEach(r => {
          const o = document.createElement('option');
          o.value = r;
          o.textContent = r;
          menu.appendChild(o);
        });
      }

      function disegnaProvinanti() {
        const box = $('provElenco');
        box.textContent = '';
        if (!modificabile || !provinanti.length) return;

        provinanti.forEach(p => {
          const v = document.createElement('span');
          v.className = 'prov-voce';

          const nome = document.createElement('b');
          nome.textContent = p.id;

          const quanto = document.createElement('i');
          // Tutti i ruoli, non solo il primo: uno che gioca esterno e
          // centrocampista lo si schiera in due posti, e chi guarda
          // l'elenco deve saperlo senza aprire niente.
          quanto.textContent = (p.ruoli && p.ruoli.length ? p.ruoli : [p.ruolo])
            .filter(Boolean).join(' · ');

          const via = document.createElement('button');
          via.type = 'button';
          via.className = 'prov-via';
          via.textContent = '✕';
          via.setAttribute('aria-label', 'Togli ' + p.id);
          via.addEventListener('click', async () => {
            if (!confirm('Togliere ' + p.id + ' dai provinanti?')) return;
            via.disabled = true;
            const r = await apiConv('provinante-via', { id: p.id });
            if (!r.ok) { via.disabled = false; alert(r.dati.errore || 'Non riuscito.'); return; }
            mostra(partita);
          });

          v.append(nome, quanto, via);
          box.appendChild(v);
        });
      }

      $('provAggiungi').addEventListener('click', () => {
        $('provRiquadro').hidden = false;
        esito($('provEsito'), '');
        $('provId').value = '';
        $('provId').focus();
      });

      $('provAnnulla').addEventListener('click', () => {
        $('provRiquadro').hidden = true;
        esito($('provEsito'), '');
      });

      $('provId').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); $('provSalva').click(); }
      });

      $('provSalva').addEventListener('click', async () => {
        const btn = $('provSalva');
        const id = $('provId').value.trim();
        const ruolo = $('provRuolo').value;

        if (!id) { esito($('provEsito'), 'Serve l’ID di gioco.'); $('provId').focus(); return; }

        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Aggiungo…';

        const r = await apiConv('provinante', { id, ruoli: [ruolo] });

        btn.disabled = false;
        btn.textContent = testo;

        if (!r.ok) { esito($('provEsito'), r.dati.errore || 'Non riuscito.'); return; }

        $('provRiquadro').hidden = true;
        $('provId').value = '';
        /* Si rilegge la giornata invece di aggiungerlo a mano
           all'elenco: cosi compare in panchina con le stesse regole di
           tutti gli altri, e non c'e un secondo posto dove sbagliare.

           Il messaggio si scrive DOPO la rilettura: mostra() pulisce la
           cassetta appena parte, e scrivendolo prima si cancellava da
           solo mezzo secondo dopo. */
        await mostra(partita);
        esito($('formEsito'), id + ' è in panchina: ora puoi schierarlo.', true);
      });

      /* ---- salvataggio ---- */

      $('formSalva').addEventListener('click', async () => {
        if (!attivo) return;
        const btn = $('formSalva'), box = $('formEsito');
        btn.disabled = true;
        const testo = btn.textContent;
        btn.textContent = 'Salvo…';

        const r = await apiConv('formazione', { data: attivo, partita, schieramento });

        btn.disabled = false;
        btn.textContent = testo;

        if (!r.ok) { esito(box, r.dati.errore || 'Non sono riuscito a salvare.'); return; }

        schieramento = r.dati.schieramento || {};
        sporco = false;                       // salvato: si puo rileggere
        const quanti = Object.keys(schieramento).length;
        esito(box, quanti === 11
          ? 'Formazione salvata: undici in campo.'
          : 'Formazione salvata: ' + quanti + ' su 11.', true);

        // La firma si aggiorna qui invece di richiedere di nuovo la
        // giornata al server: l'abbiamo appena salvata noi, sappiamo
        // chi e stato e quando.
        mostraFirma(new Date().toISOString(), io && io.idGioco);

        disegnaCampo();
      });

      $('formSvuota').addEventListener('click', () => {
        if (!Object.keys(schieramento).length) return;
        if (!confirm('Tolgo tutti dal campo? La formazione resta vuota finche non salvi.')) return;
        schieramento = {};
        disegnaCampo();
        sporco = true;
        esito($('formEsito'), 'Campo svuotato. Salva per confermare.', false);
      });

      /* Chi ha schierato e quando: serve a sapere se quella in campo
         e ancora la formazione di ieri o e stata rivista stamattina. */
      function mostraFirma(quando, chi) {
        const firma = $('formFirma');
        if (!quando) { firma.hidden = true; return; }
        firma.hidden = false;
        firma.textContent = 'Ultima modifica: ' +
          new Date(quando).toLocaleString('it-IT',
            { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) +
          (chi ? ' — ' + chi : '');
      }

      /* ---- caricamento di una giornata ---- */

      async function mostra(quale) {
        partita = quale;
        segnaChip();
        $('formQuando').textContent = maiuscola(inLettere(attivo));
        $('formEtichetta').textContent = 'Partita ' + partita + ' di oggi';
        esito($('formEsito'), '');

        const r = await apiConv('formazione?data=' + encodeURIComponent(attivo) +
          '&partita=' + partita);
        if (!r.ok || partita !== quale) {
          if (!r.ok) esito($('formEsito'), r.dati.errore || 'Non riesco a leggere la formazione.');
          return;
        }

        caselle = r.dati.caselle || [];
        schieramento = r.dati.schieramento || {};
        presenti = r.dati.presenti || [];
        orari = r.dati.orari || {};
        provinanti = r.dati.provinanti || [];
        riempiRuoliProvino(r.dati.ruoliProvino);
        disegnaProvinanti();
        quantePartite = r.dati.partite || 3;
        modificabile = !!r.dati.modificabile;
        sporco = false;                       // appena letta dal server

        /* Chi arriva tardi si dice anche a parole, sopra il campo: sul
           disegno l'orario e piccolo, e la prima cosa da sapere prima
           di schierare e quanti mancano all'inizio. */
        const inRitardo = presenti.filter(id => orari[idPiatto(id)]);
        $('formTardi').hidden = !inRitardo.length;
        if (inRitardo.length)
          $('formTardi').textContent = inRitardo.length === 1
            ? inRitardo[0] + ' arriva alle ' + orari[idPiatto(inRitardo[0])] + '.'
            : 'Arrivano più tardi: ' + inRitardo
                .map(id => id + ' alle ' + orari[idPiatto(id)]).join(', ') + '.';

        $('formModulo').textContent = r.dati.modulo;
        $('formAzioni').hidden = !modificabile;
        if (!modificabile) { $('provRiquadro').hidden = true; }

        $('formNota').textContent = modificabile
          ? (presenti.length
              ? 'Tocca una casella e scegli fra i ' + presenti.length + ' presenti. Ogni reparto ha le sue.'
              : 'Per questa giornata non ha ancora segnato presente nessuno: non c’è nessuno da schierare.')
          : 'La formazione la decide il capitano. Qui la vedi come sarà.';

        mostraFirma(r.dati.aggiornato, r.dati.da);
        disegnaCampo();
      }

      function svuota(perche) {
        attivo = null;
        caselle = [];
        schieramento = {};
        presenti = [];
        orari = {};
        provinanti = [];
        $('provRiquadro').hidden = true;
        $('provElenco').textContent = '';
        $('formQuando').textContent = 'Oggi non si allena';
        $('formEtichetta').textContent = 'Formazione';
        $('formPartite').textContent = '';
        $('formCaselle').textContent = '';
        $('formPanchina').hidden = true;
        $('formTardi').hidden = true;
        $('formAzioni').hidden = true;
        $('formFirma').hidden = true;
        esito($('formEsito'), perche ||
          'La formazione si mette la sera stessa: quando c’è allenamento, qui compare il campo.');
      }

      /* ---- ingresso ----
         I giorni arrivano dalla tab convocazioni, che li ha gia
         chiesti al server: due tab della stessa area non devono fare
         due volte la stessa domanda. */

      function aggiorna(elenco, dataOggi, utente) {
        giorni = elenco || [];
        oggi = dataOggi;
        io = utente;

        /* Solo oggi. La formazione di un allenamento fra tre giorni
           non si puo fare — non si sa ancora chi ci sara — e poterla
           aprire lo stesso invitava solo a lavorare a vuoto. */
        if (!giorni.includes(oggi)) { svuota(); return; }

        attivo = oggi;
        disegnaPartite();
        mostra(giorni.includes(oggi) && partita >= 1 && partita <= quantePartite ? partita : 1);
      }

      function chiudi() {
        chiudiScelta();
        svuota();
        io = null; giorni = []; partita = 1; orari = {};
      }

      /* Rilettura della giornata aperta. La chiamano l'apertura della
         tab e il ritorno sul sito: i presenti cambiano mentre la gente
         risponde, e una panchina di dieci minuti fa non serve a niente.

         Se pero c'e del lavoro non salvato non si tocca niente:
         ricaricare cancellerebbe la formazione che il capitano sta
         mettendo in piedi, ed e molto peggio di una panchina vecchia. */
      function ricarica() {
        if (!io || !attivo || sporco) return;
        mostra(partita);
      }

      return { aggiorna, chiudi, ricarica };
    })();


    /* ================= ANNUNCI =================
       La bacheca. Qui non comanda nessuno: scrivono tutti i membri
       approvati, giocatori compresi, e ogni annuncio fa vibrare i
       telefoni della squadra.

       Il testo di chi scrive entra sempre con textContent, mai come
       HTML: e l'unico punto del sito dove una persona scrive del testo
       che poi leggono tutti gli altri, ed e esattamente li che
       basterebbe un tag per far succedere qualcosa nel browser
       altrui. */

    const annunci = (function () {

      let limite = 500;
      let caricati = false;

      const apiAnn = (azione, corpo) => chiama('/api/annunci/' + azione, corpo);

      /* "3 minuti fa" invece dell'ora esatta: in una bacheca conta
         quanto e fresca una cosa, non a che ora precisa e stata detta.
         Oltre il giorno si torna alla data, che a quel punto e
         l'informazione utile. */
      function quandoInParole(iso) {
        const quando = new Date(iso);
        const min = Math.round((Date.now() - quando.getTime()) / 60000);
        if (min < 1) return 'adesso';
        if (min < 60) return min + (min === 1 ? ' minuto fa' : ' minuti fa');
        const ore = Math.round(min / 60);
        if (ore < 24) return ore + (ore === 1 ? ' ora fa' : ' ore fa');
        return quando.toLocaleDateString('it-IT',
          { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      }

      function disegna(voci) {
        const box = $('annElenco');
        box.textContent = '';

        if (!voci.length) {
          const p = document.createElement('p');
          p.className = 'ar-vuoto';
          p.textContent = 'Ancora nessun annuncio. Comincia tu.';
          box.appendChild(p);
          return;
        }

        rosaPronta.then(() => {
          box.textContent = '';

          voci.forEach(a => {
            const g = trovaGiocatore(a.autore);

            const riga = document.createElement('div');
            riga.className = 'ann-voce' + (a.mio ? ' mio' : '');

            const faccia = document.createElement('div');
            faccia.className = 'ann-faccia' + (g ? ' con-foto' : '');
            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              faccia.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (a.autore || '?').charAt(0).toUpperCase();
            faccia.appendChild(iniziale);

            const corpo = document.createElement('div');

            const testa = document.createElement('div');
            testa.className = 'ann-testa';
            const autore = document.createElement('span');
            autore.className = 'ann-autore';
            autore.textContent = a.autore;
            const quando = document.createElement('span');
            quando.className = 'ann-quando';
            quando.textContent = quandoInParole(a.quando);
            testa.append(autore, quando);

            const testo = document.createElement('p');
            testo.className = 'ann-testo';
            // textContent, non innerHTML: lo scrive una persona.
            testo.textContent = a.testo;

            corpo.append(testa, testo);

            if (a.cancellabile) {
              const via = document.createElement('button');
              via.type = 'button';
              via.className = 'ann-cancella';
              via.textContent = a.mio ? 'Cancella' : 'Cancella (admin)';
              via.addEventListener('click', () => cancella(a, via));
              corpo.appendChild(via);
            }

            riga.append(faccia, corpo);
            box.appendChild(riga);
          });
        });
      }

      async function cancella(a, bottone) {
        if (!confirm('Cancellare questo annuncio?')) return;
        bottone.disabled = true;
        const r = await apiAnn('cancella', { id: a.id });
        if (!r.ok) {
          bottone.disabled = false;
          esito($('annEsito'), r.dati.errore || 'Non sono riuscito a cancellarlo.');
          return;
        }
        carica();
      }

      async function carica(zitto) {
        const btn = $('annAggiorna');
        if (!zitto) btn.disabled = true;
        const r = await apiAnn('elenco');
        if (!zitto) btn.disabled = false;

        if (!r.ok) {
          esito($('annEsito'), r.dati.errore || 'Non riesco a leggere la bacheca.');
          return;
        }

        limite = r.dati.limite || 500;
        $('annTesto').setAttribute('maxlength', String(limite));
        disegna(r.dati.annunci || []);
        contaCaratteri();
        caricati = true;
      }

      function contaCaratteri() {
        const n = $('annTesto').value.length;
        const eti = $('annConta');
        eti.textContent = n + ' / ' + limite;
        // Si accende solo quando il limite si avvicina davvero.
        eti.classList.toggle('vicino', n > limite - 60);
      }

      $('annTesto').addEventListener('input', contaCaratteri);

      $('annPubblica').addEventListener('click', async () => {
        const testo = $('annTesto').value.trim();
        const box = $('annEsito');

        if (testo.length < 2) { esito(box, 'Scrivi qualcosa prima di pubblicare.'); return; }

        const btn = $('annPubblica');
        btn.disabled = true;
        const etichetta = btn.textContent;
        btn.textContent = 'Pubblico…';
        esito(box, '');

        const r = await apiAnn('pubblica', { testo });

        btn.disabled = false;
        btn.textContent = etichetta;

        if (!r.ok) { esito(box, r.dati.errore || 'Non sono riuscito a pubblicare.'); return; }

        $('annTesto').value = '';
        contaCaratteri();

        /* Il numero di notifiche partite si dice: chi scrive ha appena
           interrotto venti persone e ha diritto di sapere quante. Zero
           non e un errore — vuol dire che nessuno le ha ancora accese. */
        esito(box, r.dati.notificati
          ? 'Pubblicato. Notifica arrivata a ' + r.dati.notificati +
            (r.dati.notificati === 1 ? ' dispositivo.' : ' dispositivi.')
          : 'Pubblicato. Nessuna notifica: nessun altro le ha accese.', true);

        carica();
      });

      $('annAggiorna').addEventListener('click', () => carica());

      /* Si carica alla prima apertura della tab e poi quando si torna:
         una bacheca vecchia di un'ora non e una bacheca. */
      function apri(zitto) { carica(zitto); }
      function chiudi() { caricati = false; $('annElenco').textContent = ''; $('annTesto').value = ''; }

      return { apri, chiudi, caricati: () => caricati };
    })();

    /* ================= CAMPIONATO =================
       Le classifiche e le statistiche dei campionati veri, quello su
       eLudo e quello su FVPA. Qui non si scrive niente: si legge e si
       mostra. Finche la tab e aperta si rilegge da sola ogni mezzo
       minuto, come tutto il resto dell'area.

       Tutto il lavoro sta sul server — megabyte che diventano pochi
       chilobyte — e questa parte si limita a disegnare quello che
       arriva. Se il server serve dati vecchi perche la fonte non
       risponde, lo si dice invece di far finta che
       siano di adesso: una classifica di ieri e utile, una classifica
       di ieri spacciata per quella di oggi no. */

    const campionato = (function () {

      const apiCamp = (azione, corpo) => chiama('/api/campionato/' + azione, corpo);

      const ORDINI = [['gol', 'Gol'], ['assist', 'Assist'],
                      ['voto', 'Voto'], ['partite', 'Presenze']];
      const QUALI  = [['marcatori', 'Marcatori'], ['assistman', 'Assist'],
                      ['voti', 'Voto medio']];

      /* `dati` e il campionato che si sta guardando, uno dei `tutti`. */
      let tutti = [], dati = null, fonte = null, mancano = [];
      let ordine = 'gol', quale = 'marcatori', impronta = '';

      async function apri(zitto) {
        if (!zitto) esito($('campEsito'), 'Leggo il campionato…');

        const r = await apiCamp('stato');
        if (!r.ok) {
          // Una rilettura automatica andata male non cancella quel che
          // si sta guardando: fra mezzo minuto si riprova.
          if (zitto && dati) return;
          esito($('campEsito'), r.dati.errore || 'Non riesco a leggere il campionato.');
          return;
        }

        tutti = r.dati.campionati;
        mancano = r.dati.mancano || [];
        dati = tutti.find(c => c.id === fonte) || tutti[0];
        esito($('campEsito'), '');

        /* Se non e cambiato niente si ritocca solo l'ora di lettura:
           ridisegnare tutto ogni mezzo minuto farebbe saltare la tabella
           a chi la sta scorrendo col dito. */
        const nuova = JSON.stringify([tutti, mancano], (k, v) => (k === 'letto' ? undefined : v));
        if (zitto && nuova === impronta) { vestiOrario(); return; }
        impronta = nuova;
        disegna();
      }

      function chiudi() {
        dati = null; tutti = []; impronta = '';
        $('campFonti').textContent = '';
        ['campTesta', 'campSchedaCls', 'campSchedaNostri', 'campSchedaLega'].forEach(id => {
          $(id).hidden = true;
        });
        $('campNota').hidden = true;
        $('campEsito').textContent = '';
      }

      function disegna() {
        if (!dati) return;
        const s = dati.noi.squadra;
        const dove = dati.noi.serie + (dati.noi.girone ? ' · girone ' + dati.noi.girone : '');

        righello($('campFonti'), tutti.map(c => [c.id, c.fonte + ' · ' + c.noi.serie]), dati.id, k => {
          fonte = k;
          dati = tutti.find(c => c.id === k) || dati;
          disegna();
        });

        $('campTesta').hidden = false;
        $('campPos').textContent = s.posizione ? s.posizione + '°' : '—';
        $('campDove').innerHTML = 'su ' + s.squadre + ' squadre<br>' +
          esc(dati.fonte) + ' · ' + esc(dove);

        $('campCifre').innerHTML =
          cifra(s.punti, 'punti') +
          cifra(s.v + '–' + s.n + '–' + s.p, 'V N P') +
          cifra(s.gf + ':' + s.gs, 'gol') +
          cifra(s.giocate, 'giocate');

        $('campSchedaCls').hidden = false;
        $('campClsTit').textContent = dati.fonte + ' — ' + dove;
        classifica();

        /* Non tutte le fonti danno le stesse cose: FVPA non pubblica ne
           voti ne presenze dei singoli. Quel che manca non si mostra. */
        const ordini = ORDINI.filter(([k]) => dati.nostri.some(p => p[k] !== null));
        const quali  = QUALI.filter(([k]) => dati[k].length);
        const perOrdine = ordini.some(([k]) => k === ordine) ? ordine : 'gol';
        const perQuale  = quali.some(([k]) => k === quale) ? quale : 'marcatori';

        $('campSchedaNostri').hidden = !dati.nostri.length;
        if (dati.nostri.length) {
          $('campAiutoNostri').textContent = ordini.some(([k]) => k === 'voto')
            ? 'Gol, assist e voto medio nel campionato, sommati partita per partita.'
            : 'Gol e assist nel campionato. Compare chi ne ha fatto almeno uno: ' +
              dati.fonte + ' non pubblica voti e presenze.';
          righello($('campOrdina'), ordini, perOrdine, k => { ordine = k; disegna(); });
          elenco($('campNostri'), [...dati.nostri].sort(
            (a, b) => ((b[perOrdine] || 0) - (a[perOrdine] || 0)) || b.gol - a.gol), false);
        }

        $('campSchedaLega').hidden = !dati.marcatori.length;
        if (dati.marcatori.length) {
          righello($('campQuale'), quali, perQuale, k => { quale = k; disegna(); });
          elenco($('campLega'), dati[perQuale], true);
        }

        vestiOrario();
      }

      /* Da dove arrivano questi numeri va detto, e va detto se sono
         vecchi: il giorno che la fonte non risponde, chi guarda deve
         capire perche la classifica non si muove. */
      function vestiOrario() {
        $('campLetto').textContent = quando(dati.letto);
        $('campNota').hidden = false;
        $('campNota').textContent = (dati.fresco === false
          ? dati.fonte + ' non risponde: questi sono gli ultimi dati buoni, letti ' + quando(dati.letto) + '.'
          : 'Letto da ' + dati.fonte + ' ' + quando(dati.letto) + ', e si aggiorna da solo. ' +
            'Nessun numero è scritto a mano: se lì manca un risultato, manca anche qui.') +
          (mancano.length ? ' In questo momento non riesco a leggere ' + mancano.join(' e ') + '.' : '');
      }

      const cifra = (v, e) =>
        '<div class="camp-cifra"><b>' + esc(String(v)) + '</b><span>' + esc(e) + '</span></div>';

      /* "poco fa" invece dell'ora esatta: di una classifica interessa
         quanto e fresca, non a che minuto e stata letta. */
      function quando(iso) {
        const min = Math.round((Date.now() - Date.parse(iso)) / 60000);
        if (!Number.isFinite(min)) return 'chissà quando';
        if (min < 2) return 'adesso';
        if (min < 60) return min + ' minuti fa';
        const ore = Math.round(min / 60);
        if (ore < 24) return ore === 1 ? 'un\'ora fa' : ore + ' ore fa';
        const gg = Math.round(ore / 24);
        return gg === 1 ? 'ieri' : gg + ' giorni fa';
      }

      function righello(box, voci, acceso, quandoTocca) {
        box.textContent = '';
        voci.forEach(([k, eti]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'conv-chip';
          b.textContent = eti;
          b.setAttribute('aria-pressed', String(k === acceso));
          b.addEventListener('click', () => quandoTocca(k));
          box.appendChild(b);
        });
      }

      function classifica() {
        const box = $('campCls');
        box.textContent = '';

        const t = document.createElement('table');
        const testa = document.createElement('thead');
        testa.innerHTML = '<tr><th></th><th>Squadra</th><th>G</th>' +
          '<th class="via">V</th><th class="via">N</th><th class="via">P</th>' +
          '<th class="via">GF</th><th class="via">GS</th><th>DR</th><th>Pt</th></tr>';
        const corpo = document.createElement('tbody');

        dati.classifica.forEach(r => {
          const tr = document.createElement('tr');
          if (r.noi) tr.className = 'noi';
          [[r.pos, ''], [r.squadra, ''], [r.giocate, ''],
           [r.v, 'via'], [r.n, 'via'], [r.p, 'via'], [r.gf, 'via'], [r.gs, 'via'],
           [(r.dr > 0 ? '+' : '') + r.dr, ''], [r.punti, 'pt']].forEach(([v, c]) => {
            const td = document.createElement('td');
            if (c) td.className = c;
            td.textContent = v;
            tr.appendChild(td);
          });
          corpo.appendChild(tr);
        });

        t.append(testa, corpo);
        box.appendChild(t);
      }

      function elenco(box, voci, conSquadra) {
        box.textContent = '';
        rosaPronta.then(() => {
          box.textContent = '';
          voci.forEach(p => {
            const g = trovaGiocatore(p.nome);

            const riga = document.createElement('div');
            riga.className = 'camp-riga' + (conSquadra && p.nostro ? ' nostro' : '');

            const faccia = document.createElement('div');
            faccia.className = 'pres-faccia' + (g ? ' con-foto' : '');
            if (g) {
              const foto = document.createElement('i');
              foto.style.backgroundImage = "url('./immagini/" + g.img + "')";
              faccia.appendChild(foto);
            }
            const iniziale = document.createElement('span');
            iniziale.textContent = (p.nome || '?').charAt(0).toUpperCase();
            faccia.appendChild(iniziale);

            const nome = document.createElement('div');
            nome.className = 'camp-nome';
            /* Chi ha una scheda lo si chiama come lo chiamiamo noi: su
               eLudo puo essere rimasto un nome vecchio, e nel nostro
               sito le persone hanno un nome solo. Gli avversari
               restano com'e scritto li, che e l'unico che abbiamo. */
            nome.textContent = (p.posto ? p.posto + '. ' : '') + (g ? g.nick : p.nome);
            const sotto = document.createElement('span');
            sotto.className = 'camp-sotto';
            sotto.textContent = conSquadra ? p.squadra
              : p.partite === null ? ''
              : p.partite + (p.partite === 1 ? ' partita' : ' partite');
            nome.appendChild(sotto);

            const dati2 = document.createElement('div');
            dati2.className = 'camp-dati';
            [[p.gol, 'gol', p.gol ? 'oro' : ''],
             [p.assist, 'ass', ''],
             ...(dati.voti.length ? [[p.voto, 'voto', p.voto >= 7.5 ? 'verde' : '']] : [])
            ].forEach(([v, e, cl]) => {
              const d = document.createElement('div');
              d.className = 'camp-dato' + (cl ? ' ' + cl : '');
              const b = document.createElement('b');
              b.textContent = (v === null || v === undefined) ? '—' : v;
              const i = document.createElement('i');
              i.textContent = e;
              d.append(b, i);
              dati2.appendChild(d);
            });

            riga.append(faccia, nome, dati2);
            box.appendChild(riga);
          });
        });
      }

      return { apri, chiudi };
    })();

    /* ---- avvio pigro ---- */

    /* Chi sono, chiesto con pazienza.

       Prima bastava un inciampo — il telefono che esce dalla tasca e
       non ha ancora rete, il server che si sta svegliando — e compariva
       il modulo di accesso, a uno che la sessione ce l'aveva buona. Lui
       ridigitava tutto, e da fuori sembrava che il sito non ricordasse
       nessuno. Una risposta mancata non vuol dire "non sei entrato":
       vuol dire che non si sa, e si richiede. */
    async function chiSono() {
      let r;
      for (const attesa of [0, 700, 1800, 4000]) {
        if (attesa) await new Promise(fatto => setTimeout(fatto, attesa));
        r = await api('sessione');
        if (r.ok || (r.stato >= 400 && r.stato < 500)) break;
      }
      return r;
    }

    const riapri = () => document.dispatchEvent(new CustomEvent('area:aperta'));
    let senzaRete = false;

    $('arAvvisoRiprova').addEventListener('click', () => { schermata('arCarico'); riapri(); });
    window.addEventListener('online', () => {
      if (senzaRete && !avviata) { schermata('arCarico'); riapri(); }
    });

    document.addEventListener('area:aperta', async () => {
      /* Gia dentro: non si rifa l'accesso, si rilegge quel che si sta
         guardando. Tornare sulla tab e a tutti gli effetti riaprire
         l'app, e deve mostrare le cose come stanno adesso. */
      if (avviata) { rinfresca(); return; }
      avviata = true;
      if (modoAdmin()) vestiDaAdmin();
      const r = await chiSono();
      senzaRete = false;

      if (r.ok && r.dati.utente) return entra(r.dati.utente);

      // Non si e capito chi e: lo si dice, e si lascia la porta aperta
      // per riprovare, invece di chiedergli credenziali che ha gia dato.
      if (!r.ok && !(r.stato >= 400 && r.stato < 500)) {
        avviata = false;
        senzaRete = true;
        avviso('📡', 'Non riesco a collegarmi',
          'Il sito non risponde o manca la rete. Se eri già entrato non devi rifare l’accesso: riprova fra un attimo.');
        $('arAvvisoRiprova').hidden = false;
        return;
      }

      /* Chi si e registrato ha gia una sessione, anche se non e ancora
         approvato: invece del modulo di accesso gli si dice a che
         punto e. Il giorno che l'admin approva, la stessa sessione
         diventa buona e la volta dopo entra senza rifare niente. */
      if (r.ok && r.dati.stato === 'in-attesa')
        return avviso('⏳', 'Richiesta ancora in attesa',
          'Ti riconosciamo già: appena un amministratore approva la tua richiesta entri da solo, senza rifare l’accesso.');

      schermata('arOspite');
    });
  })();

  /* ---------- AVVIO -------------------------------------------- */

  const iniziale = (typeof window.__TAB_INIZIALE__ === 'string' && window.__TAB_INIZIALE__)
    || DA_PERCORSO[percorso()] || 'home';
  // la edge function comunica 'noi' per la rosa: allineo i nomi
  mostra(iniziale === 'noi' ? 'rosa' : (iniziale === 'trofei' ? 'albo' : iniziale), false);
  rivela();

})();
