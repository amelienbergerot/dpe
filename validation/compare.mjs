// Comparaison d'un rapport de validation sur DPE réels (roundtrip.mjs --json=) à la baseline versionnée.
// Seuils de régression (variante A, l'expérience utilisateur réelle) :
export const SEUILS = {
  tolEp10: 1, // nombre de maisons de moins qu'on tolère dans « EP à ±10 % »
  tolClasse: 1, // idem pour « même classe » et « à une classe près »
  tolBiaisPts: 1.5, // aggravation tolérée de |biais médian|, en points de %
  tolMaisonPts: 10 // aggravation tolérée de |écart| d'une maison, en points de % (une amélioration n'est jamais une régression)
};

const ecart = (r) => ((r.new - r.ref) / r.ref) * 100;

/** @returns {{ ok: boolean, echecs: string[], infos: string[] }} */
export function compare(baseline, courant, seuils = SEUILS) {
  const echecs = [];
  const infos = [];
  const b = baseline.resume.A;
  const c = courant.resume.A;
  if (courant.reproductibles < baseline.reproductibles) echecs.push(`maisons reproductibles : ${courant.reproductibles} < ${baseline.reproductibles}`);
  if (c.erreurs > b.erreurs) echecs.push(`erreurs de calcul : ${c.erreurs} > ${b.erreurs}`);
  if (c.ep10 < b.ep10 - seuils.tolEp10) echecs.push(`EP à ±10 % : ${c.ep10}/${c.n} < ${b.ep10}/${b.n} (tolérance ${seuils.tolEp10})`);
  if (c.memeClasse < b.memeClasse - seuils.tolClasse) echecs.push(`même classe : ${c.memeClasse} < ${b.memeClasse} (tolérance ${seuils.tolClasse})`);
  if (c.uneClasse < b.uneClasse - seuils.tolClasse) echecs.push(`à une classe près : ${c.uneClasse} < ${b.uneClasse} (tolérance ${seuils.tolClasse})`);
  if (Math.abs(c.biaisMedianPct) - Math.abs(b.biaisMedianPct) > seuils.tolBiaisPts) echecs.push(`biais médian : ${c.biaisMedianPct} % contre ${b.biaisMedianPct} % (tolérance ${seuils.tolBiaisPts} pt)`);

  const ref = new Map(baseline.detail.A.map((r) => [r.f, r]));
  for (const r of courant.detail.A) {
    const avant = ref.get(r.f);
    if (!avant || avant.err || r.err) continue;
    const d = Math.abs(ecart(r)) - Math.abs(ecart(avant)); // > 0 : l'écart à la référence s'aggrave
    if (d > seuils.tolMaisonPts) echecs.push(`${r.f} : écart passé de ${ecart(avant).toFixed(1)} % à ${ecart(r).toFixed(1)} %`);
    else if (Math.abs(d) > 0.5) infos.push(`${r.f} : ${ecart(avant).toFixed(1)} % -> ${ecart(r).toFixed(1)} %`);
  }
  if (c.ep10 > b.ep10 || c.memeClasse > b.memeClasse) infos.push('amélioration par rapport à la baseline : pensez à la mettre à jour (npm run validate:update)');
  return { ok: echecs.length === 0, echecs, infos };
}
