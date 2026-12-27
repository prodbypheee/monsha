/* =============================================================
   MONACI SHAOLIN — prove della logica
   -------------------------------------------------------------
   node strumenti/prove.mjs

   Prova solo le parti che non toccano l'archivio: i conti sulle
   date, la firma delle sessioni, chi puo fare cosa. Sono
   esattamente i punti dove un errore non si vede finche non e
   troppo tardi — una notifica che arriva il giorno sbagliato per
   l'ora legale, o un cookie che si lascia falsificare.
   ============================================================= */

import assert from 'node:assert/strict';
import {
  creaGettone, leggiGettone, cookieSessione, leggiCookie,
  incaricoDi, puoConvocare, puoGestire, oggiRoma, oraRoma, dataInLettere, dataValida
} from '../netlify/lib/comune.mjs';
import { fraGiorni, rispostaAmmessa, riceveIlRiepilogo, daConvocare, destinatariRiepilogo,
  attesaSollecito, PAUSA_SOLLECITO_MS, fasciaDi, validitaDi, secondiAlProssimo, approvati, oraArrivo, scorriOra, ORA_DEFAULT, oraTardi }
  from '../netlify/lib/convocazioni.mjs';
import { readFileSync } from 'node:fs';
import { CASELLE, traduciCaselle, verificaSchieramento, soloPresenti, partitaValida, PARTITE }
  from '../netlify/lib/formazione.mjs';
import { ordinaEventi, trovaNoi, raccogliStatistiche, piatto, nomeSerie }
  from '../netlify/lib/campionato.mjs';
import { fasiPossibili, distillaFvpa, CLUB_FVPA } from '../netlify/lib/fvpa.mjs';
import { cheFare, RITOCCO_MS, INTERO_MS } from '../netlify/lib/classifiche.mjs';
import { idNonConvocati, siConvoca } from '../netlify/lib/rosa.mjs';
import { oreDiSilenzio } from '../netlify/lib/orologio.mjs';
import { indicizzaRosa } from '../netlify/lib/mail-riepilogo.mjs';
import { accendiSW } from './sw-finto.mjs';
import { validaProvinante, repartoDi as repartoProvino, MAX_RUOLI, RUOLI as RUOLI_PROVINO }
  from '../netlify/lib/provinanti.mjs';
import { validaCandidatura, attesaInvio, LIMITI, PAUSA_INVIO_MS, numeroWhatsApp,
  ripulisciChiusi, cambiaChiusi, ruoliPieni, frasePieni }
  from '../netlify/lib/candidature.mjs';

let fatte = 0, rotte = 0;
/* Le prove che aspettano qualcosa. Il service worker risponde a
   eventi, e un evento finisce quando finisce il suo waitUntil: senza
   aspettarlo si guarderebbe il risultato prima che il lavoro sia
   fatto, e passerebbero tutte per finta.

   Sta separata da prova() invece di renderla asincrona: quella la
   chiamano cento righe piu su senza await, e diventando asincrona
   conterebbero i risultati dopo che il totale e gia stampato. */
async function provaLenta(nome, fn) {
  try { await fn(); fatte++; console.log('  ok   ' + nome); }
  catch (e) { rotte++; console.log('  ROTTA ' + nome + '\n        ' + e.message); }
}

function prova(nome, fn) {
  try { fn(); fatte++; console.log('  ok   ' + nome); }
  catch (e) { rotte++; console.log('  ROTTA ' + nome + '\n        ' + e.message); }
}

console.log('\nDate e fusi');

prova('oggiRoma restituisce AAAA-MM-GG', () => {
  assert.match(oggiRoma(), /^\d{4}-\d{2}-\d{2}$/);
});

prova('mezzogiorno UTC d\'estate a Roma sono le 14', () => {
  assert.equal(oraRoma(new Date('2026-07-15T12:00:00Z')), 14);
});

prova('mezzogiorno UTC d\'inverno a Roma sono le 13', () => {
  assert.equal(oraRoma(new Date('2026-01-15T12:00:00Z')), 13);
});

prova('mezzanotte non diventa le 24', () => {
  assert.equal(oraRoma(new Date('2026-07-14T22:00:00Z')), 0);
});

prova('le 23:30 UTC sono gia il giorno dopo a Roma', () => {
  assert.equal(oggiRoma(new Date('2026-07-14T23:30:00Z')), '2026-07-15');
});

prova('il cambio di ora legale non sposta i giorni', () => {
  // 29 marzo 2026: l'ora legale entra alle 02:00. Il giorno prima e
  // il giorno dopo devono restare quelli, non scivolare di uno.
  assert.equal(fraGiorni('2026-03-28', 1), '2026-03-29');
  assert.equal(fraGiorni('2026-03-29', 1), '2026-03-30');
  assert.equal(fraGiorni('2026-10-24', 1), '2026-10-25');   // ritorno all'ora solare
});

prova('fraGiorni scavalca mesi e anni', () => {
  assert.equal(fraGiorni('2026-01-31', 1), '2026-02-01');
  assert.equal(fraGiorni('2026-12-31', 1), '2027-01-01');
  assert.equal(fraGiorni('2026-03-01', -1), '2026-02-28');
  assert.equal(fraGiorni('2028-03-01', -1), '2028-02-29');  // bisestile
});

prova('dataInLettere dice il giorno giusto della settimana', () => {
  assert.equal(dataInLettere('2026-09-03'), 'giovedì 3 settembre');
  assert.equal(dataInLettere('2026-01-01'), 'giovedì 1 gennaio');
});

prova('dataValida rifiuta la spazzatura', () => {
  assert.ok(dataValida('2026-09-03'));
  assert.ok(!dataValida('2026-9-3'));
  assert.ok(!dataValida('ieri'));
  assert.ok(!dataValida(''));
  assert.ok(!dataValida('2026-09-03; drop'));
});

console.log('\nFinestra delle risposte');

prova('oggi e i giorni futuri si accettano', () => {
  const oggi = oggiRoma();
  assert.ok(rispostaAmmessa(oggi));
  assert.ok(rispostaAmmessa(fraGiorni(oggi, 3)));
});

prova('un giorno vecchio si rifiuta', () => {
  assert.ok(!rispostaAmmessa(fraGiorni(oggiRoma(), -5)));
});

console.log('\nSessione');

const SEGRETO = 'segreto-di-prova-lungo-abbastanza-per-hmac';

prova('un gettone appena fatto si rilegge', () => {
  const g = creaGettone({ email: 'tizio@esempio.it', ruolo: 'membro' }, SEGRETO, 60);
  const d = leggiGettone(g, SEGRETO);
  assert.equal(d.email, 'tizio@esempio.it');
  assert.equal(d.ruolo, 'membro');
});

prova('un gettone scaduto non vale piu', () => {
  const g = creaGettone({ email: 'tizio@esempio.it' }, SEGRETO, -10);
  assert.equal(leggiGettone(g, SEGRETO), null);
});

prova('con un altro segreto non si apre', () => {
  const g = creaGettone({ email: 'tizio@esempio.it' }, SEGRETO, 60);
  assert.equal(leggiGettone(g, 'un-altro-segreto'), null);
});

prova('non ci si puo promuovere admin riscrivendo il corpo', () => {
  const g = creaGettone({ email: 'tizio@esempio.it', ruolo: 'membro' }, SEGRETO, 60);
  const firma = g.split('.')[1];
  const falso = Buffer.from(JSON.stringify({
    email: 'tizio@esempio.it', ruolo: 'admin', sca: Date.now() + 60000
  })).toString('base64url') + '.' + firma;
  assert.equal(leggiGettone(falso, SEGRETO), null);
});

prova('roba a caso non passa', () => {
  ['', null, undefined, 'a.b', 'senzapunto', '....'].forEach(v =>
    assert.equal(leggiGettone(v, SEGRETO), null));
});

prova('il cookie e HttpOnly, Secure e SameSite', () => {
  const c = cookieSessione('xyz', 3600);
  assert.match(c, /HttpOnly/);
  assert.match(c, /Secure/);
  assert.match(c, /SameSite=Lax/);
});

prova('il cookie si rilegge dall\'intestazione', () => {
  const finta = { headers: { get: () => 'altro=1; ms_sessione=abc.def; ancora=2' } };
  assert.equal(leggiCookie(finta), 'abc.def');
});

prova('un gettone non compare mai in un indirizzo', () => {
  // Le uniche cose che il server mette in un URL sono la data della
  // giornata e il percorso. Se un giorno qualcuno ci infilasse il
  // gettone, questa prova va aggiornata di proposito, non per caso.
  const c = cookieSessione('gettone-segreto', 3600);
  assert.ok(c.startsWith('ms_sessione='));
  assert.ok(!/[?&]/.test(c));
});

console.log('\nRuoli e incarichi');

const chi = (r, i) => ({ ruolo: r, incarico: i, stato: 'approvato', email: 'x@y.it', idGioco: 'x' });

