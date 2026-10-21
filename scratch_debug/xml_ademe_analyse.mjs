// T-0064 : analyse du rejeu des 40 XML de l'observatoire ADEME (scratch_debug/xml_ademe_rapport.json) par groupe énergie.
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync('scratch_debug/xml_ademe_rapport.json', 'utf8'));
const groupes = new Map(
  fs.readFileSync('dpe_reels/xml_ademe/A_TELECHARGER.txt', 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const c = l.split('|').map((x) => x.trim()); return [c[0], c[1]]; })
);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const v of ['A', 'C']) {
  const par = {};
  console.log('variante', v);
  for (const it of r.detail[v]) {
    const id = it.f.replace('.xml', '');
    const g = (groupes.get(id) ?? '?').split(' ')[0];
    (par[g] ??= []).push((100 * (it.new - it.ref)) / it.ref);
  }
  for (const [g, a] of Object.entries(par)) console.log(' ', g.padEnd(6), String(a.length).padStart(3), 'biais médian', med(a).toFixed(1), '% ; min', Math.min(...a).toFixed(0), 'max', Math.max(...a).toFixed(0));
}
console.log(Object.keys(r.detail.A[0]));
