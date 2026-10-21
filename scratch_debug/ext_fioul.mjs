// T-0064 : le biais du fioul vient-il de l'énergie ou de l'étiquette (sélection) ? biais médian par énergie x étiquette de référence.
import fs from 'node:fs';
const lignes = new Map(fs.readFileSync('refs/ademe_extension.jsonl', 'utf8').trim().split('\n').map((l) => { const o = JSON.parse(l); return [o.numero_dpe, o]; }));
const { detail } = JSON.parse(fs.readFileSync('scratch_debug/ext_detail.json', 'utf8'));
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const g = {};
for (const it of detail) {
  const l = lignes.get(it.id);
  const en = { 'Fioul domestique': 'fioul', 'Gaz naturel': 'gaz', 'Électricité': 'élec' }[l.type_energie_principale_chauffage];
  if (!en) continue;
  (g[`${en} ${it.refCl}`] ??= []).push((it.ep - it.ref) / it.ref * 100);
}
for (const k of Object.keys(g).sort()) if (g[k].length >= 15) console.log(k.padEnd(10), String(g[k].length).padStart(4), med(g[k]).toFixed(1));