prova('senza campo si e giocatori', () => {
  assert.equal(incaricoDi({}), 'giocatore');
  assert.equal(incaricoDi({ incarico: 'imperatore' }), 'giocatore');
});

prova('capitano e amministrazione convocano, il giocatore no', () => {
  assert.ok(puoConvocare(chi('membro', 'capitano')));
  assert.ok(puoConvocare(chi('membro', 'amministrazione')));
  assert.ok(!puoConvocare(chi('membro', 'giocatore')));
  assert.ok(!puoConvocare(chi('membro', undefined)));
});

prova('l\'admin convoca sempre', () => {
  assert.ok(puoConvocare(chi('admin', 'giocatore')));
});

prova('la gestione la vedono admin, capitano e amministrazione', () => {
  /* Chi decide chi gioca decide anche chi entra: e lo stesso
     mestiere, e l'elenco coincide con quello di puoConvocare. */
  assert.ok(puoGestire(chi('admin', 'giocatore')));
  assert.ok(puoGestire(chi('membro', 'capitano')));
  assert.ok(puoGestire(chi('membro', 'amministrazione')));
});

prova('un giocatore non vede la gestione', () => {
  assert.ok(!puoGestire(chi('membro', 'giocatore')));
  assert.ok(!puoGestire(chi('membro', undefined)));
  assert.ok(!puoGestire(null));
  assert.ok(!puoGestire(undefined));
});

prova('chi gestisce e chi convoca sono lo stesso elenco', () => {
  /* Se un giorno divergono deve essere una decisione, non una svista
     in uno dei due posti. */
  [['admin','giocatore'], ['membro','capitano'], ['membro','amministrazione'],
   ['membro','giocatore'], ['membro', undefined]].forEach(([r, i]) =>
    assert.equal(puoGestire(chi(r, i)), puoConvocare(chi(r, i)), r + '/' + i));
});

prova('si convocano solo gli approvati', () => {
  const gente = [
    { stato: 'approvato', email: 'a@a.it', idGioco: 'a' },
    { stato: 'in-attesa', email: 'b@b.it', idGioco: 'b' },
    { stato: 'rifiutato', email: 'c@c.it', idGioco: 'c' }
  ];
  assert.equal(daConvocare(gente).length, 1);
});

prova('le leggende del club non si convocano', () => {
  const rosa = {
    fuori_rosa: ['Andato_Via'],
    giocatori: [
      { nick: 'InCampo', reparto: 'difensori' },
      { nick: 'Leggenda', reparto: 'icons', altriId: ['NomeVecchio'] }
    ]
  };
  assert.deepEqual([...idNonConvocati(rosa)].sort(), ['andato_via', 'leggenda', 'nomevecchio']);
});

prova('nella rosa vera: chi e passato fra le leggende resta fuori, gli altri no', () => {
  const u = idGioco => ({ stato: 'approvato', idGioco });
  ['aletony10', 'Darckr0ck_h3', 'danilo90-ita', 'Mish__97', 'Maestro_Yoda02', 'ZUPPO23_fillo03 ']
    .forEach(id => assert.equal(siConvoca(u(id)), false, id));
  // Chi non ha ancora una scheda deve poter rispondere lo stesso.
  ['SolenGooo', 'RageeVII', 'appena-arrivato']
    .forEach(id => assert.equal(siConvoca(u(id)), true, id));

  const tutti = [u('RageeVII'), u('Mish__97')];
  assert.deepEqual(daConvocare(tutti).map(x => x.idGioco), ['RageeVII']);
  assert.equal(approvati(tutti).length, 2, 'gli annunci li leggono anche loro');
});

prova('il riepilogo va a capitano, amministrazione e admin', () => {
  const gente = [
    { stato: 'approvato', ruolo: 'membro', incarico: 'giocatore', email: 'g@x.it' },
    { stato: 'approvato', ruolo: 'membro', incarico: 'capitano', email: 'c@x.it' },
    { stato: 'approvato', ruolo: 'membro', incarico: 'amministrazione', email: 'a@x.it' },
    { stato: 'approvato', ruolo: 'admin',  incarico: 'giocatore', email: 'ad@x.it' },
    { stato: 'in-attesa', ruolo: 'membro', incarico: 'capitano', email: 'no@x.it' }
  ];
  const chi = riceveIlRiepilogo(gente).map(u => u.email);
  assert.deepEqual(chi.sort(), ['a@x.it', 'ad@x.it', 'c@x.it']);
});

console.log('\nDestinatari del riepilogo');

const SQUADRA = [
  { stato: 'approvato', ruolo: 'membro', incarico: 'giocatore', email: 'g@x.it', idGioco: 'Gio' },
  { stato: 'approvato', ruolo: 'membro', incarico: 'capitano',  email: 'Capo@X.it', idGioco: 'Capo' },
  { stato: 'approvato', ruolo: 'admin',  incarico: 'giocatore', email: 'ad@x.it', idGioco: 'Admin' }
];

prova('senza variabile si torna agli incarichi', () => {
  delete process.env.EMAIL_RIEPILOGO;
  const d = destinatariRiepilogo(SQUADRA).map(v => v.email).sort();
  assert.deepEqual(d, ['Capo@X.it', 'ad@x.it']);
});

prova('la variabile ha la precedenza', () => {
  process.env.EMAIL_RIEPILOGO = 'uno@esempio.it, due@esempio.it';
  const d = destinatariRiepilogo(SQUADRA).map(v => v.email);
  assert.deepEqual(d, ['uno@esempio.it', 'due@esempio.it']);
});

prova('virgole, spazi e a capo separano allo stesso modo', () => {
  process.env.EMAIL_RIEPILOGO = ' uno@esempio.it,\n due@esempio.it ;tre@esempio.it ';
  assert.equal(destinatariRiepilogo(SQUADRA).length, 3);
});

prova('doppioni e indirizzi storti si buttano', () => {
  process.env.EMAIL_RIEPILOGO = 'uno@esempio.it, UNO@esempio.it, non-una-mail, @niente';
  const d = destinatariRiepilogo(SQUADRA).map(v => v.email);
  assert.deepEqual(d, ['uno@esempio.it']);
});

prova('a un indirizzo che e anche un account viene attaccato il suo ID', () => {
  process.env.EMAIL_RIEPILOGO = 'capo@x.it, estraneo@esempio.it';
  const d = destinatariRiepilogo(SQUADRA);
  assert.equal(d[0].idGioco, 'Capo');    // riconosciuto anche se scritto in minuscolo
  assert.equal(d[1].idGioco, '');
});

prova('una variabile piena di spazi non azzera i destinatari', () => {
  process.env.EMAIL_RIEPILOGO = '   ';
  assert.equal(destinatariRiepilogo(SQUADRA).length, 2);   // torna agli incarichi
  delete process.env.EMAIL_RIEPILOGO;
});

console.log('\nFormazione');

const REPARTI = { pippo: 'portieri', dino: 'difensori', mimmo: 'centrocampisti',
                  bomber: 'attaccanti', icona: 'icons' };
const repartoDi = id => REPARTI[id] || null;
const PRESENTI = ['Pippo', 'Dino', 'Mimmo', 'Bomber', 'Icona', 'Sconosciuto'];

prova('uno schieramento giusto passa', () => {
  const r = verificaSchieramento(
    { por: 'Pippo', dcc: 'Dino', ccs: 'Mimmo', atts: 'Bomber' }, PRESENTI);
  assert.equal(r.errore, undefined);
  assert.deepEqual(r.schieramento, { por: 'Pippo', dcc: 'Dino', ccs: 'Mimmo', atts: 'Bomber' });
});

prova('le caselle del modulo di prima si traducono, e nessuno sparisce', () => {
  const vecchia = { por: 'Pippo', cdcs: 'Mimmo', cdcd: 'Dino', coc: 'Bomber' };
  const attesa  = { por: 'Pippo', ccs: 'Mimmo', ccd: 'Dino', cdc: 'Bomber' };
  assert.deepEqual(traduciCaselle(vecchia), attesa);
  assert.deepEqual(traduciCaselle(attesa), attesa);
  assert.deepEqual(traduciCaselle(null), {});
  assert.deepEqual(verificaSchieramento(vecchia, PRESENTI).schieramento, attesa);
});

