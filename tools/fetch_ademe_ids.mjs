// Récupère dans l'open data ADEME les DPE désignés par une liste de numéros (échantillon hors calibration reproductible, T-0048).
//   node tools/fetch_ademe_ids.mjs [validation/ademe_hors_echantillon_ids.json] [refs/ademe_hors_echantillon.jsonl]
// Sortie : un JSONL minimisé (voir tools/minimiser_ademe.mjs), dans l'ordre de la liste ; les numéros introuvables (DPE remplacé ou retiré) sont comptés.
import fs from 'node:fs';
import path from 'node:path';
import { minimiser } from './minimiser_ademe.mjs';

const BASE = 'https://data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines';
const LOT = 40;

export async function recupererParIdentifiants(ids, { fetchImpl = fetch } = {}) {
  const trouves = new Map();
  for (let i = 0; i < ids.length; i += LOT) {
    const lot = ids.slice(i, i + LOT);
    const qs = `numero_dpe:(${lot.map((x) => `"${x}"`).join(' OR ')})`;
    const res = await fetchImpl(`${BASE}?size=${LOT}&qs=${encodeURIComponent(qs)}&select=*`);
    if (!res.ok) throw new Error(`HTTP ${res.status} (lot ${i / LOT + 1})`);
    for (const r of (await res.json()).results) trouves.set(r.numero_dpe, minimiser(r));
  }
  const lignes = ids.filter((id) => trouves.has(id)).map((id) => trouves.get(id));
  return { lignes, manquants: ids.length - lignes.length };
}

if (import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, '/')}`).href) {
  const [entree = 'validation/ademe_hors_echantillon_ids.json', sortie = 'refs/ademe_hors_echantillon.jsonl'] = process.argv.slice(2);
  const { ids } = JSON.parse(fs.readFileSync(entree, 'utf8'));
  const { lignes, manquants } = await recupererParIdentifiants(ids);
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, lignes.map((l) => JSON.stringify(l)).join('\n') + '\n');
  console.log(`${lignes.length} DPE récupérés sur ${ids.length} (${manquants} introuvables) -> ${sortie}`);
}
