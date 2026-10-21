import fs from 'node:fs';
const f = 'src/export_xml.mjs';
let s = fs.readFileSync(f, 'utf8'); const crlf = s.includes('\r\n'); s = s.replace(/\r\n/g, '\n');
const r = (a, b) => { if (s.split(a).length !== 2) throw new Error(a.slice(0, 50)); s = s.replace(a, () => b); };
r("/** Éléments présents dans au moins", `/**
 * Les DPE réels portent toujours certaines collections, vides quand il n'y a rien à décrire (espaces tampons solarisés, climatisation, justificatifs…) ;
 * le moteur relit l'élément et échoue s'il manque. On ajoute donc, sous un parent présent, les collections qu'au moins \`seuil\` des DPE réels contiennent.
 */
function completerCollections(objet, seuil = 0.9) {
  const chemins = Object.entries(SCHEMA.frequence)
    .filter(([c, f]) => f >= seuil && c.endsWith('_collection'))
    .map(([c]) => c)
    .sort((a, b) => a.split('.').length - b.split('.').length);
  for (const chemin of chemins) {
    const morceaux = chemin.split('.').slice(1);
    const nom = morceaux.pop();
    let parent = objet;
    for (const m of morceaux) parent = parent && typeof parent === 'object' && !Array.isArray(parent) ? parent[m] : undefined;
    if (parent && typeof parent === 'object' && !Array.isArray(parent) && !(nom in parent)) parent[nom] = '';
  }
  return objet;
}

/** Éléments présents dans au moins`]);
r("  const complet = normaliser(objet, 'dpe');", "  const complet = normaliser(completerCollections(normaliser(objet, 'dpe')), 'dpe');");
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
