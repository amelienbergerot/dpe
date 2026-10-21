// Répartition des qualités d'isolation de l'ADEME par période de construction : base des valeurs candidates quand l'utilisateur répond « je ne sais pas » (T-0063).
//   node scratch_debug/candidats_periode.mjs [fichier.jsonl]   (défaut : corpus de calibration versionné)
import { readFileSync } from 'node:fs';
const fichier = process.argv[2] ?? 'dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl';
const lignes = readFileSync(fichier, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const PERIODES = ['avant 1948', '1948-1974', '1975-1977', '1978-1982', '1983-1988', '1989-2000', '2001-2005', '2006-2012', '2013-2021', 'après 2021'];
const champs = { murs: (r) => r.qualite_isolation_murs, toiture: (r) => r.qualite_isolation_plancher_haut_comble_perdu ?? r.qualite_isolation_plancher_haut_comble_amenage ?? r.qualite_isolation_plancher_haut_toit_terrasse, plancher: (r) => r.qualite_isolation_plancher_bas };
for (const [nom, lire] of Object.entries(champs)) {
  console.log(`\n== ${nom} (n par période, % insuffisante / moyenne / bonne / très bonne)`);
  for (const p of PERIODES) {
    const l = lignes.filter((r) => r.periode_construction === p && lire(r));
    const c = (q) => Math.round((100 * l.filter((r) => lire(r) === q).length) / (l.length || 1));
    console.log(p.padEnd(12), String(l.length).padStart(4), `${c('insuffisante')} / ${c('moyenne')} / ${c('bonne')} / ${c('très bonne')}`);
  }
}
