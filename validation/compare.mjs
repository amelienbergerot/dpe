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
  if (Math.abs(c.biaisMedianPct) - Math.abs(b.biaisMedianPct) > seuils.tolBiaisPts)
    echecs.push(`biais médian : ${c.biaisMedianPct} % contre ${b.biaisMedianPct} % (tolérance ${seuils.tolBiaisPts} pt)`);

  // variante C : entrées limitées à ce que le formulaire peut produire (précision réellement atteignable par l'interface)
  if (baseline.resume.C && courant.resume.C) {
    const bc = baseline.resume.C,
      cc = courant.resume.C;
    if (cc.erreurs > bc.erreurs) echecs.push(`variante C, erreurs de calcul : ${cc.erreurs} > ${bc.erreurs}`);
    if (cc.ep10 < bc.ep10 - seuils.tolEp10) echecs.push(`variante C, EP à ±10 % : ${cc.ep10}/${cc.n} < ${bc.ep10}/${bc.n} (tolérance ${seuils.tolEp10})`);
    if (cc.memeClasse < bc.memeClasse - seuils.tolClasse) echecs.push(`variante C, même classe : ${cc.memeClasse} < ${bc.memeClasse}`);
    if (cc.uneClasse < bc.uneClasse - seuils.tolClasse) echecs.push(`variante C, à une classe près : ${cc.uneClasse} < ${bc.uneClasse}`);
    if (Math.abs(cc.biaisMedianPct) - Math.abs(bc.biaisMedianPct) > seuils.tolBiaisPts)
      echecs.push(`variante C, biais médian : ${cc.biaisMedianPct} % contre ${bc.biaisMedianPct} %`);
    if (cc.ep10 > bc.ep10 || cc.memeClasse > bc.memeClasse)
      infos.push('amélioration de la variante C : pensez à mettre à jour la baseline (npm run validate:update)');
  }

  // variante D : variante C avec la liste exacte des ponts thermiques du DPE saisie dans le formulaire
  if (baseline.resume.D && courant.resume.D) {
    const bd = baseline.resume.D,
      cd = courant.resume.D;
    if (cd.erreurs > bd.erreurs) echecs.push(`variante D, erreurs de calcul : ${cd.erreurs} > ${bd.erreurs}`);
    if (cd.ep10 < bd.ep10 - seuils.tolEp10) echecs.push(`variante D, EP à ±10 % : ${cd.ep10}/${cd.n} < ${bd.ep10}/${bd.n} (tolérance ${seuils.tolEp10})`);
    if (cd.ep5 < bd.ep5 - 2 * seuils.tolEp10) echecs.push(`variante D, EP à ±5 % : ${cd.ep5}/${cd.n} < ${bd.ep5}/${bd.n}`);
    if (cd.memeClasse < bd.memeClasse - seuils.tolClasse) echecs.push(`variante D, même classe : ${cd.memeClasse} < ${bd.memeClasse}`);
    if (Math.abs(cd.biaisMedianPct) - Math.abs(bd.biaisMedianPct) > seuils.tolBiaisPts)
      echecs.push(`variante D, biais médian : ${cd.biaisMedianPct} % contre ${bd.biaisMedianPct} %`);
  }

  const ref = new Map(baseline.detail.A.map((r) => [r.f, r]));
  for (const r of courant.detail.A) {
    const avant = ref.get(r.f);
    if (!avant || avant.err || r.err) continue;
    const d = Math.abs(ecart(r)) - Math.abs(ecart(avant)); // > 0 : l'écart à la référence s'aggrave
    if (d > seuils.tolMaisonPts) echecs.push(`${r.f} : écart passé de ${ecart(avant).toFixed(1)} % à ${ecart(r).toFixed(1)} %`);
    else if (Math.abs(d) > 0.5) infos.push(`${r.f} : ${ecart(avant).toFixed(1)} % -> ${ecart(r).toFixed(1)} %`);
  }
  if (c.ep10 > b.ep10 || c.memeClasse > b.memeClasse)
    infos.push('amélioration par rapport à la baseline : pensez à la mettre à jour (npm run validate:update)');
  return { ok: echecs.length === 0, echecs, infos };
}

// Seuils de régression pour la validation du mode simple sur l'open data ADEME (échantillon versionné de 200 maisons).
export const SEUILS_ADEME = {
  tolConvertibles: 2, // maisons convertibles de moins
  tolEp20: 3, // maisons de moins dans « EP à ±20 % »
  tolClasse: 3, // idem pour « à une étiquette près »
  tolBiaisPts: 3, // aggravation tolérée de |biais médian|, en points de %
  tolCouverture: 4 // maisons de moins dans la fourchette élargie de ±20 %
};

/** Compare un résumé `resumer()` du mode simple à la baseline ADEME. @returns {{ ok: boolean, echecs: string[], infos: string[] }} */
export function compareAdeme(baseline, courant, seuils = SEUILS_ADEME) {
  const echecs = [];
  const infos = [];
  if (courant.convertibles < baseline.convertibles - seuils.tolConvertibles)
    echecs.push(`maisons convertibles : ${courant.convertibles} < ${baseline.convertibles}`);
  if (courant.ep20 < baseline.ep20 - seuils.tolEp20) echecs.push(`EP à ±20 % : ${courant.ep20} < ${baseline.ep20} (tolérance ${seuils.tolEp20})`);
  if (courant.uneClasse < baseline.uneClasse - seuils.tolClasse)
    echecs.push(`à une étiquette près : ${courant.uneClasse} < ${baseline.uneClasse} (tolérance ${seuils.tolClasse})`);
  if (Math.abs(courant.biaisMedianPct) - Math.abs(baseline.biaisMedianPct) > seuils.tolBiaisPts)
    echecs.push(`biais médian : ${courant.biaisMedianPct} % contre ${baseline.biaisMedianPct} %`);
  const cb = baseline.couverture.at(-1);
  const cc = courant.couverture.at(-1);
  if (cc < cb - seuils.tolCouverture) echecs.push(`fourchette élargie de ±20 % : ${cc} < ${cb} (tolérance ${seuils.tolCouverture})`);
  if (courant.ep20 > baseline.ep20 || courant.uneClasse > baseline.uneClasse)
    infos.push('amélioration du mode simple : pensez à mettre à jour la baseline ADEME (npm run validate:update)');
  return { ok: echecs.length === 0, echecs, infos };
}
