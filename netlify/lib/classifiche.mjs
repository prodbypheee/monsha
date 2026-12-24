/* =============================================================
   MONACI SHAOLIN — le classifiche, insieme e sempre fresche
   -------------------------------------------------------------
   Due fonti, eLudo e FVPA, che non si conoscono e non si aspettano: se
   una e giu l'altra si vede lo stesso.

   DUE VELOCITA. La pagina, finche e aperta, si rilegge da sola ogni
   mezzo minuto. Se ogni volta si tornasse alla fonte, venti telefoni
   aperti la sera della partita vorrebbero dire quaranta scaricamenti al
   minuto da due megabyte l'uno. Quindi:

     la classifica    al massimo una volta al minuto, per tutti insieme:
                      pochi chilobyte
     tutto il resto   quando la classifica si e mossa — cioe quando e
                      finita una partita — e comunque ogni quarto d'ora

   Un risultato registrato alla fonte si vede entro un minuto e mezzo,
   senza toccare niente.

   Se la fonte non risponde si servono gli ultimi dati buoni con la data
   in cui sono stati letti: una classifica di ieri e utile, una pagina
   di errore no.
   ============================================================= */

import { getStore } from '@netlify/blobs';
import { leggiDaEludo, ritoccaEludo } from './campionato.mjs';
import { leggiDaFvpa, ritoccaFvpa } from './fvpa.mjs';

export const RITOCCO_MS = 60 * 1000;
export const INTERO_MS  = 15 * 60 * 1000;

const store = () => getStore({ name: 'area-campionato', consistency: 'strong' });

const FONTI = [
  { id: 'eludo', nome: 'eLudo',
    intero: prima => leggiDaEludo(prima && prima.evento.id), ritocca: ritoccaEludo },
  { id: 'fvpa', nome: 'FVPA', intero: leggiDaFvpa, ritocca: ritoccaFvpa }
];

/* Che cosa fare con una copia di questa eta. E una regola, e sta fuori
   dal resto per poterla provare. */
export function cheFare(salvato, adesso = Date.now()) {
  if (!salvato) return 'intero';
  if (!(adesso - Date.parse(salvato.lettoIntero) < INTERO_MS)) return 'intero';
  if (!(adesso - Date.parse(salvato.letto) < RITOCCO_MS)) return 'ritocco';
  return 'niente';
}

/* Quando una fonte non risponde non la si richiama a ogni passaggio:
   ogni tentativo costa a chi aspetta fino a nove secondi. */
const inciampi = {};

async function leggiFonte(f, forza) {
  const chiave = 'fonte/' + f.id;
  const salvato = await store().get(chiave, { type: 'json' }).catch(() => null);
  const daFare = forza ? 'intero' : cheFare(salvato);

  if (daFare === 'niente') return { ...salvato, id: f.id, fresco: true };
  if (salvato && !forza && Date.now() - (inciampi[f.id] || 0) < RITOCCO_MS)
    return { ...salvato, id: f.id, fresco: false };

  try {
    let nuovo = daFare === 'ritocco' ? await f.ritocca(salvato) : null;
    if (nuovo) nuovo.lettoIntero = salvato.lettoIntero;
    else {
      nuovo = await f.intero(salvato);
      if (!nuovo) throw new Error('nessun dato');
      nuovo.lettoIntero = nuovo.letto;
    }
    await store().setJSON(chiave, nuovo);
    delete inciampi[f.id];
    return { ...nuovo, id: f.id, fresco: true };
  } catch (e) {
    inciampi[f.id] = Date.now();
    console.error('classifiche: ' + f.nome + ' non risponde —', e && e.message);
    return salvato ? { ...salvato, id: f.id, fresco: false } : null;
  }
}

export async function leggiClassifiche({ forza = false } = {}) {
  const lette = await Promise.all(FONTI.map(f => leggiFonte(f, forza)));
  const campionati = lette.filter(Boolean)
    // Roba di servizio: alla pagina non serve.
    .map(({ chiavi, lettoIntero, ...resto }) => resto);

  if (!campionati.length)
    return { errore: 'Né eLudo né FVPA rispondono. Riprova fra qualche minuto.' };

  return { campionati, mancano: FONTI.filter((f, i) => !lette[i]).map(f => f.nome) };
}
