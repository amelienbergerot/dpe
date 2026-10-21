// T-0064 : bilan par catégorie de défi (dpe_reels/xml_ademe/A_TELECHARGER_defis.txt) sur le rapport du rejeu (variante C).
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync('scratch_debug/xml_ademe_rapport.json', 'utf8'));
const par = new Map(r.detail.C.map((it) => [it.f.replace('.xml', ''), it]));
let cat = '';
const bilan = {};
for (const l of fs.readFileSync(process.argv[2] ?? 'dpe_reels/xml_ademe/A_TELECHARGER_defis.txt', 'utf8').split('\n')) {
  if (l.startsWith('#')) { cat = l.slice(2); bilan[cat] = { n: 0, rejoue: 0, ep10: 0, une: 0, biais: [] }; continue; }
  const id = l.split('|')[0].trim();
  if (!id || !fs.existsSync(`dpe_reels/xml_ademe/${id}.xml`)) continue;
  const b = bilan[cat];
  b.n++;
  const it = par.get(id);
  if (!it) continue;
  b.rejoue++;
  const e = (it.new - it.ref) / it.ref;
  b.biais.push(e);
  if (Math.abs(e) <= 0.1) b.ep10++;
  if (Math.abs(it.newCl.charCodeAt(0) - it.refCl.charCodeAt(0)) <= 1) b.une++;
}
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
for (const [c, b] of Object.entries(bilan)) console.log(c.padEnd(40), `téléchargés ${b.n} | rejouables ${b.rejoue} | ±10 % ${b.ep10} | ±1 étiquette ${b.une} | biais médian ${b.rejoue ? (100 * med(b.biais)).toFixed(1) : '-'} %`);
