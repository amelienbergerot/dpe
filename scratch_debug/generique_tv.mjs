// Pour les générateurs « génériques » (113-119, 142 ; ECS 78-84, 119), quelle ligne de table (tv_generateur_combustion_id) les DPE réels retiennent-ils ? (T-0062)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import tvs from '@open3cl/engine/tv.js';
const dir = 'refs/open3cl-engine/test/fixtures';
const arr = (c, k) => { const v = c?.[k]; return Array.isArray(v) ? v : v ? [v] : []; };
const GEN_CH = ['113', '114', '115', '116', '117', '118', '119', '142'], GEN_ECS = ['78', '79', '80', '81', '82', '83', '84', '119'];
const stat = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  if (String(d.logement?.caracteristique_generale?.enum_methode_application_dpe_log_id) !== '1') continue;
  const an = d.logement.caracteristique_generale.annee_construction;
  for (const ic of arr(d.logement.installation_chauffage_collection, 'installation_chauffage')) for (const g of arr(ic.generateur_chauffage_collection, 'generateur_chauffage')) {
    const de = g.donnee_entree, id = String(de.enum_type_generateur_ch_id);
    if (!GEN_CH.includes(id)) continue;
    const k = `ch ${id} -> tv ${de.tv_generateur_combustion_id ?? de.tv_rendement_generation_id ?? '—'} (saisie ${de.enum_methode_saisie_carac_sys_id})`;
    (stat[k] ??= []).push(`${f.slice(0, 8)}/${an} rg=${(g.donnee_intermediaire?.rendement_generation ?? 0).toFixed?.(2)}`);
  }
  for (const ic of arr(d.logement.installation_ecs_collection, 'installation_ecs')) for (const g of arr(ic.generateur_ecs_collection, 'generateur_ecs')) {
    const de = g.donnee_entree, id = String(de.enum_type_generateur_ecs_id);
    if (!GEN_ECS.includes(id)) continue;
    const k = `ecs ${id} -> tv ${de.tv_generateur_combustion_id ?? '—'} (saisie ${de.enum_methode_saisie_carac_sys_id})`;
    (stat[k] ??= []).push(f.slice(0, 8));
  }
}
for (const [k, v] of Object.entries(stat).sort()) console.log(k.padEnd(48), v.length, v.slice(0, 4).join(' ; '));
const rows = tvs.generateur_combustion;
const id = (n) => rows.find((r) => String(r.tv_generateur_combustion_id) === String(n));
console.log('lignes de table citées :', [...new Set(Object.keys(stat).map((k) => /tv (\d+)/.exec(k)?.[1]).filter(Boolean))].map((n) => `${n} = ${id(n)?.type_generateur} (rpn ${id(n)?.rpn})`).join(' | '));
