// Régénère scratch_debug/README.md (index des scripts jetables) : rôle = première ligne de commentaire, tickets qui citent le script.
//   node tools/indexer_scratch.mjs     (à relancer quand on ajoute ou retire un script ; test/scratch_imports.test.mjs le vérifie)
import fs from 'node:fs';

const dir = 'scratch_debug';
const fichiers = fs
  .readdirSync(dir)
  .filter((x) => x.endsWith('.mjs'))
  .sort();
// Les tickets sont des issues GitHub depuis T-0077 : la colonne « Tickets » de l'index existant est conservée, à compléter à la main.
const index = fs.existsSync(`${dir}/README.md`) ? fs.readFileSync(`${dir}/README.md`, 'utf8') : '';
const citesAvant = new Map([...index.matchAll(/^\| `([^`]+)` \|.*\| ([^|]*) \|$/gm)].map((m) => [m[1], m[2].trim()]));
const lignes = fichiers.map((f) => {
  const source = fs.readFileSync(`${dir}/${f}`, 'utf8').split(/\r?\n/);
  const role = (source.find((l) => l.startsWith('//')) ?? '')
    .replace(/^\/\/\s*/, '')
    .replace(/\|/g, '/')
    .slice(0, 150);
  return `| \`${f}\` | ${role || '(sans commentaire)'} | ${citesAvant.get(f) || '—'} |`;
});
const md = `# scratch_debug

Scripts de diagnostic **jetables**, gardés parce que les tickets citent leurs mesures. Ils ne font pas partie de l'application ni de \`npm test\`.

- Lancer depuis la racine du dépôt : \`node scratch_debug/<script>.mjs [arguments]\` (les imports sont relatifs à ce dossier : \`../src/…\`).
- Beaucoup lisent des fichiers non versionnés : fixtures Open3CL (\`refs/open3cl-engine/test/fixtures\`), échantillons ADEME (\`refs/*.jsonl\`, voir \`validation/README.md\`).
- Un script qui ne sert plus se supprime : l'historique Git et le ticket qui le cite gardent la trace.
- Cet index est généré : \`node tools/indexer_scratch.mjs\`. \`test/scratch_imports.test.mjs\` vérifie que les imports relatifs résolvent et que chaque script est indexé.

| Script | Rôle (première ligne de commentaire) | Tickets |
|---|---|---|
${lignes.join('\n')}
`;
fs.writeFileSync(`${dir}/README.md`, md);
console.log(`${fichiers.length} scripts indexés`);
