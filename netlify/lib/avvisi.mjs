/* =============================================================
   MONACI SHAOLIN — avvisare chi decide chi entra
   -------------------------------------------------------------
   Due moduli chiedono di entrare nel club, e sono due cose diverse: la
   candidatura per un provino, e la richiesta di accesso all'area
   riservata. Le persone da avvisare sono le stesse — amministratore,
   capitano e amministrazione, cioe chi poi risponde — e la notifica
   porta nello stesso posto, la Gestione.

   Due giorni di validita: non e urgente come un allenamento fra due
   ore, ma non deve nemmeno svanire perche il telefono era spento un
   pomeriggio.
   ============================================================= */

import { tuttiGliUtenti, chiave } from './comune.mjs';
import { riceveIlRiepilogo } from './convocazioni.mjs';
import { manda, pushConfigurato } from './push.mjs';

/* `tag` distingue una notifica dall'altra sullo schermo: due con lo
   stesso si sostituiscono, e chi si candida per secondo cancellerebbe
   il primo prima che qualcuno l'abbia letto. */
export async function avvisaChiGestisce({ titolo, testo, tag, origine }) {
  if (!pushConfigurato()) return 0;

  /* Niente campo `data`, e di proposito: dice al telefono che si parla
     di una giornata di allenamento, e qui non vorrebbe dire niente. */
  const carico = { titolo, testo, tag, vai: origine + '/area-riservata?tab=gestione' };

  const chi = riceveIlRiepilogo(await tuttiGliUtenti());
  const esiti = await Promise.all(chi.map(u => manda(chiave(u.email), carico, 48 * 3600)));
  return esiti.reduce((a, b) => a + b, 0);
}
