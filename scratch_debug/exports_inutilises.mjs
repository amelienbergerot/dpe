// Exports de src/ référencés nulle part ailleurs (hors engine-entry.mjs, qui ré-exporte tout pour le navigateur) et jamais utilisés en interne.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const IGNORES = new Set(['node_modules', 'refs', 'dist', 'releases', '.git']);
const lire = (d, out = []) => {
  for (const f of readdirSync(d)) {
    if (IGNORES.has(f)) continue;
    const p = join(d, f);
    if (statSync(p).isDirectory()) lire(p, out);
    else if (/\.(mjs|html)$/.test(f)) out.push(p);
  }
  return out;
};
const norm = (p) => p.split('\\').join('/').replace(/^\.\//, '');
const fichiers = lire('.').map((p) => [norm(p), readFileSync(p, 'utf8')]);
const mot = (n) => new RegExp('\\b' + n.replace('$', '\\$') + '\\b');

for (const [p, s] of fichiers.filter(([p]) => p.startsWith('src/') && p !== 'src/engine-entry.mjs')) {
  const decl = [...s.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+([A-Za-z0-9_$]+)/g)].map((m) => m[1]);
  const liste = [...s.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean));
  for (const n of new Set([...decl, ...liste])) {
    const ailleurs = fichiers.filter(([q, t]) => q !== p && q !== 'src/engine-entry.mjs' && mot(n).test(t)).length;
    const interne = (s.match(new RegExp(mot(n).source, 'g')) || []).length;
    const bundle = /export[^;]*\b/.test('') ? 0 : fichiers.find(([q]) => q === 'src/engine-entry.mjs')[1].includes(n) ? 1 : 0;
    if (!ailleurs && interne <= (liste.includes(n) ? 2 : 1)) console.log(p.padEnd(24), n, bundle ? '(exporté vers l’UI)' : '');
  }
}
