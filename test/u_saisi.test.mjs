// T-0006 : U saisis directement (portes, murs, planchers, toiture) — constructeur, formulaire, sauvegarde, interface.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe, isolationFields } from '../src/builder.mjs';
import { defaultState, toEngine, validate, isoOut, SAMPLE } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const murs = (d) => d.logement.enveloppe.mur_collection.mur.map((m) => m.donnee_entree);
const portes = (d) => d.logement.enveloppe.porte_collection.porte.map((p) => p.donnee_entree);
const deperditions = (S) => compute(toEngine(S)).result.deperditions;

// ---------- constructeur
test('isolationFields : méthode « U saisi » pour mur, plancher bas, toiture', () => {
  assert.deepEqual(isolationFields({ type: '3', methode: 'u', u: 0.32 }, 'mur'), {
    enum_type_isolation_id: '3',
    enum_methode_saisie_u_id: '9',
    umur_saisi: 0.32
  });
  assert.equal(isolationFields({ type: '3', methode: 'u', u: '0.4' }, 'pb').upb_saisi, 0.4);
  assert.equal(isolationFields({ type: '3', methode: 'u', u: 0.2 }, 'ph').uph_saisi, 0.2);
});
test('buildDpe : mur à U saisi -> méthode 9 et U0 « non saisi car U saisi »', () => {
  const st = clone(maisonSynth);
  st.murs[0].isolation = { type: '3', methode: 'u', u: 0.32 };
  const m = murs(buildDpe(st));
  assert.equal(m[0].enum_methode_saisie_u_id, '9');
  assert.equal(m[0].umur_saisi, 0.32);
  assert.equal(m[0].enum_methode_saisie_u0_id, '5');
  assert.equal(m[1].enum_methode_saisie_u_id, '3'); // les autres murs sont inchangés
});
test('buildDpe : U0 saisi du mur', () => {
  const st = clone(maisonSynth);
  st.murs[0].u0 = 1.4;
  const m = murs(buildDpe(st))[0];
  assert.equal(m.enum_methode_saisie_u0_id, '3');
  assert.equal(m.umur0_saisi, 1.4);
});
test('buildDpe : porte à U saisi, ou valeur forfaitaire si absent / nul', () => {
  const st = clone(maisonSynth);
  assert.equal(portes(buildDpe(st))[0].enum_methode_saisie_uporte_id, '1');
  for (const u of ['', 0, undefined, null, 'abc']) {
    st.portes[0].u = u;
    assert.equal(portes(buildDpe(st))[0].enum_methode_saisie_uporte_id, '1', String(u));
  }
  st.portes[0].u = 1.6;
  const p = portes(buildDpe(st))[0];
  assert.equal(p.enum_methode_saisie_uporte_id, '2');
  assert.equal(p.uporte_saisi, 1.6);
});

// ---------- calcul
test('compute : un U de mur plus faible diminue les déperditions des murs, proportionnellement', () => {
  const calc = (u) => {
    const S = defaultState();
    S.mode = 'avance';
    S.murs.forEach((m) => {
      m.iso = { mode: 'u', type: 3, epaisseur: 6, resistance: 2, periode: 3, u };
    });
    return deperditions(S).deperdition_mur;
  };
  const a = calc(0.5),
    b = calc(1.0);
  assert.ok(a < b);
  assert.ok(Math.abs(b / a - 2) < 0.05, `${b / a}`);
});
test('compute : U de porte saisi modifie la déperdition des portes', () => {
  const calc = (u) => {
    const S = defaultState();
    S.portes[0].u = u;
    return deperditions(S).deperdition_porte;
  };
  assert.ok(calc(0.8) < calc(3) && calc(3) < calc('') && calc('') < calc(4)); // forfait « bois pleine » = 3,5 W/m²·K
  assert.ok(Math.abs(calc(1.6) / calc(0.8) - 2) < 0.05);
});
test('compute : U saisi du plancher bas et de la toiture', () => {
  const S = defaultState();
  S.mode = 'avance';
  S.pbs[0].iso = { mode: 'u', type: 3, epaisseur: 6, resistance: 2, periode: 3, u: 0.3 };
  S.phs[0].iso = { mode: 'u', type: 3, epaisseur: 6, resistance: 2, periode: 3, u: 0.2 };
  const d = compute(toEngine(S)).result.deperditions;
  assert.ok(d.deperdition_plancher_bas > 0 && d.deperdition_plancher_haut > 0);
  const S2 = clone(S);
  S2.phs[0].iso.u = 0.4;
  assert.ok(deperditions(S2).deperdition_plancher_haut > d.deperdition_plancher_haut);
});

