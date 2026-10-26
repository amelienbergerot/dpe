// Précision du rejeu (variante C) sur une liste de DPE téléchargés (A_TELECHARGER_*.txt) et sur les maisons de même type du corpus.
//   node roundtrip.mjs dpe_reels/xml_ademe --json=rejeu.json
//   node scratch_debug/fiabilite_rejeu_liste.mjs rejeu.json dpe_reels/xml_ademe/A_TELECHARGER_maison_pierre.txt
import { readFileSync, existsSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';

const [, , rapport, liste] = process.argv;
const q = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN;
};
const rejeu = JSON.parse(readFileSync(rapport, 'utf8')).detail.C;
const parFichier = new Map(rejeu.map((r) => [r.f, r]));
const groupes = new Map();
for (const l of readFileSync(liste, 'utf8').split('\n').filter((x) => x && !x.startsWith('#'))) {
  const [id, groupe] = l.split('|').map((x) => x.trim());
  groupes.set(`${id}.xml`, groupe);
}
const dossier = 'dpe_reels/xml_ademe';
const lu = (f) => xmlParser.parse(readFileSync(`${dossier}/${f}`, 'utf8')).dpe;

const resume = (nom, a) => {
  if (!a.length) return console.log(`${nom.padEnd(58)} aucun`);
  const err = a.map((r) => (r.new - r.ref) / r.ref);
  const ordre = 'ABCDEFG';
  const dans = (t) => a.filter((r) => Math.abs(r.new - r.ref) / r.ref <= t).length;
  console.log(
    `${nom.padEnd(58)} n=${String(a.length).padStart(3)} | ±5 % ${dans(0.05)} | ±10 % ${dans(0.1)} (${Math.round((100 * dans(0.1)) / a.length)} %) | ±20 % ${dans(0.2)} | même étiquette ${a.filter((r) => r.refCl === r.newCl).length} (${Math.round((100 * a.filter((r) => r.refCl === r.newCl).length) / a.length)} %) | à une près ${a.filter((r) => Math.abs(ordre.indexOf(r.refCl) - ordre.indexOf(r.newCl)) <= 1).length} | biais médian ${Math.round(q(err, 0.5) * 100)} % | écart abs. médian ${Math.round(q(err.map(Math.abs), 0.5) * 100)} %`
  );
};

// ---- la liste téléchargée : présence, rejouables, motifs d'exclusion
const presents = [...groupes.keys()].filter((f) => existsSync(`${dossier}/${f}`));
const exclues = {};
let horsMethode = 0;
for (const f of presents) {
  const d = lu(f);
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') {
    horsMethode++;
    continue;
  }
  if (!parFichier.has(f)) for (const r of new Set(dpeToState(d).reasons)) exclues[r] = (exclues[r] || 0) + 1;
}
const rejouees = presents.filter((f) => parFichier.has(f));
console.log(`liste : ${groupes.size} numéros, ${presents.length} fichiers présents, ${rejouees.length} rejouables, ${presents.length - rejouees.length - horsMethode} exclus (hors méthode : ${horsMethode})`);
console.log('motifs d’exclusion (cumulables) :', JSON.stringify(exclues));
console.log();
resume('LISTE entière (rejouables)', rejouees.map((f) => parFichier.get(f)));
for (const g of new Set(groupes.values())) resume(`  ${g}`, rejouees.filter((f) => groupes.get(f) === g).map((f) => parFichier.get(f)));

// ---- le corpus entier, par type de maison
const carac = (f) => {
  const d = lu(f);
  const g = d.logement.caracteristique_generale;
  return { periode: String(g.enum_periode_construction_id), annee: Number(g.annee_construction), niveaux: Number(g.nombre_niveau_logement), sh: Number(g.surface_habitable_logement) };
};
const tout = rejeu.filter((r) => !r.err).map((r) => ({ ...r, ...carac(r.f) }));
const ancien = (r) => r.periode === '1' || r.annee < 1948;
console.log();
resume('CORPUS entier', tout);
resume('  avant 1948', tout.filter(ancien));
resume('  avant 1948, 2 niveaux', tout.filter((r) => ancien(r) && r.niveaux === 2));
resume('  avant 1948, 2 niveaux, 80 à 125 m²', tout.filter((r) => ancien(r) && r.niveaux === 2 && r.sh >= 80 && r.sh <= 125));
resume('  avant 1948, EP réel de 180 à 300', tout.filter((r) => ancien(r) && r.ref >= 180 && r.ref <= 300));
resume('  EP réel de 200 à 280, tous âges', tout.filter((r) => r.ref >= 200 && r.ref <= 280));
const nouveaux = new Set(rejouees);
resume('  corpus sans la liste (contrôle : doit rester proche de la baseline)', tout.filter((r) => !nouveaux.has(r.f)));
