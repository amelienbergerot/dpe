// T-0005 (photovoltaïque) : constructeur, formulaire, sauvegarde, interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { ProductionENR } from '@open3cl/engine/16.2_production_enr.js';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const avecPv = (pv) => ({ ...structuredClone(maisonSynth), pv });
const electrique = (pv) => {
  const S = defaultState();
  S.ch[0] = { ...S.ch[0], fam: 'joule', modele: 0, ecsMixte: false };
  if (pv) S.pv = { on: true, modules: 12, orientation: 3, inclinaison: 2, ...pv };
  return S;
};

// ---------- constructeur
test('buildDpe : sans pv, pas de production_elec_enr', () => {
  assert.equal('production_elec_enr' in buildDpe(maisonSynth).logement, false);
  assert.equal('production_elec_enr' in buildDpe(avecPv([])).logement, false);
  assert.equal('production_elec_enr' in buildDpe(avecPv([{ modules: 0, surface: 0 }])).logement, false);
});
test('buildDpe : pan défini par le nombre de modules (1,6 m² chacun)', () => {
  const e = buildDpe(avecPv([{ modules: 10, orientation: 3, inclinaison: 2 }])).logement.production_elec_enr;
  assert.equal(e.donnee_entree.presence_production_pv, 1);
  assert.equal(e.donnee_entree.enum_type_enr_id, 1);
  const p = e.panneaux_pv_collection.panneaux_pv;
  assert.equal(p.length, 1);
  assert.deepEqual([p[0].nombre_module, p[0].surface_totale_capteurs, p[0].enum_orientation_pv_id, p[0].enum_inclinaison_pv_id], [10, 16, 3, 2]);
});
test('buildDpe : pan défini par une surface, plusieurs pans, valeurs par défaut', () => {
  const p = buildDpe(avecPv([{ surface: 12 }, { modules: 4, orientation: 5, inclinaison: 1 }])).logement.production_elec_enr.panneaux_pv_collection.panneaux_pv;
  assert.equal(p.length, 2);
  assert.deepEqual([p[0].surface_totale_capteurs, p[0].enum_orientation_pv_id, p[0].enum_inclinaison_pv_id], [12, 3, 2]);
  assert.equal('nombre_module' in p[0], false);
  assert.equal(p[1].surface_totale_capteurs, 6.4);
});
test('buildDpe : la production calculée par le moteur est la même que sur la structure d’un XML', () => {
  const pans = [{ modules: 16, orientation: 1, inclinaison: 2 }];
  const mien = new ProductionENR().getPpv(buildDpe(avecPv(pans)).logement.production_elec_enr, '3');
  const xml = {
    panneaux_pv_collection: { panneaux_pv: { surface_totale_capteurs: 25.6, nombre_module: 16, enum_orientation_pv_id: '1', enum_inclinaison_pv_id: '2' } }
  };
  assert.equal(mien, new ProductionENR().getPpv(xml, '3'));
  assert.ok(mien > 5000 && mien < 8000, `${mien} kWh/an`);
});
test('production : proportionnelle au nombre de panneaux, meilleure plein sud que plein est', () => {
  const p = (pan) => new ProductionENR().getPpv(buildDpe(avecPv([pan])).logement.production_elec_enr, '3');
  assert.ok(Math.abs(p({ modules: 20, orientation: 3, inclinaison: 2 }) / p({ modules: 10, orientation: 3, inclinaison: 2 }) - 2) < 1e-9);
  assert.ok(p({ modules: 10, orientation: 3, inclinaison: 2 }) > p({ modules: 10, orientation: 1, inclinaison: 2 }));
  assert.ok(p({ modules: 10, orientation: 3, inclinaison: 2 }) > p({ modules: 10, orientation: 3, inclinaison: 4 }));
});

// ---------- calcul
test('compute : résultat avec production, autoconsommation plafonnée, sans PV -> null', () => {
  assert.equal(compute(toEngine(electrique())).result.pv, null);
  const r = compute(toEngine(electrique({}))).result;
  assert.ok(r.pv.productionKwh > 3000);
  assert.ok(r.pv.autoconsommeKwh > 0 && r.pv.autoconsommeKwh < r.pv.productionKwh);
});
test('compute : le photovoltaïque ne dégrade jamais le résultat et diminue l’EP d’un logement électrique', () => {
  const sans = compute(toEngine(electrique())).result.energie;
  const avec = compute(toEngine(electrique({}))).result.energie;
  assert.ok(avec.kwhEpM2 < sans.kwhEpM2, `${avec.kwhEpM2} < ${sans.kwhEpM2}`);
  assert.ok(avec.kwhEf <= sans.kwhEf);
  const gaz = defaultState();
  const gazPv = { ...gaz, pv: { on: true, modules: 12, orientation: 3, inclinaison: 2 } };
  assert.ok(compute(toEngine(gazPv)).result.energie.kwhEpM2 <= compute(toEngine(gaz)).result.energie.kwhEpM2);
});
test('compute : plus de panneaux -> autoconsommation croissante mais sous-linéaire', () => {
  const ac = (n) => compute(toEngine(electrique({ modules: n }))).result.pv.autoconsommeKwh;
  assert.ok(ac(6) < ac(12) && ac(12) < ac(24));
  assert.ok(ac(24) < 2 * ac(12));
});