prova('il campo di "Unisciti" e quello della formazione', () => {
  /* Sono due copie, perche quella pagina e pubblica: qui si controlla
     che non si allontanino. */
  const app = readFileSync(new URL('../monsha/app.js', import.meta.url), 'utf8');
  const righe = [...app.matchAll(/\['(\w+)',\s*'([A-Z]+)',\s*'([^']+)',\s*(\d+),\s*(\d+)\]/g)];
  assert.deepEqual(righe.map(r => [r[1], r[2], +r[4], +r[5]]),
    CASELLE.map(c => [c.id, c.eti, c.x, c.y]));
  assert.deepEqual([...new Set(righe.map(r => r[3]))].sort(), RUOLI_PROVINO.map(r => r[0]).sort());
});

prova('chi non ha segnato presente non entra', () => {
  assert.match(verificaSchieramento({ por: 'Estraneo' }, PRESENTI).errore, /presente/);
});

prova('lo stesso giocatore non puo stare in due caselle', () => {
  assert.match(verificaSchieramento({ dcs: 'Dino', dcd: 'Dino' }, PRESENTI).errore,
    /due caselle/);
});

prova('un attaccante PUO fare il difensore: il reparto non vieta', () => {
  // Il capitano deve poter spostare chi vuole dove vuole: e una scelta
  // di calcio, e il server non ha titolo per impedirla.
  assert.equal(verificaSchieramento({ dcc: 'Bomber' }, PRESENTI).errore, undefined);
});

prova('un portiere puo fare la punta', () => {
  assert.equal(verificaSchieramento({ attd: 'Pippo' }, PRESENTI).errore, undefined);
});

prova('ogni casella accetta chiunque sia presente', () => {
  CASELLE.forEach(c => {
    ['Pippo', 'Dino', 'Mimmo', 'Bomber'].forEach(chi =>
      assert.equal(verificaSchieramento({ [c.id]: chi }, PRESENTI).errore, undefined,
        chi + ' rifiutato in ' + c.id));
  });
});

prova('anche un Icon presente si puo schierare', () => {
  // Gli Icons non compaiono fra i consigliati nel sito, ma se hanno
  // segnato presente il capitano puo comunque metterli in campo.
  assert.equal(verificaSchieramento({ atts: 'Icona' }, PRESENTI).errore, undefined);
});

prova('chi non e in rosa si puo mettere ovunque', () => {
  // Senza reparto non si puo decidere: meglio schierabile che escluso.
  assert.equal(verificaSchieramento({ por: 'Sconosciuto' }, PRESENTI).errore, undefined);
  assert.equal(verificaSchieramento({ attd: 'Sconosciuto' }, PRESENTI).errore, undefined);
});

prova('una casella inventata viene rifiutata', () => {
  assert.match(verificaSchieramento({ libero: 'Dino' }, PRESENTI).errore,
    /Casella sconosciuta/);
});

prova('le caselle vuote restano vuote', () => {
  const r = verificaSchieramento({ por: 'Pippo', dcs: null, dcd: '' }, PRESENTI);
  assert.deepEqual(r.schieramento, { por: 'Pippo' });
});

prova('maiuscole e spazi non contano nel confronto', () => {
  // Si salva l'ID come lo conosce l'archivio, non come e stato scritto.
  assert.equal(verificaSchieramento({ por: '  pIppO ' }, PRESENTI).schieramento.por, 'Pippo');
});

prova('roba che non e un oggetto viene rifiutata', () => {
  [null, 'ciao', 42, ['Pippo']].forEach(v =>
    assert.match(verificaSchieramento(v, PRESENTI).errore, /non valida/));
});

prova('il 3-1-4-2 ha undici caselle e nessuna doppia', () => {
  assert.equal(CASELLE.length, 11);
  assert.equal(new Set(CASELLE.map(c => c.id)).size, 11);
  const per = r => CASELLE.filter(c => c.reparto === r).length;
  assert.equal(per('portieri'), 1);
  assert.equal(per('difensori'), 3);
  assert.equal(per('centrocampisti'), 5);   // il mediano, due centrali, due esterni
  assert.equal(per('attaccanti'), 2);
});

prova('un assente non puo comparire in campo, comunque sia scritto', () => {
  // La regola: in campo si vede solo chi e presente adesso. Vale anche
  // se nell'archivio e rimasto qualcuno che poi si e sfilato.
  const salvato = { por: 'Pippo', dcc: 'Dino', atts: 'Bomber' };
  const r = soloPresenti(salvato, ['Pippo', 'Bomber']);
  assert.deepEqual(r, { por: 'Pippo', atts: 'Bomber' });
});

prova('il filtro non guarda maiuscole ne spazi', () => {
  assert.deepEqual(soloPresenti({ por: 'Pippo' }, ['  pIPPo ']), { por: 'Pippo' });
});

prova('senza nessun presente il campo resta vuoto', () => {
  assert.deepEqual(soloPresenti({ por: 'Pippo', dcc: 'Dino' }, []), {});
});

prova('caselle vuote o guaste non passano il filtro', () => {
  assert.deepEqual(soloPresenti({ por: null, dcs: '', dcc: 'Dino' }, ['Dino']), { dcc: 'Dino' });
  assert.deepEqual(soloPresenti(null, ['Dino']), {});
});

prova('chi e presente resta sempre da qualche parte', () => {
  /* L'altra meta della regola: la panchina e "i presenti meno quelli
     in campo", quindi ogni presente sta o in campo o in panchina, e
     non puo sparire. Qui si verifica proprio che i due insiemi
     coprano sempre tutti i presenti. */
  const presenti = ['Pippo', 'Dino', 'Mimmo', 'Bomber'];
  const campo = soloPresenti({ por: 'Pippo', dcc: 'Dino', atts: 'Estraneo' }, presenti);
  const inCampo = new Set(Object.values(campo).map(v => v.toLowerCase()));
  const panchina = presenti.filter(id => !inCampo.has(id.toLowerCase()));
  assert.deepEqual([...inCampo].concat(panchina.map(p => p.toLowerCase())).sort(),
                   presenti.map(p => p.toLowerCase()).sort());
});

console.log('\nI provinanti');

prova('un provinante vuole un nome e un ruolo vero', () => {
  /* Un ruolo solo, come lo manda il menu a tendina del campo: e la
     stessa cosa detta da un'altra porta, e non deve travestirsi da
     elenco per essere accettata. */
  const v = validaProvinante({ id: 'ProvaTizio', ruolo: 'Attaccante' }).voce;
  assert.equal(v.id, 'ProvaTizio');
  assert.equal(v.ruolo, 'Attaccante');
  assert.equal(v.reparto, 'attaccanti', 'il reparto lo ricava dal ruolo');
  assert.deepEqual(v.ruoli, ['Attaccante']);
  assert.deepEqual(v.reparti, ['attaccanti']);
});

prova('senza nome non si aggiunge', () => {
  assert.ok(validaProvinante({ id: '   ', ruolo: 'Attaccante' }).errore);
  assert.ok(validaProvinante({ ruolo: 'Attaccante' }).errore);
  assert.ok(validaProvinante(null).errore);
});

prova('un ruolo inventato non passa', () => {
  /* Il ruolo non e decorazione: da lui si ricava il reparto, e un
     reparto che non esiste manderebbe il campo fuori strada. */
  assert.ok(validaProvinante({ id: 'X', ruolo: 'Libero' }).errore);
  assert.ok(validaProvinante({ id: 'X', ruolo: '' }).errore);
});

prova('ogni ruolo ha un reparto fra quelli del campo', () => {
  const buoni = ['portieri', 'difensori', 'centrocampisti', 'attaccanti'];
  RUOLI_PROVINO.forEach(([nome, reparto]) =>
    assert.ok(buoni.includes(reparto), nome + ' ha il reparto ' + reparto));
});

prova('due persone non possono avere lo stesso nome in campo', () => {
  /* In campo sarebbero indistinguibili, e la formazione le
     tratterebbe come una sola. */
  assert.ok(validaProvinante({ id: 'RageeVII', ruolo: 'Attaccante' }, ['RageeVII']).errore);
  assert.ok(validaProvinante({ id: '  rageevii ', ruolo: 'Attaccante' }, ['RageeVII']).errore,
    'maiuscole e spazi non aiutano a intrufolarsi');
});

prova('un nome lunghissimo si taglia invece di far fallire', () => {
  const v = validaProvinante({ id: 'x'.repeat(500), ruolo: 'Portiere' }).voce;
  assert.equal(v.id.length, 60);
});

console.log('\nI ruoli, dalla candidatura al campo');

prova('i sette ruoli del provino sono quelli del modulo pubblico', () => {
  /* Non e un vezzo: dalla candidatura si passa in formazione con un
     bottone, e quel bottone ricopia i ruoli parola per parola. Se i
     due elenchi divergessero dovrebbe indovinare cosa intendeva chi
     ha scritto "Esterno sinistro".

     Questi sono i sette del campo dei ruoli in "Unisciti a noi" —
     undici caselle, ma i tre difensori centrali sono un ruolo solo e
     i due attaccanti pure. */
  assert.deepEqual(RUOLI_PROVINO.map(r => r[0]), [
    'Portiere', 'Difensore centrale', 'Mediano', 'Esterno sinistro',
    'Esterno destro', 'Centrocampista', 'Attaccante'
  ]);
});

prova('un provinante puo avere due ruoli, come nella candidatura', () => {
  const v = validaProvinante({ id: 'ProvaTizio', ruoli: ['Esterno destro', 'Attaccante'] }).voce;
  assert.deepEqual(v.ruoli, ['Esterno destro', 'Attaccante']);
  assert.deepEqual(v.reparti, ['centrocampisti', 'attaccanti']);
  assert.equal(v.ruolo, 'Esterno destro', 'il primo resta a portata di mano');
  assert.equal(v.reparto, 'centrocampisti');
});

prova('due ruoli dello stesso reparto fanno un reparto solo', () => {
  const v = validaProvinante({ id: 'X', ruoli: ['Trequartista', 'Centrocampista'] }).voce;
  assert.deepEqual(v.reparti, ['centrocampisti']);
});

prova('i doppioni si contano una volta', () => {
  const v = validaProvinante({ id: 'X', ruoli: ['Attaccante', 'Attaccante'] }).voce;
  assert.deepEqual(v.ruoli, ['Attaccante']);
});

prova('oltre il secondo ruolo si taglia', () => {
  /* Come nel modulo pubblico: uno dice dove gioca, non elenca tutto
     quello che sa fare. */
  const v = validaProvinante({ id: 'X',
    ruoli: ['Portiere', 'Attaccante', 'Trequartista'] }).voce;
  assert.equal(v.ruoli.length, MAX_RUOLI);
  assert.deepEqual(v.ruoli, ['Portiere', 'Attaccante']);
});

prova('un ruolo inventato non passa nemmeno in compagnia', () => {
  /* Uno solo sbagliato ferma tutto: meglio un errore che un
     provinante meta buono, con un reparto in meno e nessuno che se
     ne accorge. */
  assert.ok(validaProvinante({ id: 'X', ruoli: ['Attaccante', 'Libero'] }).errore);
  assert.ok(validaProvinante({ id: 'X', ruoli: [] }).errore);
});

prova('repartoDi risponde no a un ruolo che non esiste', () => {
  assert.equal(repartoProvino('Portiere'), 'portieri');
  assert.equal(repartoProvino('Libero'), null);
  assert.equal(repartoProvino(''), null);
});

console.log('\nLe tre partite della serata');

prova('le partite sono tre', () => {
  assert.equal(PARTITE, 3);
  assert.equal(partitaValida(1), 1);
  assert.equal(partitaValida(2), 2);
  assert.equal(partitaValida(3), 3);
});

prova('fuori dalle tre si torna alla prima', () => {
  /* Il numero arriva dall'indirizzo o dal corpo di una richiesta:
     qualunque cosa sia, deve finire su una casella che esiste. */
  [0, 4, 99, -1, 1.5, 'due', '', null, undefined, {}].forEach(v =>
    assert.equal(partitaValida(v), 1, 'partitaValida(' + JSON.stringify(v) + ')'));
});

prova('il numero scritto come testo vale lo stesso', () => {
  // Dall'indirizzo arriva sempre come stringa.
  assert.equal(partitaValida('2'), 2);
  assert.equal(partitaValida('3'), 3);
});

console.log('\nChi arriva tardi');

prova('all\'ora di tutti non si scrive niente', () => {
  /* Le 21:30 sono l'ora di tutti: scriverla accanto a undici facce su
     undici sarebbe rumore, non informazione. */
  assert.equal(oraTardi('21:30'), null);
  assert.equal(oraTardi(null), null);
  assert.equal(oraTardi(undefined), null);
  assert.equal(oraTardi(''), null);
});

prova('chi arriva dopo si vede, con la sua ora', () => {
  assert.equal(oraTardi('22:00'), '22:00');
  assert.equal(oraTardi('22:30'), '22:30');
  assert.equal(oraTardi('23:30'), '23:30');
});

prova('il confine e escluso, non incluso', () => {
  /* "dopo le 21:30, 21:30 escluso": mezz'ora piu tardi si vede, le
     21:30 spaccate no. */
  assert.equal(oraTardi(ORA_DEFAULT), null);
  assert.notEqual(oraTardi('22:00'), null);
});

prova('un\'ora impossibile non diventa un ritardo', () => {
  /* oraArrivo riporta dentro i limiti quello che non torna, e quello
     che torna alle 21:30 non e un ritardo. */
  assert.equal(oraTardi('03:00'), null);
  assert.equal(oraTardi('pippo'), null);
  assert.equal(oraTardi('21:17'), null);
});

console.log('\nCandidature dei provini');

const BUONA = { id: 'TizioACaso99', piattaforma: 'PC', ruoli: ['Attaccante'] };

prova('senza ID, piattaforma o ruolo non si accetta', () => {
  /* Sono le tre cose senza cui non si puo richiamare nessuno. */
  assert.ok(validaCandidatura({ ...BUONA, id: '   ' }).errore);
  assert.ok(validaCandidatura({ ...BUONA, piattaforma: '' }).errore);
  assert.ok(validaCandidatura({ ...BUONA, ruoli: [] }).errore);
  assert.ok(validaCandidatura(null).errore);
});

prova('una candidatura completa passa intera', () => {
  const v = validaCandidatura({
    ...BUONA, comp: ['FVPA'], club: ['Vecchio FC'],
    giorni: ['lunedì'], telefono: '+39 333', note: 'ciao'
  }).voce;
  assert.equal(v.id, 'TizioACaso99');
  assert.deepEqual(v.ruoli, ['Attaccante']);
  assert.equal(v.note, 'ciao');
});

prova('il resto puo mancare senza far cadere niente', () => {
  const v = validaCandidatura(BUONA).voce;
  assert.deepEqual(v.comp, []);
  assert.deepEqual(v.club, []);
  assert.equal(v.note, '');
});

prova('quello che e troppo lungo si taglia, non si rifiuta', () => {
  /* Una candidatura scritta male resta una persona che vuole giocare
     con noi: si taglia, non si butta. */
  const v = validaCandidatura({ ...BUONA, note: 'x'.repeat(5000) }).voce;
  assert.equal(v.note.length, LIMITI.note);
});

prova('non ci si puo fare un deposito con gli elenchi', () => {
  const v = validaCandidatura({
    ...BUONA,
    ruoli: Array(50).fill('Attaccante'),
    club: Array(99).fill('c')
  }).voce;
  assert.equal(v.ruoli.length, LIMITI.ruoli);
  assert.equal(v.club.length, LIMITI.club);
});

prova('roba che non e una lista non fa saltare niente', () => {
  const v = validaCandidatura({ ...BUONA, comp: 'non una lista', club: null }).voce;
  assert.deepEqual(v.comp, []);
  assert.deepEqual(v.club, []);
});

prova('senza che nessuno tocchi niente i ruoli sono tutti aperti', () => {
  assert.deepEqual(ripulisciChiusi(undefined), []);
  assert.deepEqual(ripulisciChiusi('Portiere'), []);
  assert.deepEqual(ripulisciChiusi(['Portiere', 'Portiere', 'Magazziniere']), ['Portiere']);
});

prova('un ruolo si chiude e si riapre senza toccare gli altri', () => {
  const uno = cambiaChiusi([], 'Portiere', false);
  const due = cambiaChiusi(uno, 'Attaccante', false);
  assert.deepEqual(due, ['Portiere', 'Attaccante']);
  assert.deepEqual(cambiaChiusi(due, 'Attaccante', false), due);
  assert.deepEqual(cambiaChiusi(due, 'Portiere', true), ['Attaccante']);
  assert.equal(cambiaChiusi([], 'Magazziniere', false), null);
  assert.equal(cambiaChiusi([], 'Portiere', 'no'), null);
});

prova('chi chiede un ruolo al completo viene riconosciuto, gli altri no', () => {
  assert.deepEqual(ruoliPieni(['Attaccante'], ['Portiere']), []);
  assert.deepEqual(ruoliPieni(['Attaccante', 'Portiere'], ['Portiere']), ['Portiere']);
  assert.match(frasePieni(['Portiere', 'Attaccante']), /portiere e attaccante/);
});

prova('il numero si ripulisce come lo vuole WhatsApp', () => {
  /* Chi si candida scrive come gli pare; WhatsApp vuole cifre
     attaccate col prefisso davanti. */
  assert.equal(numeroWhatsApp('+39 333 1234567'), '393331234567');
  assert.equal(numeroWhatsApp('333-123-4567'), '393331234567');
  assert.equal(numeroWhatsApp('0039 333 1234567'), '393331234567');
  assert.equal(numeroWhatsApp('  3331234567  '), '393331234567');
});

prova('il 39 si mette solo dove manca', () => {
  /* Un cellulare italiano ha dieci cifre e comincia per 3; col
     prefisso ne ha dodici. Sono due forme distinguibili, e vanno
     distinte: mettere il 39 a chi ce l'ha gia aprirebbe la chat di
     un numero che non esiste. */
  assert.equal(numeroWhatsApp('3331234567'), '393331234567');   // dieci: manca
  assert.equal(numeroWhatsApp('393331234567'), '393331234567'); // dodici: c'e gia
});

prova('un numero straniero non si tocca', () => {
  /* Indovinare un prefisso a chi ne ha gia uno suo sarebbe peggio che
     lasciarlo com'e. */
  assert.equal(numeroWhatsApp('+44 7700 900123'), '447700900123');
  assert.equal(numeroWhatsApp('+1 415 555 0123'), '14155550123');
});

prova('quello che non e un numero non apre nessuna chat', () => {
  /* Meglio nessun bottone che un bottone che apre la chat sbagliata:
     null e il segnale che al sito serve per non mostrarlo. */
  [null, undefined, '', '   ', 'ciao', '12345', '1'.repeat(20)].forEach(v =>
    assert.equal(numeroWhatsApp(v), null, JSON.stringify(v)));
});

prova('la pausa fra due invii e di due minuti', () => {
  const ora = Date.parse('2026-08-31T20:00:00Z');
  assert.equal(PAUSA_INVIO_MS, 2 * 60 * 1000);
  assert.equal(attesaInvio(null, ora), 0);
  assert.equal(attesaInvio(new Date(ora).toISOString(), ora), PAUSA_INVIO_MS);
  assert.equal(attesaInvio(new Date(ora - 3 * 60000).toISOString(), ora), 0);
});

console.log('\nChi e chi nella rosa');

const ROSA = [
  { nick: 'Il_Cigno-_-', altriId: ['FRANCESC000SSS'], img: 'cigno.jpeg' },
  { nick: 'RageeVII', img: 'rage.jpeg' },
  { nick: 'mimjcc', img: 'mim.jpeg' }
];

prova('si trova col nome nuovo', () => {
  assert.equal(indicizzaRosa(ROSA)['il_cigno-_-'].img, 'cigno.jpeg');
});

prova('si trova ancora col nome vecchio', () => {
  /* Serve davvero: su eLudo continua a chiamarsi come prima, e senza
     questo la sua faccia sparirebbe dalle statistiche del campionato
     il giorno stesso del cambio di nome. */
  assert.equal(indicizzaRosa(ROSA)['francesc000sss'].img, 'cigno.jpeg');
});

prova('maiuscole e spazi non contano, come ovunque nel sito', () => {
  const r = indicizzaRosa(ROSA);
  assert.equal(r[piatto('  FRANCESC000SSS ')].img, 'cigno.jpeg');
  assert.equal(r[piatto('rageevii')].img, 'rage.jpeg');
});

prova('chi non ha nomi vecchi funziona come prima', () => {
  const r = indicizzaRosa(ROSA);
  assert.equal(r['mimjcc'].img, 'mim.jpeg');
  assert.equal(r['nessuno'], undefined);
});

prova('il nick vince sul nome vecchio di un altro', () => {
  /* Se qualcuno prendesse un ID che era di un altro, la scheda giusta
     e quella di chi ce l'ha adesso come nick. */
  const contesa = [
    { nick: 'vecchio-di-uno', img: 'nuovo.jpeg' },
    { nick: 'altro', altriId: ['vecchio-di-uno'], img: 'passato.jpeg' }
  ];
  assert.equal(indicizzaRosa(contesa)['vecchio-di-uno'].img, 'nuovo.jpeg');
});

prova('una rosa vuota non fa saltare niente', () => {
  assert.deepEqual(indicizzaRosa([]), {});
  assert.deepEqual(indicizzaRosa(null), {});
});

console.log('\nIl campionato letto da eLudo');

prova('si guardano prima i campionati in corso, poi i finiti', () => {
  const id = v => ordinaEventi(v).map(e => e.eventId);
  assert.deepEqual(id([
    { eventId: 31, eventStatus: 'ended' },
    { eventId: 487, eventStatus: 'started' },
    { eventId: 483, eventStatus: 'started' },
    { eventId: 500, eventStatus: 'registration' }
  ]), [487, 483, 500, 31]);
});

prova('se sono tutti finiti si parte dall\'ultimo', () => {
  /* Fra una stagione e l'altra la pagina racconta com'e andata,
     invece di restare vuota per mesi. */
  assert.equal(ordinaEventi([
    { eventId: 12, eventStatus: 'ended' },
    { eventId: 31, eventStatus: 'ended' }
  ])[0].eventId, 31);
});

prova('senza campionati non si inventa niente', () => {
  assert.deepEqual(ordinaEventi([]), []);
  assert.deepEqual(ordinaEventi(null), []);
});

prova('una coppa non e un campionato: si passa oltre', () => {
  /* Il guasto di dicembre: dentro la Coppa Italia ci siamo, ma un
     girone all'italiana non c'e, e la pagina restava alla stagione
     prima. */
  const coppa = {
    teams: [{ teamId: 265, originalTeam: 265 }],
    subEvents: [{ name: 'Champions League', phases: [
      { id: 1, eventType: 'champions_league_with_subphases', teams: [{ teamId: 265, group: 'A' }] }] }]
  };
  assert.equal(trovaNoi(coppa, 265), null);
});

prova('la serie si legge dalla sezione, o dal nome dell\'evento', () => {
  assert.equal(nomeSerie({ name: 'Eludo League' }, { serie: 'Serie B' }), 'Serie B');
  assert.equal(nomeSerie({ name: 'EIGC Eludo League Serie C' }, { serie: 'Campionato' }), 'Serie C');
  assert.equal(nomeSerie({ name: 'Torneo' }, { serie: 'Girone unico' }), 'Girone unico');
});

prova('la squadra si trova dall\'identita permanente, non dal nome', () => {
  /* Ogni stagione crea una squadra nuova con un id nuovo; quella del
     club non cambia mai. E il nome puo essere scritto diverso. */
  const ev = {
    teams: [{ teamId: 900, originalTeam: 265 }, { teamId: 901, originalTeam: 12 }],
    subEvents: [{
      name: 'Serie B',
      phases: [
        { id: 5, eventType: 'bracket', teams: [{ teamId: 900, group: 'A' }] },
        { id: 7, eventType: 'roundRobin', teams: [{ teamId: 901, group: 'A' }, { teamId: 900, group: 'B' }] }
      ]
    }]
  };
  const noi = trovaNoi(ev, 265);
  assert.equal(noi.serie, 'Serie B');
  assert.equal(noi.girone, 'B');
  assert.equal(noi.idStagione, 900);
  assert.equal(noi.fase.id, 7, 'deve prendere il campionato, non il tabellone');
});

prova('se il club non e nell\'evento non si tira a indovinare', () => {
  assert.equal(trovaNoi({ teams: [], subEvents: [] }, 265), null);
});

prova('due giocatori senza identificativo non diventano la stessa persona', () => {
  /* Succede in due partite su tredici della Serie C: i gol di tutti
     finivano sommati sul primo dell'elenco. */
  const partite = [
    { matchGroup: 'A', playerStats: [
      { teamId: 1, gamerTag: 'uno', goal: 2, assists: 0, vote: 7 },
      { teamId: 1, gamerTag: 'due', goal: 1, assists: 1, vote: 6 }] },
    { matchGroup: 'A', playerStats: [{ playerId: 5, teamId: 1, gamerTag: 'Uno', goal: 1, assists: 0, vote: 8 }] }
  ];
  const r = raccogliStatistiche(partite, { 1: 'Monaci' }, 'A', 1);
  assert.deepEqual(r.map(p => [p.nome, p.gol, p.partite]), [['uno', 3, 2], ['due', 1, 1]]);
});

prova('la stessa persona con due identificativi resta una', () => {
  const partite = [
    { matchGroup: 'A', playerStats: [{ playerId: 7, teamId: 1, gamerTag: 'Mish__97', goal: 4, assists: 3, vote: 8 }] },
    { matchGroup: 'A', playerStats: [{ playerId: 99, teamId: 1, gamerTag: 'Mish__97 ', goal: 1, assists: 0, vote: 6 }] }
  ];
  const r = raccogliStatistiche(partite, { 1: 'Monaci' }, 'A', 1);
  assert.equal(r.length, 1);
  assert.deepEqual([r[0].gol, r[0].assist, r[0].partite, r[0].voto], [5, 3, 2, 7]);
});

prova('uno spazio in fondo al nome non fa due giocatori', () => {
  /* Su eLudo lo stesso giocatore compare a volte come "rageevii " e a
     volte come "rageevii". Contando per nome, il capitano risultava
     due persone con i gol divisi a meta. */
  const partite = [
    { matchGroup: 'A', playerStats: [{ playerId: 7, teamId: 1, gamerTag: 'rageevii ', goal: 2, assists: 1, vote: 8 }] },
    { matchGroup: 'A', playerStats: [{ playerId: 7, teamId: 1, gamerTag: 'rageevii',  goal: 3, assists: 0, vote: 7 }] }
  ];
  const r = raccogliStatistiche(partite, { 1: 'Monaci' }, 'A', 1);
  assert.equal(r.length, 1, 'deve restare una persona sola');
  assert.equal(r[0].gol, 5);
  assert.equal(r[0].assist, 1);
  assert.equal(r[0].partite, 2);
  assert.equal(r[0].nome, 'rageevii', 'il nome si mostra pulito');
});

prova('si contano solo le partite del nostro girone', () => {
  /* Una classifica marcatori che mescola girone A e girone B
     racconta un campionato che nessuno ha giocato. */
  const partite = [
    { matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 1, gamerTag: 'nostro', goal: 1 }] },
    { matchGroup: 'B', playerStats: [{ playerId: 2, teamId: 2, gamerTag: 'altrove', goal: 9 }] }
  ];
  const r = raccogliStatistiche(partite, { 1: 'Monaci', 2: 'Altri' }, 'A', null);
  assert.equal(r.length, 1);
  assert.equal(r[0].nome, 'nostro');
});

