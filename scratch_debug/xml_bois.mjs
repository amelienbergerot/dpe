import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { arr, dpeToState } from '../roundtrip_lib.mjs';
import enums from '@open3cl/engine/enums.js';
const dir = 'refs/open3cl-engine/test/fixtures';
let n = 0, nb = 0, parType = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  if (dpeToState(d).reasons.length) continue;
  n++;
  const ids = arr(d.logement.installation_chauffage_collection, 'installation_chauffage').flatMap((ic) => arr(ic.generateur_chauffage_collection, 'generateur_chauffage').map((g) => Number(g.donnee_entree.enum_type_generateur_ch_id)));
  const bois = ids.filter((i) => (i >= 20 && i <= 46) || (i >= 55 && i <= 74) || [47, 48, 49, 140, 141].includes(i));
  if (bois.length) { nb++; for (const i of bois) { const t = i <= 43 ? 'foyer/poêle/insert/cuisinière' : i <= 46 ? 'poêle granulés' : i >= 55 ? 'chaudière bois' : 'bouilleur / fioul-gpl-charbon'; parType[t] = (parType[t] || 0) + 1; } }
}
console.log(n, 'maisons reproduites dont', nb, 'avec un générateur bois', parType);
// écart des maisons au bois vs autres (variante A de la baseline)
import { readFileSync as rf } from 'node:fs';
const base = JSON.parse(rf('validation/baseline.json', 'utf8')).detail.A.filter((x) => !x.err);
const boisSet = new Set();
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const ids = arr(d.logement.installation_chauffage_collection, 'installation_chauffage').flatMap((ic) => arr(ic.generateur_chauffage_collection, 'generateur_chauffage').map((g) => Number(g.donnee_entree.enum_type_generateur_ch_id)));
  if (ids.some((i) => (i >= 20 && i <= 46) || (i >= 55 && i <= 74) || [47, 48, 49, 140, 141].includes(i))) boisSet.add(f);
}
const stats = (xs) => { const e = xs.map((x) => (x.new - x.ref) / x.ref).sort((a, b) => a - b); return `${xs.length} maisons, ±10 % : ${xs.filter((x) => Math.abs((x.new - x.ref) / x.ref) <= 0.1).length}, biais médian ${(e[Math.floor(e.length / 2)] * 100).toFixed(1)} %, même classe ${xs.filter((x) => x.refCl === x.newCl).length}`; };
console.log('bois  :', stats(base.filter((x) => boisSet.has(x.f))));
console.log('autres:', stats(base.filter((x) => !boisSet.has(x.f))));
