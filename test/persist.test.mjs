import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serialize, parseState, saveToStorage, loadFromStorage, exportFileName, STORAGE_KEY, APP_ID, FORMAT_VERSION, MAX_TEXTE } from '../src/persist.mjs';
import { SAMPLE, defaultState, toEngine, validate } from '../src/form.mjs';
import { applySimple } from '../src/simple.mjs';
import { compute } from '../src/compute.mjs';

const memoire = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), _m: m };
};
const exporte = (etat) => serialize(etat, new Date('2026-10-20T10:00:00Z'));

test('serialize : enveloppe versionnée et datée', () => {
  const o = JSON.parse(exporte(SAMPLE()));
  assert.equal(o.app, APP_ID);
  assert.equal(o.version, FORMAT_VERSION);
  assert.equal(o.date, '2026-10-20T10:00:00.000Z');
  assert.deepEqual(o.etat, SAMPLE());
});

test('aller-retour : export puis import redonnent le même état et le même calcul', () => {
  const s = SAMPLE();
  s.sh = 123;
  s.murs[0].iso = { mode: 'resistance', type: 4, resistance: 3.2, epaisseur: 6, periode: 3, u: 0.5 };
  s.ch[0].fam = 'pacae';
  s.ch[0].modele = 7;
  const r = parseState(exporte(s));
  assert.deepEqual(r, s);
  assert.equal(validate(r), null);
  assert.deepEqual(compute(toEngine(r)).result, compute(toEngine(s)).result);
});

test('aller-retour avec plusieurs éléments de chaque liste', () => {
  const s = SAMPLE();
  s.murs.push({ ...structuredClone(s.murs[0]), nom: 'Mur 5' });
  s.pbs.push({ ...structuredClone(s.pbs[0]), nom: 'Garage' });
  s.ch.push({ ...structuredClone(s.ch[0]), fam: 'joule', modele: 0 });
  assert.deepEqual(parseState(exporte(s)), s);
});

test('import : ancien format du localStorage {v:1,s}', () => {
  const s = SAMPLE();
  assert.deepEqual(parseState(JSON.stringify({ v: 1, s })), s);
});

test('import : champs manquants complétés par les valeurs par défaut', () => {
  const s = SAMPLE();
  delete s.murs[0].iso;
  delete s.hsp;
  delete s.vent;
  const r = parseState(exporte(s));
  assert.deepEqual(r.murs[0].iso, SAMPLE().murs[0].iso);
  assert.equal(r.hsp, SAMPLE().hsp);
  assert.deepEqual(r.vent, SAMPLE().vent);
});

test('import : clés inconnues ou dangereuses supprimées', () => {
  const s = SAMPLE();
  s.murs[0].extra = '<img src=x onerror=alert(1)>';
  s.pirate = { a: 1 };
  const brut = exporte(s).replace('"cp"', '"__proto__": {"polluted": true}, "cp"');
  const r = parseState(brut);
  assert.equal('extra' in r.murs[0], false);
  assert.equal('pirate' in r, false);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.hasOwn(r, 'polluted'), false);
});

test('import : types incohérents ramenés aux valeurs par défaut, nombres finis, chaînes tronquées', () => {
  const s = SAMPLE();
  s.murs[0].longueur = { x: 1 };
  s.murs[0].nom = 'x'.repeat(5000);
  s.sh = null;
  s.annee = [1990];
  s.baies[0].vir = 'oui';
  const r = parseState(exporte(s));
  assert.equal(r.murs[0].longueur, SAMPLE().murs[0].longueur);
  assert.equal(r.murs[0].nom.length, 200);
  assert.equal(r.sh, SAMPLE().sh);
  assert.equal(r.annee, SAMPLE().annee);
  assert.equal(r.baies[0].vir, SAMPLE().baies[0].vir);
});

