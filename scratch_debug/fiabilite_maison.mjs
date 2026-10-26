// Fiabilité d'un DPE (sauvegarde .json de l'appli) face aux DPE de l'ADEME de même type : où il se situe parmi des maisons comparables (open data),
// et précision de l'outil sur ce type de maison (rejeu des XML ADEME, mode simple sur l'open data).
//   node scratch_debug/fiabilite_maison.mjs sauvegarde.json
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { parseState } from '../src/persist.mjs';
import { toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const S = parseState(readFileSync(process.argv[2], 'utf8'));
const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN;
};
const rang = (a, v) => Math.round((100 * a.filter((x) => x <= v).length) / a.length);
const r1 = (x) => Math.round(x * 10) / 10;

// ---- 1. la maison
const calc = (etat) => compute(toEngine(etat), { date: '2026-10-26' });
const poeleSeul = structuredClone(S);
poeleSeul.ch = [{ ...S.ch[0], surface: S.sh }];
const sh = +S.sh;
const rep = { 'saisie (poêle 50 m² + convecteurs 50 m²)': calc(S), 'poêle seul': calc(poeleSeul) };
for (const [nom, c] of Object.entries(rep)) console.log(`maison, ${nom} : EP ${c.result.energie.kwhEpM2} (${c.result.energie.classe}), GES ${c.result.climat.kgCo2M2} (${c.result.climat.classe})`);
const dep = rep['saisie (poêle 50 m² + convecteurs 50 m²)'].result.deperditions;
const maison = {
  enveloppe: dep.deperdition_enveloppe / sh,
  murs: dep.deperdition_mur / sh,
  pb: dep.deperdition_plancher_bas / sh,
  ph: dep.deperdition_plancher_haut / sh,
  baies: dep.deperdition_baie_vitree / sh,
  portes: dep.deperdition_porte / sh,
  ponts: dep.deperdition_pont_thermique / sh,
  air: dep.deperdition_renouvellement_air / sh
};
const ubat = rep['saisie (poêle 50 m² + convecteurs 50 m²)'].result.qualiteIsolation.ubat;

// ---- 2. maisons comparables de l'open data (toutes établies en 2026 : coefficient d'électricité 1,9, comme ce calcul)
const brut = readFileSync('refs/ademe_gros.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const base = brut.filter(
  (l) => l.periode_construction === 'avant 1948' && Number(l.nombre_niveau_logement) === 2 && Number(l.surface_habitable_logement) >= 80 && Number(l.surface_habitable_logement) <= 125
);
const h1 = (l) => /^H1/.test(l.zone_climatique);
const alt2 = (l) => l.classe_altitude === '400-800m';
const bois = (l) => /^Bois/i.test(l.type_energie_principale_chauffage);
const elec = (l) => /lectricit/i.test(l.type_energie_principale_chauffage);
const cohortes = {
  'A : zone H1, 400-800 m': base.filter((l) => h1(l) && alt2(l)),
  'B : A, chauffage bois': base.filter((l) => h1(l) && alt2(l) && bois(l)),
  'C : A, chauffage électrique': base.filter((l) => h1(l) && alt2(l) && elec(l)),
  'D : toutes zones et altitudes': base,
  'E : D, chauffage bois': base.filter(bois)
};
const epMaison = rep['poêle seul'].result.energie.kwhEpM2;
const epSaisie = rep['saisie (poêle 50 m² + convecteurs 50 m²)'].result.energie.kwhEpM2;
console.log(`\nmaisons comparables (avant 1948, 2 niveaux, 80 à 125 m², open data 2026) ; la maison : ${epMaison} à ${epSaisie} kWh/m²/an`);
for (const [nom, c] of Object.entries(cohortes)) {
  if (!c.length) continue;
  const ep = c.map((l) => Number(l.conso_5_usages_par_m2_ep));
  const cl = {};
  for (const l of c) cl[l.etiquette_dpe] = (cl[l.etiquette_dpe] || 0) + 1;
  console.log(
    `${nom.padEnd(34)} n=${String(c.length).padStart(4)} | EP quartiles ${q(ep, 0.1)} / ${q(ep, 0.25)} / ${q(ep, 0.5)} / ${q(ep, 0.75)} / ${q(ep, 0.9)} (10-25-50-75-90 %) | maison au rang ${rang(ep, epMaison)}-${rang(ep, epSaisie)} % | étiquettes ${Object.keys(cl).sort().map((k) => `${k}:${cl[k]}`).join(' ')}`
  );
}
const A = cohortes['A : zone H1, 400-800 m'];
console.log('\nrépartition de la cohorte A par énergie principale :');
const ener = {};
for (const l of A) (ener[l.type_energie_principale_chauffage] ??= []).push(Number(l.conso_5_usages_par_m2_ep));
for (const [e, v] of Object.entries(ener).sort((a, b) => b[1].length - a[1].length)) console.log(`  ${e.padEnd(40)} n=${String(v.length).padStart(3)} EP médian ${q(v, 0.5)}`);

