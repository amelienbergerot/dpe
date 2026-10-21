// Calibrage de la fourchette du mode simple (T-0067) : ajuste sur une moitié de l'échantillon ADEME, contrôle sur l'autre.
//   node validation/calibrage_analyse.mjs [dossier=refs/calibrage] [--cible=0.8] [--ecrire=src/calibrage_table.json]
// Entrée : enregistrements de `calibrage_collecte.mjs`. Méthodes comparées, pour chaque scénario de « je ne sais pas » :
//   structurelle : fourchette actuelle [min, max] (src/hypotheses.mjs) ;
//   quantiles    : centre x [q_bas, q_haut] des rapports EP ADEME / centre, par scénario ;
//   tranches     : idem par tranche de centre (le biais dépend du niveau de consommation : régression vers la moyenne) ;
//   etalee       : fourchette structurelle élargie ou resserrée par scénario et tranche de centre (min x a, max x b).
import fs from 'node:fs';

const dossier = process.argv.find((a, i) => i > 1 && !a.startsWith('--')) ?? 'refs/calibrage';
const cible = Number(process.argv.find((a) => a.startsWith('--cible='))?.slice(8) ?? 0.8);
const ecrire = process.argv.find((a) => a.startsWith('--ecrire='))?.slice(9);
const recs = fs
  .readdirSync(dossier)
  .filter((f) => /^s\d+\.jsonl$/.test(f))
  .flatMap((f) =>
    fs
      .readFileSync(`${dossier}/${f}`, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l))
  );
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const train = recs.filter((r) => hash(r.id) % 2 === 0);
const test = recs.filter((r) => hash(r.id) % 2 === 1);
console.log(`${recs.length} maisons : ajustement ${train.length}, contrôle ${test.length} ; couverture visée ${Math.round(cible * 100)} %`);

const quantile = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * s.length)))];
};
const q = (1 - cible) / 2;
// tranches de centre (kWh ep/m²/an) : bornes par scénario = quantiles de l'ensemble d'ajustement
const tranchesDe = (rs, sc, n) => {
  const c = rs.map((r) => r.sc[sc].centre);
  return Array.from({ length: n - 1 }, (_, i) => quantile(c, (i + 1) / n));
};
const tranche = (bornes, c) => (bornes.findIndex((b) => c < b) === -1 ? bornes.length : bornes.findIndex((b) => c < b));

