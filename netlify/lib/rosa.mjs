/* =============================================================
   MONACI SHAOLIN — chi della rosa si convoca
   -------------------------------------------------------------
   La rosa sta in monsha/rosa.json, lo stesso file che disegna le
   schede sul sito. Chi li dentro e nel reparto "icons" e una leggenda
   del club: ha la sua scheda e tiene il suo account, ma non si allena
   piu, e fra le convocazioni sarebbe un "non ha risposto" per sempre.

   Una fonte sola, e non un secondo elenco qui: il giorno che uno
   passa fra le leggende si sposta la sua scheda, e con quella smette
   di essere convocato.

   Il file si IMPORTA invece di scaricarlo dal sito come fa la mail:
   finisce dentro la funzione al momento della pubblicazione, e non
   esiste il caso in cui la rete non risponde e la squadra intera — o
   nessuno — risulta da convocare.
   ============================================================= */

import dati from '../../monsha/rosa.json' with { type: 'json' };
import { normId } from './comune.mjs';

/* Gli ID, normalizzati, di chi non si convoca. Nomi vecchi compresi:
   uno puo essersi registrato con l'ID che aveva allora. */
export function idNonConvocati(rosa) {
  const fuori = new Set((rosa.fuori_rosa || []).map(normId));
  (rosa.giocatori || [])
    .filter(g => g.reparto === 'icons')
    .forEach(g => [g.nick, ...(g.altriId || [])].forEach(id => fuori.add(normId(id))));
  fuori.delete('');
  return fuori;
}

const NON_CONVOCATI = idNonConvocati(dati);

/* Chi nella rosa non compare affatto si convoca: un membro appena
   approvato, senza ancora la scheda, deve poter rispondere. */
export const siConvoca = utente => !NON_CONVOCATI.has(normId(utente.idGioco));
