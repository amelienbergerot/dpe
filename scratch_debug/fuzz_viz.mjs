import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState, resoudreEnduit } from '../roundtrip_lib.mjs';
import { compute } from '../src/compute.mjs';
import { deperditionsParElement } from '../src/deperditions.mjs';
import { construireMaison, aretesPont } from '../src/maison3d.mjs';
const dir = 'refs/open3cl-engine/test/fixtures';
let ok = 0, ko = {}, ex = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const { st, reasons } = dpeToState(d); if (reasons.length) continue; resoudreEnduit(st, d.logement.sortie);
  try {
    const c = compute(st); const dep = deperditionsParElement(c.dpe); const m = construireMaison(st, dep);
    for (const p of dep.elements.find((e) => e.id === 'ponts').detail) aretesPont(m, p.ref1, p.ref2);
    for (const fc of m.faces) if (!fc.pts.every((p) => p.every(Number.isFinite)) || !fc.dir.every(Number.isFinite)) throw new Error('coordonnée non finie ' + fc.id);
    ok++;
  } catch (e) { const k = e.message.slice(0, 80); ko[k] = (ko[k] || 0) + 1; if (ex.length < 3) ex.push(f + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
}
console.log({ ok, ko }); console.log(ex.join('\n'));
