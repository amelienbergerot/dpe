// Texte visible de l'interface (mode simple puis avancé, avec fourchette et sections ouvertes) pour relecture des déclarations.
//   node build_app.mjs && node scratch_debug/dump_textes.mjs > refs/textes_ui.txt
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'http://localhost/', beforeParse: (w) => { w.structuredClone = structuredClone; } });
await attendre(600);
const d = dom.window.document;
const texte = (el) => [...el.querySelectorAll('h1,h2,h3,p,small,label,summary,button,li,td,th,.notice,.err,.help,.small-print,.sum,.tag')].map((n) => n.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
const section = (titre, racine) => { console.log(`\n===== ${titre}`); for (const t of new Set(texte(racine))) console.log('-', t); };

section('PAGE — mode simple (formulaire)', d.getElementById('form'));
section('PAGE — résultats', d.getElementById('resultats'));
section('PAGE — en-tête, barre d’outils, pied de page', d.querySelector('.wrap'));
d.querySelector('[data-act="mode-avance"]').click();
await attendre(500);
// ouvre toutes les options conditionnelles du mode avancé
for (const id of ['f-pv-on', 'f-clim-on', 'f-veranda-on', 'f-ch-0-appoint-on']) { const el = d.getElementById(id); if (el) { el.checked = true; el.dispatchEvent(new dom.window.Event('change', { bubbles: true })); await attendre(300); } }
d.querySelector('[data-act="add-ecs"]')?.click();
await attendre(300);
section('PAGE — mode avancé (formulaire)', d.getElementById('form'));