prova('il voto medio esce dalle partite in cui c\'e un voto', () => {
  /* Chi non ha voto in una partita non deve abbassare la media: una
     partita senza voto e un dato mancante, non uno zero. */
  const partite = [
    { matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 1, gamerTag: 'x', goal: 0, vote: 8 }] },
    { matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 1, gamerTag: 'x', goal: 0 }] },
    { matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 1, gamerTag: 'x', goal: 0, vote: 7 }] }
  ];
  const r = raccogliStatistiche(partite, { 1: 'Monaci' }, 'A', 1);
  assert.equal(r[0].voto, 7.5);
  assert.equal(r[0].partite, 3);
});

prova('chi non ha mai un voto non ne prende uno finto', () => {
  const partite = [{ matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 1, gamerTag: 'x', goal: 1 }] }];
  assert.equal(raccogliStatistiche(partite, { 1: 'M' }, 'A', 1)[0].voto, null);
});

prova('una squadra sparita non lascia un numero al posto del nome', () => {
  const partite = [{ matchGroup: 'A', playerStats: [{ playerId: 1, teamId: 99, gamerTag: 'x', goal: 1 }] }];
  assert.equal(raccogliStatistiche(partite, {}, 'A', null)[0].squadra, 'squadra ritirata');
});