const resultats = {};
for (const sc of ['informe', 'murs', 'toiture', 'murs_toiture', 'aveugle']) {
  const bornes = tranchesDe(train, sc, 6);
  const T = (rs) => rs.map((r) => ({ ...r.sc[sc], ref: r.ref, tr: tranche(bornes, r.sc[sc].centre), r }));
  const a = T(train),
    b = T(test);
  const par = (xs) => {
    const m = new Map();
    for (const x of xs) (m.get(x.tr) ?? m.set(x.tr, []).get(x.tr)).push(x);
    return m;
  };
  const glob = {
    bas: quantile(
      a.map((x) => x.ref / x.centre),
      q
    ),
    haut: quantile(
      a.map((x) => x.ref / x.centre),
      1 - q
    ),
    aBas: quantile(
      a.map((x) => x.ref / x.min),
      q
    ),
    bHaut: quantile(
      a.map((x) => x.ref / x.max),
      1 - q
    )
  };
  const tr = {};
  for (const [k, xs] of par(a)) {
    tr[k] = {
      bas: quantile(
        xs.map((x) => x.ref / x.centre),
        q
      ),
      haut: quantile(
        xs.map((x) => x.ref / x.centre),
        1 - q
      ),
      aBas: quantile(
        xs.map((x) => x.ref / x.min),
        q
      ),
      bHaut: quantile(
        xs.map((x) => x.ref / x.max),
        1 - q
      )
    };
  }
  const methodes = {
    structurelle: (x) => [x.min, x.max],
    quantiles: (x) => [x.centre * glob.bas, x.centre * glob.haut],
    tranches: (x) => [x.centre * tr[x.tr].bas, x.centre * tr[x.tr].haut],
    etalee: (x) => [x.min * tr[x.tr].aBas, x.max * tr[x.tr].bHaut]
  };
  console.log(`\n== scénario ${sc} (contrôle : ${b.length} maisons)`);
  resultats[sc] = { bornes, glob, tr };
  for (const [nom, f] of Object.entries(methodes)) {
    let ok = 0;
    const larg = [];
    for (const x of b) {
      const [lo, hi] = f(x);
      if (x.ref >= lo && x.ref <= hi) ok++;
      larg.push((hi - lo) / x.centre);
    }
    const bas = b.filter((x) => x.ref < f(x)[0]).length / b.length;
    const haut = b.filter((x) => x.ref > f(x)[1]).length / b.length;
    console.log(
      `  ${nom.padEnd(13)} couverture ${((100 * ok) / b.length).toFixed(1).padStart(5)} % (sous ${(100 * bas).toFixed(1)} %, au-dessus ${(100 * haut).toFixed(1)} %) | largeur médiane ${(100 * quantile(larg, 0.5)).toFixed(0)} % du centre`
    );
  }
}
// couverture conditionnelle de la méthode « etalee » dans le scénario aveugle, par segment (contrôle)
console.log('\n== couverture par segment (scénario aveugle, méthode etalee, contrôle)');
{
  const sc = 'aveugle';
  const r = resultats[sc];
  const seg = {};
  for (const x of test) {
    const s = x.sc[sc];
    const t = tranche(r.bornes, s.centre);
    const lo = s.min * r.tr[t].aBas,
      hi = s.max * r.tr[t].bHaut;
    for (const [k, v] of Object.entries({
      periode: x.periode,
      energie: x.energie,
      zone: x.zone,
      etiquette: x.refCl,
      surface: x.surface < 80 ? '<80' : x.surface < 130 ? '80-130' : '>=130'
    })) {
      const e = (seg[`${k} = ${v}`] ??= { n: 0, ok: 0 });
      e.n++;
      if (x.ref >= lo && x.ref <= hi) e.ok++;
    }
  }
  for (const [k, e] of Object.entries(seg)
    .filter(([, e]) => e.n >= 300)
    .sort())
    console.log(`  ${k.padEnd(40)} ${String(e.n).padStart(5)} maisons : ${((100 * e.ok) / e.n).toFixed(0)} %`);
}
// Table finale pour l'application (src/calibrage.mjs) : quantiles de EP ADEME / centre selon le nombre de réponses « je ne sais pas » (1, 2 ou 3),
// ajustés sur TOUT l'échantillon ; la couverture annoncée est celle mesurée ci-dessus sur la moitié de contrôle.
const module = process.argv.find((a) => a.startsWith('--module='))?.slice(9);
if (module) {
  const groupe = { 1: ['murs', 'toiture'], 2: ['murs_toiture'], 3: ['aveugle'] };
  const table = {};
  for (const [nb, scs] of Object.entries(groupe)) {
    const rapports = recs.flatMap((r) => scs.map((sc) => r.ref / r.sc[sc].centre));
    const sorted = [...rapports].sort((x, y) => x - y);
    const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
    table[nb] = { bas: Number(at(q).toFixed(3)), haut: Number(at(1 - q).toFixed(3)), n: rapports.length };
  }
  const ctrl = {};
  for (const [nb, scs] of Object.entries(groupe)) {
    const rs = scs.flatMap((sc) => test.map((r) => r.ref / r.sc[sc].centre));
    const dans = rs.filter((x) => x >= table[nb].bas && x <= table[nb].haut).length;
    ctrl[nb] = Number((dans / rs.length).toFixed(3));
  }
  fs.writeFileSync(
    module,
    `// Fourchette calibrée du mode simple (T-0067) : fichier GÉNÉRÉ par \`node validation/calibrage_analyse.mjs --module=src/calibrage.mjs\`, ne pas modifier à la main.\n` +
      `// Facteurs bas / haut appliqués au résultat central : quantiles ${Math.round(q * 100)} % et ${Math.round((1 - q) * 100)} % du rapport (EP de l'ADEME / résultat de l'outil)\n` +
      `// sur ${recs.length} maisons de l'open data ADEME (DPE 3CL 2021 de 2026), selon le nombre de réponses d'isolation « je ne sais pas » (1, 2 ou 3).\n` +
      `export const COUVERTURE_VISEE = ${cible};\nexport const MAISONS_CALIBRAGE = ${recs.length};\nexport const COUVERTURE_CONTROLE = ${JSON.stringify(ctrl)}; // mesurée sur la moitié des maisons non utilisée pour ajuster\n` +
      `export const FACTEURS = ${JSON.stringify(table, null, 2)};\n`
  );
  console.log(`\nmodule -> ${module}`, JSON.stringify(table), 'contrôle', JSON.stringify(ctrl));
}
if (ecrire) {
  fs.writeFileSync(ecrire, JSON.stringify({ cible, maisons: recs.length, scenarios: resultats }, null, 1));
  console.log(`\ntable -> ${ecrire}`);
}
