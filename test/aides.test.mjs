// T-0070 : aide à la saisie de chaque section du formulaire.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AIDES, IDS_AIDES, aideValide } from '../src/aides.mjs';
import { SAMPLE } from '../src/form.mjs';
import { serialize, STORAGE_KEY } from '../src/persist.mjs';
import { JSDOM, attendre } from './ui_helpers.mjs';

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
// ordre d'affichage des sections en mode avancé
const AVANCE = ['logement', 'murs', 'plancher_bas', 'toiture', 'fenetres', 'portes', 'ponts', 'ventilation', 'chauffage', 'ecs', 'veranda', 'clim', 'pv'];
const SIMPLE = ['simple_logement', 'simple_isolation', 'simple_fenetres', 'simple_chauffage', 'simple_preciser'];

test('aides : une entrée complète par section, en texte brut (sans balise)', () => {
  assert.deepEqual([...IDS_AIDES].sort(), ['mode', ...AVANCE, ...SIMPLE].sort());
  for (const [id, a] of Object.entries(AIDES)) {
    assert.ok(aideValide(a), `aide incomplète : ${id}`);
    const tout = [a.titre, a.but, ...a.trouver, ...a.saisir, ...a.attention].join('\n');
    assert.doesNotMatch(tout, /[<>]|&[a-z]+;/, `balise ou entité dans l’aide ${id}`);
    assert.ok(a.saisir.length >= 2 && a.attention.length >= 1, `aide trop courte : ${id}`);
    assert.ok(tout.length > 250, `aide trop brève : ${id}`);
  }
});

async function ouvrir(etat) {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
      if (etat) w.localStorage.setItem(STORAGE_KEY, serialize(etat));
    }
  });
  await attendre();
  return dom;
}
const idsAides = (d) => [...d.querySelectorAll('details.aide-champ')].map((x) => x.dataset.aide);

test('interface, mode avancé : chaque section du formulaire porte son aide, et le niveau de détail aussi', async () => {
  const dom = await ouvrir({ ...SAMPLE(), mode: 'avance' });
  const d = dom.window.document;
  const sections = [...d.querySelectorAll('#form details.sec')];
  assert.equal(sections.length, AVANCE.length);
  for (const sec of sections) {
    const aide = sec.querySelector(':scope > .body > details.aide-champ');
    assert.ok(aide, `section sans aide : ${sec.querySelector('h2').textContent}`);
  }
  assert.deepEqual(
    sections.map((s) => s.querySelector('details.aide-champ').dataset.aide),
    AVANCE
  );
  assert.ok(d.querySelector('#form > details.aide-champ[data-aide="mode"]'), 'aide du niveau de détail');
  const aide = d.querySelector('details[data-aide="murs"]');
  assert.match(aide.querySelector('summary').textContent, /^Aide à la saisie : Murs/);
  for (const titre of ['À quoi cela sert.', 'Où trouver l’information.', 'Comment saisir.', 'À surveiller.'])
    assert.ok(aide.textContent.includes(titre), titre);
  assert.ok(aide.querySelectorAll('ol li').length >= 4, 'procédure en étapes numérotées');
});

test('interface, mode simple : chaque section a son aide', async () => {
  const dom = await ouvrir();
  const d = dom.window.document;
  assert.deepEqual(
    [...d.querySelectorAll('#form details.sec')].map((s) => s.querySelector('details.aide-champ')?.dataset.aide),
    SIMPLE.filter((x) => x !== 'simple_preciser').concat('simple_preciser')
  );
  assert.ok(idsAides(d).includes('mode'));
});

test('interface : les aides ouvertes restent ouvertes quand le formulaire est redessiné', async () => {
  const dom = await ouvrir({ ...SAMPLE(), mode: 'avance' });
  const d = dom.window.document;
  const aide = d.querySelector('details[data-aide="murs"]');
  aide.open = true;
  aide.dispatchEvent(new dom.window.Event('toggle'));
  await attendre();
  d.querySelector('[data-act="add-mur"]').click();
  await attendre();
  assert.equal(d.querySelector('details[data-aide="murs"]').open, true, 'aide des murs toujours ouverte après l’ajout d’un mur');
  assert.equal(d.querySelector('details[data-aide="logement"]').open, false, 'les autres restent fermées');
});

test('aides : les intitulés de champs cités existent dans l’interface', async () => {
  const dom = await ouvrir({ ...SAMPLE(), mode: 'avance' });
  const d = dom.window.document;
  const formulaire = d.querySelector('#form').textContent.replace(/\s+/g, ' ');
  const cites = {
    logement: ['Niveaux chauffés', 'Hauteur sous plafond', 'Plancher intermédiaire lourd', 'Longueur de refends'],
    murs: ['Donne sur', 'Matériau de structure', 'Doublage intérieur', 'Surface opaque'],
    plancher_bas: ['Sous le plancher', 'Périmètre', 'Type de plancher'],
    fenetres: ['Nombre identiques', 'Menuiserie', 'Fermeture', 'Pose'],
    portes: ['U de la porte', 'Joints d’étanchéité'],
    ventilation: ['Logement exposé sur plusieurs façades'],
    chauffage: ['Programmation', 'Âge des émetteurs']
  };
  for (const [id, champs] of Object.entries(cites)) {
    assert.ok(AIDES[id], `aide inconnue : ${id}`);
    for (const champ of champs) assert.ok(formulaire.includes(champ), `champ « ${champ} » absent de l’interface (aide ${id})`);
  }
});
