// T-0025 : véranda / loggia fermée (espace tampon solarisé) — builder, formulaire, sauvegarde, interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE, cfgVeranda, VERANDA_ORIENTATIONS } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const ets = (d) => d.logement.enveloppe.ets_collection.ets;
const avec = (over = {}) => {
  const S = defaultState();
  S.mode = 'avance';
  S.murs[0].adjacence = 10; // mur sud contre la véranda
  S.veranda = { on: true, isole: true, orientation: 'sud', surface: 12, menuiserie: 5, vitrage: 2, vir: false, ...over };
  return S;
};

// ---------- constructeur
test('buildDpe : sans véranda, collection vide', () => {
  assert.deepEqual(ets(buildDpe(maisonSynth)), []);
});
test('buildDpe : espace tampon avec transparence (table) et réduction des déperditions (table 3.1)', () => {
  const st = clone(maisonSynth);
  st.ets = [{ cfgLnc: 7, menuiserie: 5, vitrage: 2, vir: false, baies: [{ orientation: 'sud', inclinaison: 3, surface: 12 }] }];
  const e = ets(buildDpe(st))[0];
  assert.equal(e.donnee_intermediaire.coef_transparence_ets, 0.45); // PVC, double vitrage
  assert.ok(e.donnee_intermediaire.bver > 0 && e.donnee_intermediaire.bver < 1);
  assert.equal(e.donnee_entree.enum_cfg_isolation_lnc_id, '7');
  const b = e.baie_ets_collection.baie_ets[0].donnee_entree;
  assert.deepEqual([b.enum_orientation_id, b.enum_inclinaison_vitrage_id, b.surface_totale_baie, b.nb_baie], ['1', '3', 12, 1]);
});
test('buildDpe : transparence selon menuiserie, vitrage et vitrage peu émissif ; valeurs imposées prioritaires', () => {
  const T = (over) => {
    const st = clone(maisonSynth);
    st.ets = [{ cfgLnc: 7, baies: [{ surface: 5 }], ...over }];
    return ets(buildDpe(st))[0].donnee_intermediaire.coef_transparence_ets;
  };
  assert.equal(T({ menuiserie: 5, vitrage: 2, vir: true }), 0.39);
  assert.equal(T({ menuiserie: 3, vitrage: 1 }), 0.62);
  assert.equal(T({ menuiserie: 7, vitrage: 3, vir: true }), 0.47);
  assert.equal(T({ coefTransparence: 0.33 }), 0.33);
  const st = clone(maisonSynth);
  st.ets = [{ cfgLnc: 6, bver: 0.77, baies: [{ surface: 5 }] }];
  assert.equal(ets(buildDpe(st))[0].donnee_intermediaire.bver, 0.77);
});
test('buildDpe : baie contre la véranda (adjacence 10 + configuration)', () => {
  const st = clone(maisonSynth);
  st.baies[0].adjacence = '10';
  st.baies[0].cfgLnc = 7;
  const b = buildDpe(st).logement.enveloppe.baie_vitree_collection.baie_vitree.map((x) => x.donnee_entree);
  assert.deepEqual([b[0].enum_type_adjacence_id, b[0].enum_cfg_isolation_lnc_id], ['10', '7']);
  assert.equal('enum_cfg_isolation_lnc_id' in b[1], false);
  assert.equal(b[1].enum_type_adjacence_id, '1');
});

// ---------- formulaire
test('cfgVeranda : isolé 6-8, non isolé 9-11 selon nord / sud / est-ouest', () => {
  assert.deepEqual(
    ['nord', 'sud', 'estouest'].map((o) => cfgVeranda({ isole: true, orientation: o })),
    [6, 7, 8]
  );
  assert.deepEqual(
    ['nord', 'sud', 'estouest'].map((o) => cfgVeranda({ isole: false, orientation: o })),
    [9, 10, 11]
  );
  assert.equal(VERANDA_ORIENTATIONS.length, 3);
});
test('toEngine : véranda -> espace tampon, murs et fenêtres contre la véranda reliés à sa configuration', () => {
  const S = avec({ orientation: 'nord', isole: false });
  const st = toEngine(S);
  assert.equal(st.ets.length, 1);
  assert.deepEqual(
    [st.ets[0].cfgLnc, st.ets[0].menuiserie, st.ets[0].vitrage, st.ets[0].baies[0].orientation, st.ets[0].baies[0].surface],
    [9, 5, 2, 'nord', 12]
  );
  assert.equal(st.murs[0].adjacence, '10');
  assert.equal(st.murs[0].cfgLnc, '9');
  assert.equal(st.murs[1].cfgLnc, '4'); // autres murs : configuration d'isolation habituelle
  const sud = st.baies.filter((b) => b.mur === 0);
  assert.ok(sud.length && sud.every((b) => b.adjacence === '10' && b.cfgLnc === '9'));
  assert.ok(st.baies.filter((b) => b.mur !== 0).every((b) => b.adjacence === undefined));
});
test('toEngine : véranda décochée -> aucun espace tampon', () => {
  const S = avec();
  S.veranda.on = false;
  assert.equal(toEngine(S).ets, undefined);
});
test('validate : mur contre une véranda non décrite, surface de véranda', () => {
  const S = avec();
  assert.equal(validate(S), null);
  S.veranda.on = false;
  assert.match(validate(S), /véranda/i);
  S.veranda = { ...S.veranda, on: true, surface: 0 };
  assert.match(validate(S), /Véranda : indiquez la surface/);
  S.veranda.surface = 500;
  assert.match(validate(S), /Véranda : indiquez la surface/);
  S.veranda.surface = 10;
  assert.equal(validate(S), null);
});
test('mode simple : applySimple désactive la véranda', () => {
  assert.equal(applySimple({ ...avec(), mode: 'simple' }).veranda.on, false);
});