prova('i nomi si appiattiscono come fa il resto del sito', () => {
  assert.equal(piatto('  RageeVII '), 'rageevii');
  assert.equal(piatto(null), '');
});

console.log('\nL\'ora di arrivo');

prova('chi non tocca niente arriva alle 21:30', () => {
  assert.equal(ORA_DEFAULT, '21:30');
  assert.equal(oraArrivo(undefined), '21:30');
  assert.equal(oraArrivo(''), '21:30');
  assert.equal(oraArrivo(null), '21:30');
});

prova('un\'ora scritta bene passa com\'e', () => {
  assert.equal(oraArrivo('21:30'), '21:30');
  assert.equal(oraArrivo('22:30'), '22:30');
  assert.equal(oraArrivo('23:30'), '23:30');
  assert.equal(oraArrivo('22:00'), '22:00');
});

prova('si accettano solo le mezz\'ore', () => {
  /* Le frecce si muovono di mezz'ora: un 21:17 puo arrivare solo da
     una richiesta costruita a mano, e non deve finire in archivio. */
  assert.equal(oraArrivo('21:17'), '21:30');
  assert.equal(oraArrivo('21:45'), '21:30');
});

prova('fuori dai due capi si torna dentro invece di rifiutare', () => {
  /* Una risposta con l'ora storta resta una risposta: perderla per
     colpa di un numero sarebbe il modo peggiore di trattarla. */
  assert.equal(oraArrivo('04:00'), '21:30');
  assert.equal(oraArrivo('18:00'), '21:30');
  assert.equal(oraArrivo('23:00'), '23:00');
});

