// T-0071 : tables de valeurs du moteur Open3CL 1.9.0 (tv.js) contre les tables officielles du dépôt observatoire-dpe (DPE 2.7).
//   python tools/exporter_valeur_tables.py && node scratch_debug/diff_tables_moteur.mjs
import { readFileSync } from 'node:fs';
import tv from '@open3cl/engine/tv.js';

const off = JSON.parse(readFileSync('refs/valeur_tables_officielles.json', 'utf8'));
const norm = (v) => (v === null || v === undefined || v === '' ? '' : String(v).trim().replace(/\s+/g, ' ').replace(',', '.'));
const num = (v) => {
  const n = Number(norm(v));
  return Number.isFinite(n) && norm(v) !== '' ? n : null;
};
const egal = (a, b) => {
  const x = num(a),
    y = num(b);
  if (x !== null && y !== null) return Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x));
  return norm(a).toLowerCase().replace(/[\s*]/g, '') === norm(b).toLowerCase().replace(/[\s*]/g, '');
};
const resume = [];
for (const [feuille, lignesOff] of Object.entries(off)) {
  const moteur = tv[feuille];
  if (!Array.isArray(moteur)) {
    resume.push({ feuille, statut: 'absente du moteur', off: lignesOff.length });
    continue;
  }
  // clé = première colonne de la table officielle si elle ressemble à un identifiant
  const cle = Object.keys(lignesOff[0]).find((k) => /^tv_.*_id$/.test(k)) ?? Object.keys(lignesOff[0])[0];
  const parCle = new Map();
  for (const l of moteur) {
    const k = l[cle];
    if (k !== undefined) (parCle.get(String(k)) ?? parCle.set(String(k), []).get(String(k))).push(l);
  }
  let ajoutees = 0,
    manquantes = 0,
    differentes = 0;
  const exemples = [];
  const vues = new Set();
  lignesOff.forEach((lo, i) => {
    const k = String(lo[cle]);
    const candidats = parCle.get(k);
    if (!candidats) {
      ajoutees++;
      if (exemples.length < 3) exemples.push(`+ ${cle}=${k}`);
      return;
    }
    // plusieurs lignes même clé (tranches de puissance) : on retient celle qui coïncide le mieux
    const diffs = candidats.map((lm) => Object.keys(lo).filter((c) => c in lm && !egal(lo[c], lm[c])));
    const meilleur = diffs.reduce((a, b) => (b.length < a.length ? b : a), diffs[0]);
    vues.add(`${k}`);
    if (meilleur.length) {
      differentes++;
      if (exemples.length < 3) exemples.push(`~ ${cle}=${k} : ${meilleur.slice(0, 4).map((c) => `${c} « ${norm(lo[c]).slice(0, 40)} » / moteur « ${norm(candidats[0][c]).slice(0, 40)} »`).join(' ; ')}`);
    }
    void i;
  });
  for (const k of parCle.keys()) if (!lignesOff.some((lo) => String(lo[cle]) === k)) manquantes++;
  resume.push({ feuille, statut: ajoutees || manquantes || differentes ? 'écarts' : 'identique', cle, off: lignesOff.length, moteur: moteur.length, ajoutees, manquantes, differentes, exemples });
}
for (const r of resume) {
  if (r.statut === 'identique') console.log(`= ${r.feuille} (${r.off} lignes)`);
  else if (r.statut === 'écarts') {
    console.log(`≠ ${r.feuille} : officiel ${r.off} lignes, moteur ${r.moteur} ; ajoutées ${r.ajoutees}, absentes de l’officiel ${r.manquantes}, valeurs différentes ${r.differentes}`);
    for (const e of r.exemples) console.log('     ' + e);
  } else console.log(`? ${r.feuille} : ${r.statut}`);
}