test('import : valeurs énumérées et références invalides corrigées', () => {
  const s = SAMPLE();
  s.murs[0].orientation = 'zenith';
  s.murs[0].iso.mode = 'magie';
  s.murs[1].pb = 99;
  s.baies[0].mur = 42;
  s.portes[0].mur = -3;
  s.ch[0].fam = 'fusion';
  s.ecs.fam = 'reacteur';
  const r = parseState(exporte(s));
  assert.equal(r.murs[0].orientation, 'sud');
  assert.equal(r.murs[0].iso.mode, SAMPLE().murs[0].iso.mode);
  assert.equal(r.murs[1].pb, 0);
  assert.equal(r.baies[0].mur, 0);
  assert.equal(r.portes[0].mur, 0);
  assert.equal(r.ch[0].fam, SAMPLE().ch[0].fam);
  assert.equal(r.ecs.fam, SAMPLE().ecs.fam);
  assert.equal(validate(r), null);
  assert.ok(Number.isFinite(compute(toEngine(r)).result.energie.kwhEpM2));
});

test('import : erreurs explicites sur fichier invalide', () => {
  const cas = [
    ['', /vide/],
    ['   ', /vide/],
    ['{pas du json', /JSON valide/],
    ['[1,2,3]', /pas une sauvegarde/],
    ['"texte"', /pas une sauvegarde/],
    ['{"app":"autre","version":1}', /pas une sauvegarde/],
    [JSON.stringify({ app: APP_ID, version: 99, etat: SAMPLE() }), /plus récente/],
    [JSON.stringify({ app: APP_ID, version: 'x', etat: SAMPLE() }), /Version/],
    [JSON.stringify({ app: APP_ID, version: 1, etat: 5 }), /pas de saisie/],
    [JSON.stringify({ app: APP_ID, version: 1, etat: { ...SAMPLE(), murs: [] } }), /entre 1 et 50/],
    [JSON.stringify({ app: APP_ID, version: 1, etat: { ...SAMPLE(), ch: undefined } }), /« ch » manquant/],
    [JSON.stringify({ app: APP_ID, version: 1, etat: { ...SAMPLE(), baies: new Array(101).fill({}) } }), /entre 0 et 100/]
  ];
  for (const [texte, motif] of cas) assert.throws(() => parseState(texte), motif, texte.slice(0, 40));
});

test('import : texte non chaîne ou trop volumineux refusé', () => {
  assert.throws(() => parseState(undefined), /vide/);
  assert.throws(() => parseState(null), /vide/);
  assert.throws(() => parseState('x'.repeat(MAX_TEXTE + 1)), /volumineux/);
});

test('localStorage : enregistrement puis relecture', () => {
  const st = memoire();
  const s = SAMPLE();
  s.sh = 77;
  assert.equal(saveToStorage(st, s), true);
  assert.ok(st._m.has(STORAGE_KEY));
  assert.deepEqual(loadFromStorage(st), s);
});

test('localStorage : absent, corrompu ou indisponible -> null / false, jamais d’exception', () => {
  assert.equal(loadFromStorage(memoire()), null);
  const casse = memoire();
  casse.setItem(STORAGE_KEY, '{oups');
  assert.equal(loadFromStorage(casse), null);
  const interdit = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    }
  };
  assert.equal(loadFromStorage(interdit), null);
  assert.equal(saveToStorage(interdit, SAMPLE()), false);
});

test('localStorage : relit l’ancien format {v:1,s} écrit par les versions précédentes', () => {
  const st = memoire();
  const s = SAMPLE();
  s.annee = 1960;
  st.setItem(STORAGE_KEY, JSON.stringify({ v: 1, s }));
  assert.equal(loadFromStorage(st).annee, 1960);
});

test('exportFileName : dpe-maison-AAAA-MM-JJ.json', () => {
  assert.equal(exportFileName(new Date(2026, 2, 5, 23, 30)), 'dpe-maison-2026-03-05.json'); // date locale (heure d'été ou d'hiver, peu importe le fuseau)
  assert.match(exportFileName(), /^dpe-maison-\d{4}-\d{2}-\d{2}\.json$/);
});

