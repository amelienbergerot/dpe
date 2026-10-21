// T-0071 : nouvelle liste de DPE à télécharger pour consolider l'outil (hors XML déjà présents).
//   A. contrôle aléatoire : tirage au sort dans l'échantillon étendu (lignes 2000-6999 de l'ordre ADEME), jamais utilisé pour ajuster l'outil ;
//   B. générateurs de chauffage rares (peu ou pas de cas dans le corpus) ;
//   C. configurations que le rejeu exclut aujourd'hui (deuxième générateur, deuxième eau chaude, trois installations, climatisation).
import fs from 'node:fs';

const lire = (f) => fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const present = (l) => fs.existsSync(`dpe_reels/xml_ademe/${l.numero_dpe}.xml`);
let graine = 20261021;
const alea = () => ((graine = (graine * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const melanger = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};
const ext = lire('refs/ademe_extension.jsonl').filter((l) => !present(l));
const gros = lire('refs/ademe_gros.jsonl').filter((l) => !present(l));
const pris = new Set();
const groupes = [];
const ajouter = (nom, lignes, n) => {
  const c = lignes.filter((l) => !pris.has(l.numero_dpe)).slice(0, n);
  c.forEach((l) => pris.add(l.numero_dpe));
  groupes.push({ nom, ids: c.map((l) => l.numero_dpe), details: c.map((l) => `${l.numero_dpe} | ${l.type_generateur_n1_installation_n1 ?? '?'} | ${l.periode_construction} | ${l.etiquette_dpe}`) });
};

ajouter('A. contrôle aléatoire (échantillon étendu, jamais utilisé pour ajuster)', melanger(ext), 100);

// B. générateurs rares : fréquence dans l'échantillon, on prend 3 maisons par type parmi les moins fréquents
const freq = {};
for (const l of gros) freq[l.type_generateur_n1_installation_n1] = (freq[l.type_generateur_n1_installation_n1] ?? 0) + 1;
const rares = Object.entries(freq)
  .filter(([g, n]) => g && n >= 3 && n <= 60)
  .sort((a, b) => a[1] - b[1])
  .map(([g]) => g);
const parType = rares.flatMap((g) => melanger(gros.filter((l) => l.type_generateur_n1_installation_n1 === g && !l.type_generateur_n1_installation_n2 && !l.type_generateur_n2_installation_n1)).slice(0, 3));
ajouter('B. générateurs de chauffage peu fréquents (3 maisons par type)', parType, 70);

// C. configurations exclues du rejeu
const g = melanger(gros);
ajouter('C1. deux générateurs dans une installation (second non bois)', g.filter((l) => l.type_generateur_n2_installation_n1 && !/bois|poêle|insert|foyer|cuisinière/i.test(l.type_generateur_n2_installation_n1)), 15);
ajouter('C2. deux eaux chaudes', g.filter((l) => l.type_generateur_n2_ecs_n1), 15);
ajouter('C3. deuxième installation avec deux générateurs', g.filter((l) => l.type_generateur_n2_installation_n2), 10);
ajouter('C4. climatisation', g.filter((l) => Number(l.conso_refroidissement_ep) > 0), 15);

fs.writeFileSync('dpe_reels/xml_ademe/A_TELECHARGER_consolidation.txt', groupes.map((x) => `# ${x.nom}\n${x.details.join('\n')}`).join('\n') + '\n');
for (const x of groupes) console.log(`// ${x.nom} : ${x.ids.length}`);
console.log(`\nconst ids = ${JSON.stringify(groupes.flatMap((x) => x.ids))};`);