// ---------- calcul
test('compute : un mur contre une véranda perd moins qu’un mur extérieur', () => {
  const ext = defaultState();
  ext.mode = 'avance';
  const dMur = (S) => compute(toEngine(S)).result.deperditions.deperdition_mur;
  assert.ok(dMur(avec()) < dMur(ext), `${dMur(avec())} < ${dMur(ext)}`);
});
test('compute : l’isolation du mur côté véranda change le résultat (configurations 7 et 10 distinctes)', () => {
  const dMur = (S) => compute(toEngine(S)).result.deperditions.deperdition_mur;
  assert.ok(Number.isFinite(dMur(avec({ isole: true }))) && Number.isFinite(dMur(avec({ isole: false }))));
  assert.notEqual(dMur(avec({ isole: true })), dMur(avec({ isole: false })));
});
test('compute : la surface vitrée de la véranda modifie les apports solaires (résultat différent, calcul valide)', () => {
  const ep = (surface) => compute(toEngine(avec({ surface }))).result.energie.kwhEpM2;
  const a = ep(6),
    b = ep(30);
  assert.ok(Number.isFinite(a) && Number.isFinite(b));
  assert.notEqual(a, b);
  assert.ok(b <= a, `plus de surface vitrée au sud -> plus d’apports : ${b} <= ${a}`);
});

// ---------- sauvegarde
test('persistance : aller-retour, valeurs invalides corrigées, ancien fichier', () => {
  const S = avec({ orientation: 'estouest', isole: false, menuiserie: 6, vitrage: 3, vir: true, surface: 20 });
  assert.deepEqual(parseState(serialize(S)).veranda, S.veranda);
  S.veranda = { on: true, isole: true, orientation: 'plafond', surface: 10, menuiserie: 99, vitrage: 9, vir: false };
  const r = parseState(serialize(S)).veranda;
  assert.deepEqual([r.orientation, r.menuiserie, r.vitrage], ['sud', 5, 2]);
  const ancien = SAMPLE();
  delete ancien.veranda;
  assert.equal(parseState(serialize(ancien)).veranda.on, false);
});

// ---------- interface
const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface (mode avancé) : section Véranda, mur « Donne sur » la véranda, recalcul', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  const erreurs = [];
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  const evt = (n, t) => new dom.window.Event(t, { bubbles: true });
  const saisir = async (id, v, coche) => {
    const el = d.getElementById(id);
    if (coche !== undefined) el.checked = coche;
    else el.value = v;
    el.dispatchEvent(evt(el, 'change'));
    await attendre(500);
  };
  const ep = () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]);
  assert.equal(d.querySelector('#f-veranda-on'), null, 'pas de véranda en mode simple');
  d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  assert.ok(d.getElementById('f-veranda-on'));
  const ep0 = ep();
  await saisir('f-murs-0-adjacence', '10');
  assert.match(d.getElementById('res').textContent, /véranda/i, 'message : décrire la véranda');
  await saisir('f-veranda-on', null, true);
  for (const id of ['f-veranda-orientation', 'f-veranda-surface', 'f-veranda-menuiserie', 'f-veranda-vitrage']) assert.ok(d.getElementById(id), id);
  assert.notEqual(ep(), ep0);
  await saisir('f-veranda-surface', '25');
  assert.equal(JSON.parse(dom.window.localStorage.getItem('dpe-maison-v1')).etat.veranda.surface, 25);
  assert.deepEqual(erreurs, []);
});