// ---------- mode simple (T-0008)
test('import : sauvegarde antérieure au mode simple (sans mode) -> mode avancé, détail intact', () => {
  const s = SAMPLE();
  delete s.mode;
  delete s.simple;
  const r = parseState(exporte(s));
  assert.equal(r.mode, 'avance');
  assert.deepEqual(r.murs, SAMPLE().murs);
  assert.deepEqual(r.simple, SAMPLE().simple);
});
test('aller-retour en mode simple : état identique et détail cohérent', () => {
  const s = defaultState();
  s.simple.isoMurs = 'plus10';
  s.simple.fenetres.sud = 6;
  const r = parseState(exporte(applySimple(s)));
  assert.equal(r.mode, 'simple');
  assert.deepEqual(r, applySimple(s));
});
test('import en mode simple : un détail falsifié est regénéré depuis les réponses simples', () => {
  const s = defaultState();
  s.murs[0].nom = 'Falsifié';
  s.murs[0].longueur = 999;
  s.baies = [];
  const r = parseState(exporte(s));
  assert.equal(r.murs[0].nom, 'Façade sud');
  assert.ok(r.murs[0].longueur < 20);
  assert.equal(r.baies.length, 4);
});
test('import : mode inconnu -> avancé ; codes simples invalides -> valeurs par défaut', () => {
  const s = SAMPLE();
  s.mode = 'expert';
  s.simple.isoMurs = 'magie';
  s.simple.comble = 'cave';
  s.simple.vitrage = 9;
  s.simple.ventilation = 'ventilo';
  const r = parseState(exporte(s));
  assert.equal(r.mode, 'avance');
  assert.deepEqual(r.simple, SAMPLE().simple);
});

// ---------- champs incertains (T-0009)
test('incertitudes : aller-retour dans l’export', () => {
  const s = defaultState();
  s.incertitudes = { 'simple.isoMurs': { valeurs: ['aucune', 'plus10'] }, annee: { min: 1950, max: 2000, n: 4 } };
  assert.deepEqual(parseState(exporte(s)).incertitudes, s.incertitudes);
});
test('incertitudes : entrées dangereuses ou invalides ignorées, valeurs bornées', () => {
  const s = defaultState();
  s.incertitudes = {
    '__proto__.x': { valeurs: [1, 2] },
    'a.constructor.b': { valeurs: [1, 2] },
    'chemin invalide!': { valeurs: [1, 2] },
    'champ.inexistant': { valeurs: [1, 2] },
    murs: { valeurs: [1, 2] },
    sh: 'texte',
    annee: { min: 'a', max: 3 },
    'simple.vitrage': { valeurs: [1, 2, 3, 1, { x: 1 }, null, 'y'.repeat(51), ...Array.from({ length: 30 }, (_, i) => 100 + i)] },
    niveaux: { min: 1, max: 3, n: 99 }
  };
  const r = parseState(exporte(s)).incertitudes;
  assert.deepEqual(Object.keys(r).sort(), ['niveaux', 'simple.vitrage']);
  assert.equal(r['simple.vitrage'].valeurs.length, 12);
  assert.deepEqual(r['simple.vitrage'].valeurs.slice(0, 3), [1, 2, 3]);
  assert.deepEqual(r.niveaux, { min: 1, max: 3, n: 5 });
  assert.equal({}.x, undefined);
});
test('incertitudes : au plus 30 entrées ; absentes (anciens fichiers) -> objet vide', () => {
  const s = SAMPLE();
  delete s.incertitudes;
  assert.deepEqual(parseState(exporte(s)).incertitudes, {});
  const s2 = SAMPLE();
  s2.incertitudes = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`murs.0.iso.epaisseur${i}`, { min: 1, max: 2 }]));
  assert.deepEqual(parseState(exporte(s2)).incertitudes, {});
});
test('incertitudes : en mode simple, les champs du détail regénéré sont écartés', () => {
  const s = defaultState();
  s.incertitudes = { 'murs.0.longueur': { min: 5, max: 9 }, 'simple.isoToiture': { valeurs: ['aucune', '20cm'] } };
  assert.deepEqual(Object.keys(parseState(exporte(s)).incertitudes), ['simple.isoToiture']);
  const a = SAMPLE();
  a.incertitudes = { 'murs.0.longueur': { min: 5, max: 9 } };
  assert.deepEqual(Object.keys(parseState(exporte(a)).incertitudes), ['murs.0.longueur']);
});

test('mitoyenneté : valeur inconnue ramenée à « non », valeurs valides conservées', () => {
  const s = defaultState();
  s.simple.mitoyen = 'un';
  assert.equal(parseState(exporte(s)).simple.mitoyen, 'un');
  s.simple.mitoyen = 'trois';
  assert.equal(parseState(exporte(s)).simple.mitoyen, 'non');
  const a = defaultState();
  delete a.simple.mitoyen;
  assert.equal(parseState(exporte(a)).simple.mitoyen, 'non');
});