prova('prima delle 21:30 non si scende', () => {
  /* L'ora in cui si comincia e anche la prima che si puo dire: non
     esiste un arrivo prima dell'inizio. */
  assert.equal(ORA_DEFAULT, '21:30');
  assert.equal(scorriOra('21:30', -1), '21:30');
  assert.equal(oraArrivo('21:00'), '21:30');
  assert.equal(oraArrivo('09:30'), '21:30');
});

prova('roba che non e un\'ora vale come non toccata', () => {
  assert.equal(oraArrivo('domani'), '21:30');
  assert.equal(oraArrivo('99:99'), '21:30');
  assert.equal(oraArrivo({}), '21:30');
});

prova('le frecce si muovono di mezz\'ora', () => {
  assert.equal(scorriOra('21:30', 1), '22:00');
  assert.equal(scorriOra('22:30', -1), '22:00');
  assert.equal(scorriOra('22:00', 1), '22:30');
});

prova('le frecce si fermano ai due capi', () => {
  /* Ferme e non in tondo: dalle 23:30 si deve poter tornare
     indietro, non ricominciare da capo. */
  assert.equal(scorriOra('23:30', 1), '23:30');
  assert.equal(scorriOra('21:30', -1), '21:30');
  assert.equal(scorriOra('23:00', 1), '23:30');
  assert.equal(scorriOra('22:00', -1), '21:30');
});

prova('dalle 21:30 alle 23:30 ci sono quattro mezz\'ore e poi ci si ferma', () => {
  /* Nessun buco e nessun giro in tondo: quattro passi coprono tutta
     la fascia, e dal quinto in poi non si muove piu. */
  const passi = [];
  let ora = ORA_DEFAULT;
  for (let i = 0; i < 6; i++) { ora = scorriOra(ora, 1); passi.push(ora); }
  assert.deepEqual(passi, ['22:00', '22:30', '23:00', '23:30', '23:30', '23:30']);

  let giu = ORA_DEFAULT;
  for (let i = 0; i < 10; i++) giu = scorriOra(giu, -1);
  assert.equal(giu, '21:30');
});

console.log('\nIl campionato letto da FVPA');

const STEMMA = id => '/api/v1/clubs/' + id + '/logo/';

prova('si cercano le leghe in corso, non le coppe ne le bozze', () => {
  const comp = (name, status, format, starts_at) =>
    ({ name, status, starts_at, stages: [{ id: name, format }] });
  const fasi = fasiPossibili([
    comp('Vecchia', 'COMPLETED', 'ROUND_ROBIN', '2025-10-01'),
    comp('Coppa', 'IN_PROGRESS', 'KNOCKOUT', '2026-11-05'),
    comp('Lega C1', 'IN_PROGRESS', 'ROUND_ROBIN', '2026-10-19'),
    comp('San Marino', 'REGISTRATION_OPEN', 'ROUND_ROBIN', '2027-01-20'),
    comp('Prova', 'ARCHIVED', 'ROUND_ROBIN', '2026-11-05')
  ]);
  assert.deepEqual(fasi.map(f => f.competizione), ['Lega C1', 'Vecchia']);
});

prova('gol e assist della stessa persona finiscono su una riga sola', () => {
  const d = distillaFvpa({ fase: 'x', competizione: 'Lega C1', inCorso: true },
    [{ registration_id: 'b', position: 2, club_name: 'Monaci Shaolin', club_logo: STEMMA(CLUB_FVPA),
       played: 18, wins: 10, draws: 4, losses: 4, goals_for: 34, goals_against: 17, goal_difference: 17, points: 34 },
     { registration_id: 'a', position: 1, club_name: 'Altri', club_logo: STEMMA('zzz'),
       played: 18, wins: 14, draws: 3, losses: 1, goals_for: 47, goals_against: 10, goal_difference: 37, points: 45 }],
    [{ player_id: 1, player_gamertag: 'RageeVII', club_name: 'Monaci Shaolin', club_logo: STEMMA(CLUB_FVPA), goals: 5 },
     { player_id: 2, player_gamertag: 'Avversario', club_name: 'Altri', club_logo: STEMMA('zzz'), goals: 9 }],
    [{ player_id: 1, player_gamertag: 'RageeVII', club_name: 'Monaci Shaolin', club_logo: STEMMA(CLUB_FVPA), assists: 11 }]);

  assert.equal(d.noi.squadra.posizione, 2);
  assert.equal(d.noi.squadra.squadre, 2);
  assert.deepEqual(d.nostri.map(p => [p.nome, p.gol, p.assist, p.voto]), [['RageeVII', 5, 11, null]]);
  assert.deepEqual(d.marcatori.map(p => p.nome), ['Avversario', 'RageeVII']);
  assert.deepEqual(d.assistman.map(p => p.nome), ['RageeVII'], 'chi non ha assist non e un assistman');
});

prova('ogni minuto la classifica, ogni quarto d\'ora tutto', () => {
  const ora = Date.parse('2026-12-28T21:00:00Z');
  const copia = (letto, intero) => ({
    letto: new Date(ora - letto).toISOString(), lettoIntero: new Date(ora - intero).toISOString() });
  assert.equal(cheFare(null, ora), 'intero');
  assert.equal(cheFare(copia(5000, 5000), ora), 'niente');
  assert.equal(cheFare(copia(RITOCCO_MS, 5 * 60000), ora), 'ritocco');
  assert.equal(cheFare(copia(1000, INTERO_MS), ora), 'intero');
  assert.equal(cheFare({ letto: 'boh' }, ora), 'intero');
});

console.log('\nGli appuntamenti della giornata');

