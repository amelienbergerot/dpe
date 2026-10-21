// T-0064 : DPE ciblés sur les points faibles mesurés (H3 ancienne, grandes maisons, solaire thermique), hors XML déjà téléchargés.
import fs from 'node:fs';
const lignes = fs.readFileSync('refs/ademe_extension.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => !fs.existsSync(`dpe_reels/xml_ademe/${l.numero_dpe}.xml`));
const cats = {
  'zone H3, avant 1975': [30, (l) => l.zone_climatique === 'H3' && /avant 1948|1948-1974/.test(l.periode_construction)],
  'maison de 200 m² ou plus': [30, (l) => Number(l.surface_habitable_logement) >= 200],
  'solaire thermique': [20, (l) => l.type_installation_solaire_n1]
};
const pris = new Set();
const out = [];
for (const [nom, [n, test]] of Object.entries(cats)) {
  const c = lignes.filter((l) => test(l) && !pris.has(l.numero_dpe)).slice(0, n);
  c.forEach((l) => pris.add(l.numero_dpe));
  out.push(`# ${nom}\n${c.map((l) => `${l.numero_dpe} | ciblé`).join('\n')}`);
  console.log(`// ${nom} : ${c.length}`);
}
fs.writeFileSync('dpe_reels/xml_ademe/A_TELECHARGER_cibles.txt', out.join('\n') + '\n');
console.log(`const ids = ${JSON.stringify([...pris])};`);