// ---------- formulaire
test('toEngine : pv désactivé -> rien ; activé -> un pan', () => {
  assert.equal(toEngine(SAMPLE()).pv, undefined);
  const s = SAMPLE();
  s.pv = { on: true, modules: '8', orientation: '4', inclinaison: '3' };
  assert.deepEqual(toEngine(s).pv, [{ modules: 8, orientation: 4, inclinaison: 3 }]);
});
test('validate : nombre de panneaux entier entre 1 et 200 quand le photovoltaïque est coché', () => {
  const s = defaultState();
  s.pv = { on: true, modules: 10, orientation: 3, inclinaison: 2 };
  assert.equal(validate(s), null);
  for (const m of [0, -2, 2.5, 201, '', 'abc']) {
    s.pv.modules = m;
    assert.match(validate(s), /Photovoltaïque/, String(m));
  }
  s.pv.on = false;
  assert.equal(validate(s), null); // ignoré quand décoché
});
test('mode simple : le photovoltaïque est conservé par applySimple', () => {
  const s = { ...defaultState(), pv: { on: true, modules: 14, orientation: 2, inclinaison: 3 } };
  assert.deepEqual(applySimple(s).pv, s.pv);
});

// ---------- sauvegarde
test('persistance : aller-retour et valeurs invalides ramenées au défaut', () => {
  const s = defaultState();
  s.pv = { on: true, modules: 9, orientation: 5, inclinaison: 4 };
  assert.deepEqual(parseState(serialize(s)).pv, s.pv);
  s.pv = { on: 'oui', modules: 'beaucoup', orientation: 9, inclinaison: 0 };
  assert.deepEqual(parseState(serialize(s)).pv, SAMPLE().pv);
  const ancien = SAMPLE();
  delete ancien.pv;
  assert.deepEqual(parseState(serialize(ancien)).pv, SAMPLE().pv);
});

// ---------- interface
const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
async function ouvrir() {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse: (w) => {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(500);
  const d = dom.window.document;
  return {
    dom,
    d,
    async saisir(id, v, coche) {
      const el = d.getElementById(id);
      if (coche !== undefined) el.checked = coche;
      else el.value = v;
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      if (coche === undefined && el.tagName !== 'SELECT') el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      await attendre(500);
    }
  };
}

test('interface (mode simple) : case photovoltaïque dans « Préciser » -> champs, production affichée, EP qui baisse', async () => {
  const p = await ouvrir();
  assert.equal(p.d.getElementById('f-pv-modules'), null);
  await p.saisir('f-ch-0-fam', 'joule'); // logement électrique : l'effet est visible
  const avant = Number(/(\d+) kWh/.exec(p.d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]);
  await p.saisir('f-pv-on', null, true);
  for (const id of ['f-pv-modules', 'f-pv-orientation', 'f-pv-inclinaison']) assert.ok(p.d.getElementById(id), id);
  assert.match(
    p.d.getElementById('pv-res').textContent,
    /Production photovoltaïque estimée : [\d\s\u202f\u00a0]+ kWh\/an, dont [\d\s\u202f\u00a0]+ kWh autoconsommés/
  );
  const apres = Number(/(\d+) kWh/.exec(p.d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]);
  assert.ok(apres < avant, `${apres} < ${avant}`);
});
test('interface (mode avancé) : section « Électricité photovoltaïque » et nombre de panneaux invalide', async () => {
  const p = await ouvrir();
  p.d.querySelector('[data-act="mode-avance"]').click();
  await attendre(500);
  assert.match(p.d.getElementById('form').textContent, /Électricité photovoltaïque.*aucune/);
  await p.saisir('f-pv-on', null, true);
  await p.saisir('f-pv-modules', '300');
  assert.match(p.d.getElementById('res').textContent, /Photovoltaïque/);
  await p.saisir('f-pv-modules', '10');
  assert.ok(p.d.getElementById('pv-res'));
});