prova('alle 8:30 si da il buongiorno', () => {
  assert.equal(fasciaDi(8, 30), 'mattina');
});

prova('alle 8:00 non si sveglia nessuno', () => {
  /* Girando ogni mezz'ora, l'esecuzione delle 8:00 esiste eccome: se
     non distinguesse i minuti, il buongiorno partirebbe mezz'ora
     prima. */
  assert.equal(fasciaDi(8, 0), null);
  assert.equal(fasciaDi(8, 29), null);
});

prova('una sveglia in ritardo non fa saltare l\'avviso', () => {
  /* La finestra era di mezz'ora, e GitHub passa ogni quattro ore: su
     settantadue giorni quella delle 14:00 e stata centrata due volte. */
  assert.equal(fasciaDi(8, 31), 'mattina');
  assert.equal(fasciaDi(11, 40), 'mattina');
  assert.equal(fasciaDi(14, 30), 'pomeriggio');
  assert.equal(fasciaDi(17, 59), 'pomeriggio');
  assert.equal(fasciaDi(19, 59), 'sera');
  assert.equal(fasciaDi(23, 59), 'riepilogo');
});

prova('ogni fascia comincia al suo minuto e non prima', () => {
  assert.equal(fasciaDi(13, 59), null);
  assert.equal(fasciaDi(14, 0), 'pomeriggio');
  assert.equal(fasciaDi(18, 0), 'sera');
  assert.equal(fasciaDi(20, 0), 'riepilogo');
});

prova('di notte e a ridosso del secondo avviso non succede niente', () => {
  for (let o = 0; o < 8; o++) assert.equal(fasciaDi(o, 30), null, 'alle ' + o + ':30');
  assert.equal(fasciaDi(13, 0), null, 'il buongiorno alle 13 sarebbe una domanda doppia');
});

prova('una notifica scade quando parte la successiva', () => {
  assert.equal(validitaDi('mattina', 8, 30), 5.5 * 3600);
  assert.equal(validitaDi('mattina', 12, 30), 1.5 * 3600);
  assert.equal(validitaDi('pomeriggio', 14, 0), 4 * 3600);
  assert.equal(validitaDi('sera', 19, 30), 1800);
  assert.equal(validitaDi('inventata', 19, 30), 0);
});

prova('alla sveglia si dice fra quanto ripassare', () => {
  const oggi = '2026-12-28', domani = '2026-12-29';
  assert.equal(secondiAlProssimo([oggi], oggi, 14, 0), 4 * 3600);
  assert.equal(secondiAlProssimo([oggi], oggi, 7, 0), 1.5 * 3600);
  assert.equal(secondiAlProssimo([oggi], oggi, 20, 1), null, 'dopo il riepilogo la giornata e finita');
  assert.equal(secondiAlProssimo([oggi, domani], oggi, 23, 30), 9 * 3600);
  assert.equal(secondiAlProssimo([], oggi, 14, 0), null);
});

prova('una sveglia in ritardo non e una sveglia ferma', () => {
  const ora = Date.parse('2026-12-28T12:00:00Z');
  const fa = ore => new Date(ora - ore * 3600000).toISOString();
  assert.equal(oreDiSilenzio(fa(11), ora), null, 'il ritardo piu lungo mai visto');
  assert.equal(oreDiSilenzio(fa(30), ora), 30);
  assert.equal(oreDiSilenzio(null, ora), null, 'appena pubblicato: ancora non si sa');
});

prova('le quattro fasce sono quattro nomi diversi', () => {
  /* Il segno di spunta contro il doppio invio usa il nome della
     fascia come chiave: due fasce che si chiamassero uguale si
     spegnerebbero a vicenda, e una delle due non partirebbe mai. */
  const nomi = [fasciaDi(8, 30), fasciaDi(14, 0), fasciaDi(18, 0), fasciaDi(20, 0)];
  assert.equal(new Set(nomi).size, 4);
});

console.log('\nLa pausa fra un sollecito e l\'altro');

const ADESSO = Date.parse('2026-08-29T15:00:00Z');
const fa = minuti => new Date(ADESSO - minuti * 60000).toISOString();

prova('chi non e mai stato sollecitato si sollecita subito', () => {
  assert.equal(attesaSollecito(null, ADESSO), 0);
  assert.equal(attesaSollecito(undefined, ADESSO), 0);
  assert.equal(attesaSollecito('', ADESSO), 0);
});

prova('appena sollecitato si aspetta un quarto d\'ora', () => {
  assert.equal(attesaSollecito(fa(0), ADESSO), PAUSA_SOLLECITO_MS);
});

prova('a meta pausa manca la meta', () => {
  assert.equal(attesaSollecito(fa(7), ADESSO), 8 * 60000);
});

prova('passati i quindici minuti si puo di nuovo', () => {
  assert.equal(attesaSollecito(fa(15), ADESSO), 0);
  assert.equal(attesaSollecito(fa(60), ADESSO), 0);
});

prova('al quindicesimo minuto esatto e gia libero', () => {
  /* Il confine conta: a 14:59 si aspetta ancora, a 15:00 spaccati no.
     Se il conto fosse col maggiore-uguale sbagliato, il bottone
     resterebbe spento per sempre di un millisecondo. */
  assert.ok(attesaSollecito(fa(14.99), ADESSO) > 0);
  assert.equal(attesaSollecito(fa(15), ADESSO), 0);
});

prova('una data incomprensibile non blocca nessuno', () => {
  /* Meglio un sollecito di troppo che un bottone spento per sempre
     per colpa di una riga d'archivio scritta male. */
  assert.equal(attesaSollecito('domani mattina', ADESSO), 0);
  assert.equal(attesaSollecito('2026-13-45T99:99:99Z', ADESSO), 0);
});

prova('una data nel futuro fa aspettare tutta la pausa', () => {
  /* Orologio sfasato da qualche parte. Fra i due sbagli possibili si
     sceglie quello che al massimo fa aspettare un quarto d'ora di
     troppo, invece di quello che fa suonare un telefono a ripetizione. */
  const fraDieciMinuti = new Date(ADESSO + 10 * 60000).toISOString();
  assert.equal(attesaSollecito(fraDieciMinuti, ADESSO), PAUSA_SOLLECITO_MS);
});

prova('la pausa e di quindici minuti', () => {
  assert.equal(PAUSA_SOLLECITO_MS, 15 * 60 * 1000);
});

prova('le caselle stanno dentro il campo', () => {
  CASELLE.forEach(c => {
    assert.ok(c.x >= 5 && c.x <= 95, c.id + ' fuori in orizzontale');
    assert.ok(c.y >= 5 && c.y <= 95, c.id + ' fuori in verticale');
  });
});

/* ============================================================
   I BOTTONI DENTRO LA NOTIFICA
   ------------------------------------------------------------
   Il service worker era l'unico pezzo senza nessuna prova addosso,
   ed e quello che si controlla meno: gira dentro il telefono, senza
   pagina, e quando qualcuno dice "ho premuto presente e mi ha
   segnato assente" non c'e niente da guardare.

   Queste prove caricano il file vero e gli premono i bottoni. Non
   sono un browser: non provano che Android consegni l'azione giusta.
   Provano che, data l'azione, parta la cosa giusta — la meta di cui
   rispondiamo noi.
   ============================================================ */

console.log('\nI bottoni dentro la notifica');

const CARICO = {
  titolo: 'Allenamento oggi',
  testo:  'Giovedì 3 settembre: ci sei stasera?',
  data:   '2026-09-03',
  vai:    'https://monacishaolin.it/area-riservata?giorno=2026-09-03'
};

