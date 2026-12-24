/* =============================================================
   MONACI SHAOLIN — il campionato FVPA
   -------------------------------------------------------------
   Come eLudo: il sito e un'applicazione che si disegna da sola, ma i
   numeri li prende da un'API che risponde a chiunque, senza accesso.
   Si legge quella.

   Il club ha un identificativo che non cambia, e in quale lega giochi
   non e scritto da nessuna parte: si guardano le leghe in corso e si
   prende quella nella cui classifica ci siamo noi. Il giorno che si
   sale dalla C1 alla B non c'e una riga da cambiare.

   Cosa NON si chiama: l'elenco dei tesserati del club. E pubblico pure
   quello, ma dentro ci sono i profili delle persone e qui non serve:
   nelle classifiche dei singoli c'e il nome in gioco, e basta quello.
   ============================================================= */

import { nostraSquadra } from './campionato.mjs';

const API = 'https://www.fvpa.net/api/v1/';

/* L'identita del club su FVPA: l'unico valore scritto a mano. */
export const CLUB_FVPA = '2a22e06e-2b0c-4f79-8712-46c20c1e0527';

async function prendi(percorso) {
  const r = await fetch(API + percorso, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(9000)
  });
  if (!r.ok) throw new Error('fvpa ' + percorso + ': ' + r.status);
  return r.json();
}

/* Nelle righe l'identificativo del club non e un campo a se: sta dentro
   l'indirizzo dello stemma. Si guarda li, e non il nome, che domani
   puo essere scritto diverso. */
export const eNostra = riga =>
  String((riga && riga.club_logo) || '').includes('/clubs/' + CLUB_FVPA + '/');

/* Le fasi in cui cercarci: solo gironi, perche una coppa a eliminazione
   non ha una classifica che voglia dire qualcosa. Prima le leghe in
   corso, poi quelle finite, dalla piu recente; quelle archiviate, in
   bozza o ancora in iscrizione restano fuori. */
export function fasiPossibili(competizioni) {
  const rango = { IN_PROGRESS: 0, COMPLETED: 1 };
  return (competizioni || [])
    .filter(c => c && c.status in rango)
    .sort((a, b) => rango[a.status] - rango[b.status] ||
      String(b.starts_at).localeCompare(String(a.starts_at)))
    .flatMap(c => (c.stages || [])
      .filter(s => s.format === 'ROUND_ROBIN')
      .map(s => ({ fase: s.id, competizione: c.name, inCorso: c.status === 'IN_PROGRESS' })));
}

async function trovaFase() {
  const fasi = fasiPossibili(await prendi('competitions/'));
  for (const inCorso of [true, false]) {
    const gruppo = fasi.filter(f => f.inCorso === inCorso);
    const lette = await Promise.all(gruppo.map(f => prendi('stages/' + f.fase + '/standings/')));
    const i = lette.findIndex(righe => righe.some(eNostra));
    if (i >= 0) return gruppo[i];
  }
  throw new Error('il club non e in nessuna lega FVPA');
}

/* Da tre elenchi alla stessa forma che ha eLudo, cosi la pagina ha un
   modo solo di disegnare. FVPA non pubblica voti ne presenze dei
   singoli: restano nulli, e la pagina non mostra quelle colonne invece
   di riempirle di zeri che non sono zeri. */
export function distillaFvpa(fase, righe, gol, assist) {
  const classifica = righe.map(r => ({
    id: r.registration_id,
    pos: r.position,
    squadra: r.club_name,
    noi: eNostra(r),
    giocate: r.played,
    v: r.wins, n: r.draws, p: r.losses,
    gf: r.goals_for, gs: r.goals_against, dr: r.goal_difference,
    punti: r.points
  })).sort((a, b) => a.pos - b.pos);

  const per = new Map();
  const metti = (voci, campo, origine) => voci.forEach(v => {
    if (!per.has(v.player_id)) per.set(v.player_id, {
      nome: String(v.player_gamertag || '').trim(),
      squadra: v.club_name,
      nostro: eNostra(v),
      partite: null, gol: 0, assist: 0, voto: null
    });
    per.get(v.player_id)[campo] = v[origine] || 0;
  });
  metti(gol, 'gol', 'goals');
  metti(assist, 'assist', 'assists');

  const tutti = [...per.values()];
  const primi = (a, b) => [...tutti]
    .filter(p => p[a] > 0)
    .sort((x, y) => y[a] - x[a] || y[b] - x[b] || x.nome.localeCompare(y.nome, 'it'))
    .slice(0, 10)
    .map((p, i) => ({ ...p, posto: i + 1 }));

  return {
    fonte: 'FVPA',
    evento: { id: fase.fase, nome: fase.competizione, stato: fase.inCorso ? 'started' : 'ended' },
    chiavi: fase,
    noi: { serie: fase.competizione, girone: null, squadra: nostraSquadra(classifica) },
    classifica,
    nostri: tutti.filter(p => p.nostro).sort((a, b) => b.gol - a.gol || b.assist - a.assist),
    marcatori: primi('gol', 'assist'),
    assistman: primi('assist', 'gol'),
    voti: [],
    letto: new Date().toISOString()
  };
}

async function leggiFase(fase) {
  const [righe, gol, assist] = await Promise.all(['standings', 'scorers', 'assists']
    .map(cosa => prendi('stages/' + fase.fase + '/' + cosa + '/')));
  if (!righe.some(eNostra)) return null;
  return distillaFvpa(fase, righe, gol, assist);
}

export const leggiDaFvpa = async () => leggiFase(await trovaFase());

/* Qui la rilettura leggera e gia completa: le tre risposte insieme
   pesano cinquanta chilobyte. Si risparmia solo la ricerca della lega. */
export const ritoccaFvpa = prima => leggiFase(prima.chiavi);
