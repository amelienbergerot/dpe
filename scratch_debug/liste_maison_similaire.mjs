// Liste de DPE de l'ADEME à télécharger (XML) pour rejouer des maisons qui ressemblent à celle de l'utilisateur : maison ancienne en pierre, 2 niveaux, 80 à 125 m²,
// chauffage bois (poêle) en complément ou en principal d'un chauffage électrique ; groupes pour les variantes étudiées (radiateurs électriques, PAC avec poêle en appoint).
//   node scratch_debug/liste_maison_similaire.mjs [n=120] [fichier.jsonl=refs/ademe_gros.jsonl]
// Écrit dpe_reels/xml_ademe/A_TELECHARGER_maison_pierre.txt (même format que les autres listes) ; les XML sont à déposer dans le même dossier.
import fs from 'node:fs';

const n = Number(process.argv[2] ?? 120);
const fichier = process.argv[3] ?? 'refs/ademe_gros.jsonl';
const toutes = fs
  .readFileSync(fichier, 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const sh = (l) => Number(l.surface_habitable_logement);
const part = (l) => Number(l.surface_chauffee_installation_chauffage_n1) / sh(l);
const bois = (e) => /^Bois/i.test(e ?? '');
const elec = (e) => /lectricit/i.test(e ?? '');
const pac = (l) => /PAC|pompe/i.test(l.type_generateur_n1_installation_n1 ?? '');
// 2e énergie de CHAUFFAGE (type_energie_n2 peut n'être que celle de l'eau chaude)
const ch2 = (l) => Number(l.conso_chauffage_ef_energie_n2) > 0;
const murs = (l) => ['bonne', 'très bonne'].includes(l.qualite_isolation_murs);
const base = toutes
  .filter((l) => l.periode_construction === 'avant 1948' && Number(l.nombre_niveau_logement) === 2 && sh(l) >= 80 && sh(l) <= 125 && !fs.existsSync(`dpe_reels/xml_ademe/${l.numero_dpe}.xml`))
  // une seule installation de chauffage décrite (configurations que le rejeu sait reproduire) : pas de second générateur dans la même installation
  .filter((l) => !l.type_generateur_n2_installation_n1);
// proximité avec la maison : zone H1c > H1 > H2, altitude 400-800 m, surface proche de 100 m²
const proximite = (l) => (l.zone_climatique === 'H1c' ? 0 : /^H1/.test(l.zone_climatique) ? 1 : /^H2/.test(l.zone_climatique) ? 2 : 3) * 10 + (l.classe_altitude === '400-800m' ? 0 : 6) + Math.abs(sh(l) - 100) / 10;
const groupes = [
  ['poêle bois + électricité, murs isolés', 40, (l) => bois(l.type_energie_n1) && ch2(l) && elec(l.type_energie_n2) && part(l) > 0.25 && part(l) < 0.75 && murs(l)],
  ['poêle bois + électricité, murs peu isolés', 30, (l) => bois(l.type_energie_n1) && ch2(l) && elec(l.type_energie_n2) && part(l) > 0.25 && part(l) < 0.75 && !murs(l)],
  ['bois seul sur toute la maison', 20, (l) => bois(l.type_energie_n1) && !ch2(l) && part(l) >= 0.9],
  ['électricité (radiateurs) + bois, murs isolés', 20, (l) => elec(l.type_energie_n1) && ch2(l) && bois(l.type_energie_n2) && !pac(l) && murs(l)],
  ['PAC + bois', 20, (l) => pac(l) && ch2(l) && bois(l.type_energie_n2)],
  ['électricité seule, murs isolés', 20, (l) => elec(l.type_energie_n1) && !ch2(l) && !pac(l) && murs(l)]
];
const choisies = [];
const vus = new Set();
for (const [nom, max, f] of groupes) {
  const c = base.filter((l) => f(l) && !vus.has(l.numero_dpe)).sort((a, b) => proximite(a) - proximite(b));
  console.log(`${nom.padEnd(46)} ${String(c.length).padStart(4)} disponibles`);
  for (const l of c.slice(0, max)) {
    vus.add(l.numero_dpe);
    choisies.push({ nom, l });
  }
}
const retenues = choisies.slice(0, n);
const texte = [
  '# DPE à télécharger sur https://observatoire-dpe-audit.ademe.fr (recherche par numéro, bouton de téléchargement du XML).',
  '# Enregistrer chaque XML dans ce dossier, nommé <numéro>.xml. Maisons proches de celle de l’utilisateur (avant 1948, 2 niveaux, 80 à 125 m², bois et électricité).',
  '# Colonnes : numéro | groupe | zone | altitude | surface habitable | étiquette | EP (kWh/m²/an)',
  ...retenues.map(({ nom, l }) => `${l.numero_dpe} | ${nom} | ${l.zone_climatique} | ${l.classe_altitude} | ${sh(l)} m² | ${l.etiquette_dpe} | ${l.conso_5_usages_par_m2_ep}`)
].join('\n');
fs.writeFileSync('dpe_reels/xml_ademe/A_TELECHARGER_maison_pierre.txt', texte + '\n');
console.log(`${retenues.length} numéros -> dpe_reels/xml_ademe/A_TELECHARGER_maison_pierre.txt`);