await provaLenta('la notifica non porta bottoni, e dice cosa fare', async () => {
  /* I bottoni ci sono stati e sono stati tolti. Tre tentativi, tre
     volte lo stesso finale: preme e risulta assente. Ogni rimedio
     provato — le etichette, la posizione, il bottone della conferma —
     era una scommessa su quale fosse il pezzo rotto, e da dentro il
     service worker non si vede quale bottone venga toccato.

     Senza bottoni non esiste piu nessun gesto che possa registrare una
     risposta che nessuno ha voluto dare: il tocco apre il sito, e li
     si risponde sotto i propri occhi.

     Questa prova tiene ferma la scelta. Se un giorno tornano deve
     essere una decisione, non una svista. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica(CARICO);

  assert.deepEqual(n.opzioni.actions, []);
  assert.match(n.opzioni.body, /Tocca qui per rispondere/,
    'senza bottoni la notifica deve dire da sola cosa fare');
  assert.equal(n.opzioni.data.data, '2026-09-03', 'la data se la porta dietro');
  assert.equal(n.opzioni.data.vai, 'https://monacishaolin.it/area-riservata?giorno=2026-09-03',
    'e l’indirizzo che apre la giornata giusta');
});

await provaLenta('un avviso della bacheca non si sporca di istruzioni', async () => {
  /* "Tocca qui per rispondere" sotto un annuncio non vorrebbe dire
     niente: non c'e niente a cui rispondere. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica({ titolo: 'Bacheca', testo: 'Nuovo avviso' });
  assert.equal(n.opzioni.body, 'Nuovo avviso');
});

await provaLenta('due candidature sono due notifiche, non una sola', async () => {
  const sw = accendiSW();
  const una = await sw.arrivaNotifica({ titolo: 'x', testo: 'a', tag: 'candidatura-Uno', vai: '/area-riservata?tab=gestione' });
  assert.equal(una.opzioni.tag, 'candidatura-Uno');
  assert.equal(una.opzioni.body, 'a', 'niente "tocca qui per rispondere"');
  assert.equal(una.opzioni.data.vai, '/area-riservata?tab=gestione');
  const allenamento = await sw.arrivaNotifica(CARICO);
  assert.equal(allenamento.opzioni.tag, 'convocazione-2026-09-03', 'le convocazioni restano come prima');
});

await provaLenta('la prova sul proprio telefono avvisa la pagina, le altre no', async () => {
  const sentiti = [];
  const sw = accendiSW('monsha/sw.js', undefined, [{ postMessage: m => sentiti.push(m.tipo) }]);
  await sw.arrivaNotifica(CARICO);
  assert.deepEqual(sentiti, []);
  await sw.arrivaNotifica({ titolo: 'Funziona', testo: 'x', tag: 'prova-mia', prova: true });
  assert.deepEqual(sentiti, ['prova-arrivata']);
});

await provaLenta('premendo PRESENTE parte presente', async () => {
  /* La segnalazione era esattamente questa: "su Android premo
     presente e mi segna assente". Qui si vede cosa parte davvero. */
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'presente', ora: '21:30' } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');

  assert.equal(sw.inviate.length, 1, 'una sola richiesta');
  assert.equal(sw.inviate[0].indirizzo, '/api/convocazioni/rispondi');
  assert.equal(sw.inviate[0].corpo.stato, 'presente');
  assert.equal(sw.inviate[0].corpo.data, '2026-09-03', 'e sulla giornata della notifica');
});

await provaLenta('premendo ASSENTE parte assente', async () => {
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'assente', ora: null } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'assente');
  assert.equal(sw.inviate[0].corpo.stato, 'assente');
});

await provaLenta('la risposta porta la traccia di cosa ha visto il service worker', async () => {
  /* Uno preme il bottone di sinistra e il server riceve assente,
     sempre. Da dentro il service worker il dito non si vede, ma si
     vede cosa il browser dice sia stato premuto e QUALI BOTTONI la
     notifica avesse addosso in quel momento. E l'unica cosa che
     trasforma un racconto in una prova. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');

  const t = sw.inviate[0].corpo.traccia;
  assert.equal(t.azione, 'presente', 'quel che il browser dice sia stato premuto');
  assert.equal(t.tag, 'convocazione-2026-09-03');
  assert.deepEqual(t.bottoni, [],
    'i bottoni che la notifica aveva davvero addosso: adesso nessuno');
});

await provaLenta('la traccia si porta dietro anche un ordine rovesciato', async () => {
  /* Se un giorno la notifica arrivasse con i bottoni al contrario, la
     traccia lo direbbe invece di lasciarcelo dedurre. Qui si finge
     quel caso a mano: la prova e che il service worker copia quel che
     trova, senza rimetterlo in ordine per conto suo. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica(CARICO);
  await sw.spara('notificationclick', {
    action: 'assente',
    notification: {
      data: n.opzioni.data, tag: 'strano', title: 'Allenamento oggi', close: () => {},
      actions: [{ action: 'assente', title: '✅ Ci sono' },
                { action: 'presente', title: '❌ Non ci sono' }]
    }
  });
  assert.deepEqual(sw.inviate[0].corpo.traccia.bottoni,
    ['assente·✅ Ci sono', 'presente·❌ Non ci sono']);
  assert.equal(sw.inviate[0].corpo.traccia.tag, 'strano');
});

await provaLenta('la risposta dice da dove viene', async () => {
  const sw = accendiSW();
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  assert.equal(sw.inviate[0].corpo.da, 'notifica');
});

await provaLenta('la conferma dice quel che ha scritto il server, non quel che si e premuto', async () => {
  /* Prima la conferma ripeteva l'azione, e quindi non poteva
     contraddire nessuno: era un'eco, non una conferma. Se un giorno
     dall'altra parte finisce una cosa diversa, si deve vedere sul
     telefono nel momento in cui succede. */
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'assente', ora: null } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  assert.equal(sw.mostrate[1].titolo, 'Segnato assente');
});

await provaLenta('la conferma di un presente dice anche a che ora', async () => {
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'presente', ora: '22:30' } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  assert.equal(sw.mostrate[1].titolo, 'Segnato presente — arrivi alle 22:30');
});

await provaLenta('un tocco sul corpo apre il sito e non risponde per nessuno', async () => {
  /* E sempre questo su iPhone, dove i bottoni non esistono. Se
     toccare la notifica registrasse una risposta, meta squadra
     risulterebbe presente per aver solo guardato. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, '');
  assert.equal(sw.inviate.length, 0, 'niente e partito');
  assert.deepEqual(sw.aperte, ['https://monacishaolin.it/area-riservata?giorno=2026-09-03']);
});

await provaLenta('un annuncio senza giornata non ha bottoni', async () => {
  /* "Presente / Assente" sotto un avviso della bacheca non vorrebbe
     dire niente, e premerli scriverebbe su una data vuota. */
  const sw = accendiSW();
  const n = await sw.arrivaNotifica({ titolo: 'Bacheca', testo: 'Nuovo avviso' });
  assert.deepEqual(n.opzioni.actions, []);
});

await provaLenta('la conferma NON porta bottoni', async () => {
  /* Ne ha avuto uno per mezza giornata: l'opposto di quel che era
     stato registrato, per riparare in un tocco. Idea giusta, posto
     sbagliato — su Android la conferma compare dove il dito ha appena
     premuto, e un secondo tocco capovolgeva la risposta appena data.

     Questa prova esiste perche quel bottone non torni per distrazione:
     se un giorno deve tornare, sara una decisione, e questa riga
     cambiera insieme al resto. */
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'assente', ora: null } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');

  const conferma = sw.mostrate[1];
  assert.equal(conferma.titolo, 'Segnato assente');
  assert.deepEqual(conferma.opzioni.actions, []);
  assert.equal(conferma.opzioni.data.data, '2026-09-03',
    'la data resta: toccando la conferma si apre il sito sulla giornata giusta');
});

await provaLenta('una seconda risposta si riconosce da quale notifica veniva', async () => {
  /* Questa e la prova che serve all'indagine in corso. Se un tocco
     solo finisce per registrare due risposte, la seconda arriva da un
     altro evento — e la traccia dice da QUALE notifica, con la sua
     etichetta e i suoi bottoni.

     Qui si finge il caso peggiore: un secondo click che arriva dalla
     conferma. Il service worker lo esegue — non ha modo di sapere se
     quel tocco lo voleva qualcuno — ma lascia scritto da dove veniva,
     ed e cosi che lo si riconosce dopo. */
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'presente', ora: '21:30' } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  await sw.premi(sw.mostrate[1], 'assente');

  assert.equal(sw.inviate.length, 2);
  assert.equal(sw.inviate[1].corpo.stato, 'assente');
  assert.equal(sw.inviate[1].corpo.traccia.tag, 'esito-2026-09-03',
    'l’etichetta dice che veniva dalla conferma e non dalla convocazione');
  assert.equal(sw.inviate[0].corpo.traccia.tag, 'convocazione-2026-09-03');
});

await provaLenta('nemmeno dopo un presente compare un bottone', async () => {
  /* L'altro verso della stessa regola: la conferma non offre mai un
     modo di capovolgersi in un tocco, in nessuna delle due direzioni. */
  const sw = accendiSW('monsha/sw.js', { ok: true, dati: { ok: true, stato: 'presente', ora: '21:30' } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  assert.deepEqual(sw.mostrate[1].opzioni.actions, []);
  assert.match(sw.mostrate[1].opzioni.body, /dal sito/);
});

await provaLenta('se il server rifiuta non si mostra una conferma falsa', async () => {
  /* Sessione scaduta, giornata chiusa, rete assente: si apre il sito,
     dove la persona vede cosa e successo. Dire "segnato presente"
     quando non e stato segnato niente e il modo piu sicuro di
     ritrovarsi con una squadra in meno. */
  const sw = accendiSW('monsha/sw.js', { ok: false, stato: 409, dati: { errore: 'chiusa' } });
  const n = await sw.arrivaNotifica(CARICO);
  await sw.premi(n, 'presente');
  assert.equal(sw.mostrate.length, 1, 'solo la notifica di partenza');
  assert.equal(sw.aperte.length, 1, 'si apre il sito');
});

console.log('\n' + fatte + ' passate, ' + rotte + ' rotte\n');
process.exit(rotte ? 1 : 0);
