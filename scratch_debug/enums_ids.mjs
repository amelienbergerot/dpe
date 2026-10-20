import enums from '@open3cl/engine/enums.js';
import { FAM, ECS_FAM } from '../src/form.mjs';
const ch = enums.type_generateur_ch, ecs = enums.type_generateur_ecs;
for (const f of FAM) {
  if (!f.ids) continue;
  const a = f.ids[0], b = f.ids.at(-1);
  console.log(`${f.k.padEnd(10)} ch ${a}-${b}: « ${String(ch[a]).slice(0, 55)} » … « ${String(ch[b]).slice(0, 45)} »` + (f.off ? ` | ECS ${a + f.off}-${b + f.off}: « ${String(ecs[a + f.off]).slice(0, 50)} » … « ${String(ecs[b + f.off]).slice(0, 40)} »` : '') + (f.ecs ? ` | ECS ${JSON.stringify(f.ecs)}` : ''));
}
for (const f of ECS_FAM) console.log(`ECS ${f.k.padEnd(8)} ids ${f.ids.join(',')} : « ${String(ecs[f.ids[0]]).slice(0, 70)} »`);
