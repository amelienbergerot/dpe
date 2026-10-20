// Aides communes aux tests d'interface (jsdom).
// L'interface publie son état d'occupation dans `<html data-occupe="0|1">` : « 1 » tant qu'un recalcul est programmé ou qu'une fourchette se calcule.
// `attendre()` attend donc que toutes les pages ouvertes soient au repos, au lieu de dormir un temps fixe (qui rend les tests lents ou instables).
// `dormir(ms)` reste disponible pour les tests qui veulent volontairement agir à un instant précis (annulation en cours de calcul).
import { JSDOM as JSDOMReel, VirtualConsole } from 'jsdom';

const pages = new Set();

/** JSDOM qui se déclare auprès de `attendre`. */
export class JSDOM extends JSDOMReel {
  constructor(...args) {
    super(...args);
    pages.add(this);
  }
}
export { VirtualConsole };

export const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

const auRepos = () => [...pages].every((p) => p.window.document.documentElement.dataset.occupe !== '1');

/**
 * Attend que toutes les pages ouvertes soient au repos. L'argument (durée en ms des anciens tests) est ignoré ;
 * échec explicite au bout de 15 s si une page ne se calme jamais.
 */
export async function attendre() {
  const debut = Date.now();
  await dormir(0); // laisse partir les minuteurs déclenchés par l'action qui précède
  for (;;) {
    if (auRepos()) {
      await dormir(5);
      if (auRepos()) return;
    }
    if (Date.now() - debut > 15000) throw new Error('L’interface ne revient pas au repos (recalcul ou fourchette bloqués ?)');
    await dormir(5);
  }
}
