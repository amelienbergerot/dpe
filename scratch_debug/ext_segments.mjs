// T-0064 : biais et dispersion du mode simple par segment, sur l'échantillon étendu (refs/ademe_extension.jsonl + scratch_debug/ext_detail.json).
import fs from 'node:fs';
const lignes = new Map(fs.readFileSync('refs/ademe_extension.jsonl', 'utf8').trim().split('\n').map((l) => { const o = JSON.parse(l); return [o.numero_dpe, o]; }));
const { detail } = JSON.parse(fs.readFileSync('scratch_debug/ext_detail.json', 'utf8'));
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const segs = {};
for (const it of detail) {
  const l = lignes.get(it.id);
  if (!l) continue;
  const e = (it.ep - it.ref) / it.ref * 100;
  const cles = {
    periode: l.periode_construction,
    energie: l.type_energie_principale_chauffage,
    zone: l.zone_climatique,
    etiquette: it.refCl,
    surface: l.surface_habitable_logement < 80 ? '<80' : l.surface_habitable_logement < 130 ? '80-130' : '>=130',
    chauffage: String(l.type_generateur_chauffage_principal ?? '').slice(0, 40)
  };
  for (const [k, v] of Object.entries(cles)) {
    const key = `${k} = ${v}`;
    (segs[key] ??= []).push({ e, ok20: Math.abs(e) <= 20, cl: it.cl === it.refCl, une: Math.abs(it.cl.charCodeAt(0) - it.refCl.charCodeAt(0)) <= 1 });
  }
}
const rows = Object.entries(segs).filter(([, a]) => a.length >= 60).map(([k, a]) => ({ k, n: a.length, biais: med(a.map((x) => x.e)).toFixed(1), ok20: Math.round(100 * a.filter((x) => x.ok20).length / a.length), cl: Math.round(100 * a.filter((x) => x.cl).length / a.length), une: Math.round(100 * a.filter((x) => x.une).length / a.length) }));
rows.sort((a, b) => a.k.localeCompare(b.k));
for (const r of rows) console.log(r.k.padEnd(62), String(r.n).padStart(5), 'biais', r.biais.padStart(6), '%  ±20%', String(r.ok20).padStart(3), ' même ét.', String(r.cl).padStart(3), ' ±1', String(r.une).padStart(3));