// ---------- formulaire
test('isoOut : mode « U connu »', () => {
  assert.deepEqual(isoOut({ mode: 'u', type: 3, u: '0.35' }), { type: '3', methode: 'u', u: 0.35 });
  assert.equal(isoOut({ mode: 'u', type: 3, u: '' }).u, 0);
});
test('toEngine : U de la porte transmis, vide -> absent', () => {
  const s = SAMPLE();
  assert.equal(toEngine(s).portes[0].u, undefined);
  s.portes[0].u = '1.8';
  assert.equal(toEngine(s).portes[0].u, 1.8);
});
test('validate : U entre 0 et 6 W/m²·K pour les parois et les portes', () => {
  const s = SAMPLE();
  s.murs[0].iso.mode = 'u';
  for (const u of [0, -1, 7, '', 'x']) {
    s.murs[0].iso.u = u;
    assert.match(validate(s), /U de « Façade sud »/, String(u));
  }
  s.murs[0].iso.u = 0.4;
  assert.equal(validate(s), null);
  s.phs[0].iso.mode = 'u';
  s.phs[0].iso.u = 9;
  assert.match(validate(s), /toiture|Combles/i);
  s.phs[0].iso.u = 0.3;
  for (const u of [-1, 6.5, 'abc']) {
    s.portes[0].u = u;
    assert.match(validate(s), /porte/, String(u));
  }
  s.portes[0].u = '';
  assert.equal(validate(s), null);
  s.portes[0].u = 1.6;
  assert.equal(validate(s), null);
});
test('mode simple : les portes générées gardent U vide (valeur forfaitaire)', () => {
  assert.equal(applySimple({ ...defaultState() }).portes[0].u, '');
  assert.equal(toEngine(defaultState()).portes[0].u, undefined);
});

// ---------- sauvegarde
test('persistance : mode « U connu » et U de porte, aller-retour', () => {
  const s = defaultState();
  s.mode = 'avance';
  s.murs[0].iso = { mode: 'u', type: 4, epaisseur: 6, resistance: 2, periode: 3, u: 0.28 };
  s.portes[0].u = 1.7;
  const r = parseState(serialize(s));
  assert.deepEqual(r.murs[0].iso, s.murs[0].iso);
  assert.equal(r.portes[0].u, 1.7);
});
test('persistance : ancien fichier sans U -> valeurs par défaut', () => {
  const s = SAMPLE();
  for (const m of s.murs) delete m.iso.u;
  delete s.portes[0].u;
  const r = parseState(serialize(s));
  assert.equal(r.murs[0].iso.u, 0.5);
  assert.equal(r.portes[0].u, '');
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
  const erreurs = [];
  dom.window.addEventListener('error', (e) => erreurs.push(e.message));
  await attendre(500);
  const d = dom.window.document;
  return {
    dom,
    d,
    erreurs,
    ep: () => Number(/(\d+) kWh/.exec(d.querySelector('.final').textContent.replace(/\s+/g, ' '))[1]),
    stocke: () => JSON.parse(dom.window.localStorage.getItem('dpe-maison-v1')).etat,
    async clic(sel) {
      d.querySelector(sel).click();
      await attendre(500);
    },
    async saisir(id, v) {
      const el = d.getElementById(id);
      el.value = v;
      el.dispatchEvent(new dom.window.Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
      el.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
      await attendre(500);
    }
  };
}
test('interface (mode avancé) : mode « U connu » d’un mur et U de la porte', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  const ep0 = p.ep();
  await p.saisir('f-murs-0-iso-mode', 'u');
  assert.ok(p.d.getElementById('f-murs-0-iso-u'), 'champ U affiché');
  await p.saisir('f-murs-0-iso-u', '0.2');
  assert.notEqual(p.ep(), ep0);
  assert.equal(p.stocke().murs[0].iso.u, 0.2);
  await p.saisir('f-murs-0-iso-u', '');
  assert.match(p.d.getElementById('res').textContent, /U de « Façade sud »/);
  await p.saisir('f-murs-0-iso-u', '0.2');
  const ep1 = p.ep();
  await p.saisir('f-portes-0-u', '0.9');
  assert.notEqual(p.ep(), ep1);
  assert.equal(p.stocke().portes[0].u, 0.9);
  assert.deepEqual(p.erreurs, []);
});
