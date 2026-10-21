// T-0065 : valeur de ventilation_post_2012 dans les DPE réels selon le type de ventilation et l'année de construction.
import { readdirSync, readFileSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import enums from '@open3cl/engine/enums.js';

const par = {};
for (const dir of ['dpe_reels/xml_ademe', 'refs/open3cl-engine/test/fixtures']) {
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
    const d = xmlParser.parse(readFileSync(`${dir}/${f}`, 'utf8')).dpe;
    const g = d.logement?.caracteristique_generale;
    if (String(g?.enum_methode_application_dpe_log_id) !== '1') continue;
    const vs = d.logement.ventilation_collection?.ventilation;
    for (const v of Array.isArray(vs) ? vs : vs ? [vs] : []) {
      const de = v.donnee_entree;
      const t = enums.type_ventilation?.[de.enum_type_ventilation_id] ?? de.enum_type_ventilation_id;
      const apres = Number(g.annee_construction) >= 2013 ? '≥2013' : '<2013';
      const cle = `${de.enum_type_ventilation_id} ${t} | maison ${apres}`;
      (par[cle] ??= { n: 0, flag: {}, aux: [] }).n++;
      par[cle].flag[de.ventilation_post_2012] = (par[cle].flag[de.ventilation_post_2012] ?? 0) + 1;
    }
  }
}
for (const [k, v] of Object.entries(par).sort((a, b) => Number(a[0].split(' ')[0]) - Number(b[0].split(' ')[0]))) console.log(k.padEnd(78), String(v.n).padStart(4), JSON.stringify(v.flag));
