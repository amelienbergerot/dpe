// Régénère scratch_debug/README.md (index des scripts jetables) : rôle = première ligne de commentaire, tickets qui citent le script.
//   node tools/indexer_scratch.mjs     (à relancer quand on ajoute ou retire un script ; test/scratch_imports.test.mjs le vérifie)
import fs from 'node:fs';

const dir = 'scratch_debug';
const fichiers = fs
  .readdirSync(dir)
  .filter((x) => x.endsWith('.mjs'))
  .sort();
const tickets = fs
  .readdirSync('tickets')
  .filter((x) => x.endsWith('.md'))
  .map((x) => [x, fs.readFileSync(`tickets/${x}`, 'utf8')]);
const lignes = fichiers.map((f) => {
  const source = fs.readFileSync(`${dir}/${f}`, 'utf8').split(/\r?\n/);
  const role = (source.find((l) => l.startsWith('//')) ?? '')
    .replace(/^\/\/\s*/, '')
    .replace(/\|/g, '/')
    .slice(0, 150);
  const cites = tickets.filter(([, t]) => t.includes(f.replace('.mjs', '')) || t.includes(`scratch_debug/${f}`)).map(([n]) => n.slice(0, 6));
  return `| \`${f}\` | ${role || '(sans commentaire)'} | ${[...new Set(cites)].join(', ') || '—'} |`;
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