console.log('\ndéperditions par m² habitable (W/K·m²) : maison | cohorte A (quartiles 25 / 50 / 75)');
const cles = [
  ['enveloppe', 'deperditions_enveloppe'],
  ['murs', 'deperditions_murs'],
  ['pb', 'deperditions_planchers_bas'],
  ['ph', 'deperditions_planchers_hauts'],
  ['baies', 'deperditions_baies_vitrees'],
  ['portes', 'deperditions_portes'],
  ['ponts', 'deperditions_ponts_thermiques'],
  ['air', 'deperditions_renouvellement_air']
];
for (const [k, champ] of cles) {
  const v = A.map((l) => Number(l[champ]) / Number(l.surface_habitable_logement)).filter(Number.isFinite);
  console.log(`  ${k.padEnd(10)} ${r1(maison[k] * 100) / 100} | ${r1(q(v, 0.25) * 100) / 100} / ${r1(q(v, 0.5) * 100) / 100} / ${r1(q(v, 0.75) * 100) / 100}   (rang ${rang(v, maison[k])} %)`);
}
const ub = A.map((l) => Number(l.ubat_w_par_m2_k)).filter(Number.isFinite);
console.log(`  Ubat       ${r1(ubat * 100) / 100} | ${q(ub, 0.25)} / ${q(ub, 0.5)} / ${q(ub, 0.75)}   (rang ${rang(ub, ubat)} %)`);
const qm = {};
for (const l of A) qm[l.qualite_isolation_murs] = (qm[l.qualite_isolation_murs] || 0) + 1;
console.log('  qualité d’isolation des murs dans la cohorte A :', JSON.stringify(qm), '(maison : U 0,33 = « bonne » : 0,3 à 0,45)');

// ---- 3. précision de l'outil sur ce type de maison
const part = (a, t) => `${a.filter((r) => Math.abs(r.new - r.ref) / r.ref <= t).length}/${a.length}`;
const resume = (nom, a) => {
  if (!a.length) return console.log(`${nom} : aucun`);
  const err = a.map((r) => (r.new - r.ref) / r.ref);
  const ordre = 'ABCDEFG';
  console.log(
    `${nom} : n=${a.length} | ±10 % ${part(a, 0.1)} | ±20 % ${part(a, 0.2)} | même étiquette ${a.filter((r) => r.refCl === r.newCl).length}/${a.length} | à une étiquette près ${a.filter((r) => Math.abs(ordre.indexOf(r.refCl) - ordre.indexOf(r.newCl)) <= 1).length}/${a.length} | biais médian ${Math.round(q(err, 0.5) * 100)} % | écart absolu médian ${Math.round(q(err.map(Math.abs), 0.5) * 100)} %`
  );
};
console.log('\nprécision du mode avancé : rejeu de vrais DPE (variante C, entrées que le formulaire peut produire)');
const detail = JSON.parse(readFileSync('validation/baseline.json', 'utf8')).detail.C.filter((r) => !r.err);
const caract = (f) => {
  const dossier = existsSync(`dpe_reels/xml_ademe/${f}`) ? 'dpe_reels/xml_ademe' : 'refs/open3cl-engine/test/fixtures';
  const d = xmlParser.parse(readFileSync(`${dossier}/${f}`, 'utf8')).dpe;
  const g = d.logement.caracteristique_generale;
  return { periode: String(g.enum_periode_construction_id), annee: Number(g.annee_construction), niveaux: Number(g.nombre_niveau_logement), sh: Number(g.surface_habitable_logement), zone: String(d.logement.meteo?.enum_zone_climatique_id) };
};
const lignes = detail.map((r) => ({ ...r, ...caract(r.f) }));
const ancien = (r) => r.periode === '1' || r.annee < 1948;
resume('  toutes les maisons rejouées', lignes);
resume('  avant 1948', lignes.filter(ancien));
resume('  avant 1948, 2 niveaux', lignes.filter((r) => ancien(r) && r.niveaux === 2));
resume('  avant 1948, 2 niveaux, 80 à 125 m²', lignes.filter((r) => ancien(r) && r.niveaux === 2 && r.sh >= 80 && r.sh <= 125));
resume('  avant 1948, EP réel entre 180 et 300 (voisinage de la maison)', lignes.filter((r) => ancien(r) && r.ref >= 180 && r.ref <= 300));
resume('  tous âges, EP réel entre 200 et 280', lignes.filter((r) => r.ref >= 200 && r.ref <= 280));

console.log('\nprécision du mode simple sur l’open data (isolation connue / inconnue), maisons comparables');
const cal = readdirSync('refs/calibrage')
  .filter((f) => /^s\d+\.jsonl$/.test(f))
  .flatMap((f) => readFileSync(`refs/calibrage/${f}`, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const cc = cal.filter((r) => r.periode === 'avant 1948' && r.niveaux === 2 && r.surface >= 80 && r.surface <= 125 && /^H1/.test(r.zone));
for (const sc of ['informe', 'aveugle']) {
  const a = cc.map((r) => ({ ref: r.ref, new: r.sc[sc].centre, refCl: r.refCl, newCl: r.sc[sc].classe }));
  resume(`  scénario ${sc} (avant 1948, 2 niveaux, 80-125 m², H1)`, a);
  const dedans = cc.filter((r) => r.ref >= r.sc[sc].min && r.ref <= r.sc[sc].max).length;
  console.log(`    EP réel dans la fourchette de l'outil : ${dedans}/${cc.length}`);
}
