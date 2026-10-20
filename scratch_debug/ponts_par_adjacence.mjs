// Les ponts thermiques sont-ils déclarés sur les murs qui donnent sur un local non chauffé (adjacence ≠ extérieur) dans les DPE réels ?
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const stat = {}; // adjacence -> { murs, avecPont }
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const env = d.logement.enveloppe;
  const murs = arr(env.mur_collection, 'mur');
  const refs = new Set(arr(env.pont_thermique_collection, 'pont_thermique').flatMap((p) => [p.donnee_entree.reference_1, p.donnee_entree.reference_2]));
  for (const m of murs) {
    const adj = String(m.donnee_entree.enum_type_adjacence_id);
    stat[adj] ??= { murs: 0, avecPont: 0 };
    stat[adj].murs++;
    if (refs.has(m.donnee_entree.reference)) stat[adj].avecPont++;
  }
}
console.log('adjacence : murs | murs cités par un pont thermique');
for (const [a, s] of Object.entries(stat).sort((x, y) => y[1].murs - x[1].murs)) console.log(String(a).padStart(3), String(s.murs).padStart(5), String(s.avecPont).padStart(5), `${Math.round((100 * s.avecPont) / s.murs)} %`);

// détail : liaisons déclarées sur les murs non extérieurs (hors 22), pourcentage de valeur appliqué
const det = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const env = d.logement.enveloppe;
  const murs = new Map(arr(env.mur_collection, 'mur').map((m) => [m.donnee_entree.reference, String(m.donnee_entree.enum_type_adjacence_id)]));
  for (const p of arr(env.pont_thermique_collection, 'pont_thermique')) {
    const adj = murs.get(p.donnee_entree.reference_1) ?? murs.get(p.donnee_entree.reference_2);
    if (!adj) continue;
    const cle = `adj ${adj === '1' ? 'extérieur' : adj} | liaison ${p.donnee_entree.enum_type_liaison_id} | % ${p.donnee_entree.pourcentage_valeur_pont_thermique ?? 1}`;
    det[cle] = (det[cle] || 0) + 1;
  }
}
console.log('\nliaisons par adjacence du mur et pourcentage de valeur :');
for (const [k, v] of Object.entries(det).filter(([k]) => !k.includes('extérieur')).sort()) console.log(k.padEnd(40), v);
console.log('extérieur :', Object.entries(det).filter(([k]) => k.includes('extérieur')).map(([k, v]) => `${k.split('|').slice(1).join('|').trim()}=${v}`).join(' ; '));
