// T-0064 : DPE « à challenger » = cas difficiles pour l'outil, hors XML déjà téléchargés.
//   node scratch_debug/liste_defis.mjs [par_categorie=12]
import fs from 'node:fs';

const par = Number(process.argv[2] ?? 12);
const lignes = fs.readFileSync('refs/ademe_extension.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => !fs.existsSync(`dpe_reels/xml_ademe/${l.numero_dpe}.xml`));
const cats = {
  'deuxième installation de chauffage': (l) => l.type_generateur_n1_installation_n2 && !l.type_generateur_n2_installation_n2,
  'deux générateurs dans une installation': (l) => l.type_generateur_n2_installation_n1,
  'photovoltaïque': (l) => Number(l.production_electricite_pv_kwhep_par_an) > 0,
  'solaire thermique': (l) => l.type_installation_solaire_n1,
  'climatisation / refroidissement': (l) => Number(l.conso_refroidissement_ep) > 0,
  'deux eaux chaudes': (l) => l.type_generateur_n2_ecs_n1,
  'étiquette G': (l) => l.etiquette_dpe === 'G',
  'étiquette A': (l) => l.etiquette_dpe === 'A',
  'grande maison (≥ 200 m²)': (l) => Number(l.surface_habitable_logement) >= 200,
  'petite maison (< 40 m²)': (l) => Number(l.surface_habitable_logement) < 40,
  'trois niveaux ou plus': (l) => Number(l.nombre_niveau_logement) >= 3,
  'altitude / zone H3 ancienne': (l) => l.zone_climatique === 'H3' && /avant 1948|1948-1974/.test(l.periode_construction)
};
const pris = new Set();
const sortie = [];
for (const [nom, test] of Object.entries(cats)) {
  const c = lignes.filter((l) => test(l) && !pris.has(l.numero_dpe)).slice(0, par);
  c.forEach((l) => pris.add(l.numero_dpe));
  sortie.push({ nom, ids: c.map((l) => l.numero_dpe) });
}
for (const s of sortie) console.log(`// ${s.nom} (${s.ids.length})`);
const ids = sortie.flatMap((s) => s.ids);
console.log(`\nconst ids = ${JSON.stringify(ids)};`);
fs.writeFileSync('dpe_reels/xml_ademe/A_TELECHARGER_defis.txt', sortie.map((s) => `# ${s.nom}\n${s.ids.map((i) => i + ' | défi').join('\n')}`).join('\n') + '\n');
