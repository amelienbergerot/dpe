// Date du jour, au format AAAA-MM-JJ, en heure LOCALE (et non UTC : le 1er janvier avant 1 h ou 2 h du matin, la date UTC serait encore celle de la veille).
// Un seul point de lecture de l'horloge : les tests et les simulations le remplacent en définissant `globalThis.__DPE_DATE__ = '2027-01-01'`
// (dans le navigateur : `window.__DPE_DATE__`). Passer une date explicite à `dateLocale(d)` formate simplement cette date.

const valide = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

export function dateLocale(maintenant) {
  if (maintenant === undefined && valide(globalThis.__DPE_DATE__)) return globalThis.__DPE_DATE__;
  const d = maintenant ?? new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
