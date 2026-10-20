// T-0024 : climatisation (builder, formulaire, sauvegarde, interface).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE, climGenerateur, CLIM_TYPES } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const clims = (d) => d.logement.climatisation_collection.climatisation.map((c) => c.donnee_entree);
const avecClim = (clim) => {
  const S = defaultState();
  S.clim = { on: true, type: 'airair', periode: 3, surface: '', ...clim };
  return S;
};
const fr = (S) => compute(toEngine(S)).result.usages.refroidissement;

// ---------- constructeur
test('buildDpe : sans clim, pas de collection ; avec clim, système forfaitaire', () => {
  assert.equal(buildDpe(maisonSynth).logement.climatisation_collection, '');
  const st = clone(maisonSynth);
  st.clim = [
    { generateur: 3, periode: 3, surface: 60 },
    { generateur: 7, periode: 3, surface: 0 }
  ];
  const c = clims(buildDpe(st));
  assert.equal(c.length, 1, 'surface nulle ignorée');
  assert.deepEqual(
    [
      c[0].enum_type_generateur_fr_id,
      c[0].enum_periode_installation_fr_id,
      c[0].enum_type_energie_id,
      c[0].enum_methode_saisie_carac_sys_id,
      c[0].surface_clim
    ],
    ['3', '3', '1', '1', 60]
  );
});
test('compute : la climatisation ajoute une consommation de refroidissement, proportionnelle à la surface refroidie', () => {
  const calc = (surface) => {
    const st = clone(maisonSynth);
    st.clim = [{ generateur: 3, periode: 3, surface }];
    return compute(st).result.usages.refroidissement;
  };
  assert.equal(compute(clone(maisonSynth)).result.usages.refroidissement.ef ?? 0, 0);
  const a = calc(50),
    b = calc(100);
  assert.ok(a.ef > 0 && b.ef > a.ef);
  assert.ok(Math.abs(b.ef / a.ef - 2) < 0.05);
});
test('compute : une installation plus récente consomme moins (meilleur EER)', () => {
  const calc = (generateur, periode) => {
    const st = clone(maisonSynth);
    st.clim = [{ generateur, periode, surface: 100 }];
    return compute(st).result.usages.refroidissement.ef;
  };
  assert.ok(calc(1, 1) > calc(2, 2) && calc(2, 2) > calc(3, 3));
});

// ---------- formulaire
test('climGenerateur : identifiants moteur selon le type et la période', () => {
  assert.deepEqual(
    [1, 2, 3].map((p) => climGenerateur('airair', p)),
    [1, 2, 3]
  );
  assert.deepEqual(
    [1, 2, 3, 4].map((p) => climGenerateur('aireau', p)),
    [4, 5, 6, 7]
  );
  assert.equal(climGenerateur('airair', 9), 3);
  assert.equal(climGenerateur('aireau', 0), 4);
  assert.equal(CLIM_TYPES.length, 2);
});
test('toEngine : clim désactivée -> rien ; activée -> un système, surface par défaut = surface habitable', () => {
  assert.equal(toEngine(SAMPLE()).clim, undefined);
  const S = avecClim({});
  assert.deepEqual(toEngine(S).clim, [{ generateur: 3, periode: 3, surface: S.sh, energie: 1 }]);
  S.clim = { on: true, type: 'aireau', periode: 4, surface: '40' };
  assert.deepEqual(toEngine(S).clim, [{ generateur: 7, periode: 3, surface: 40, energie: 1 }]);
});
test('compute (formulaire) : la climatisation est prise en compte dans le résultat', () => {
  const sans = fr(defaultState());
  const avec = fr(avecClim({}));
  assert.ok((avec.ef ?? 0) > (sans.ef ?? 0));
});
test('validate : surface refroidie comprise entre 0 et la surface habitable', () => {
  const S = avecClim({});
  assert.equal(validate(S), null);
  for (const v of [0, -5, 500, 'abc']) {
    S.clim.surface = v;
    assert.match(validate(S), /Climatisation/, String(v));
  }
  S.clim.surface = 40;
  assert.equal(validate(S), null);
  S.clim.on = false;
  S.clim.surface = 999;
  assert.equal(validate(S), null);
});
test('mode simple : applySimple conserve la climatisation', () => {
  const S = { ...avecClim({ type: 'aireau', periode: 4 }) };
  assert.deepEqual(applySimple(S).clim, S.clim);
});

// ---------- sauvegarde
test('persistance : aller-retour, valeurs invalides corrigées, ancien fichier sans clim', () => {
  const s = avecClim({ type: 'aireau', periode: 4, surface: 55 });
  assert.deepEqual(parseState(serialize(s)).clim, s.clim);
  s.clim = { on: true, type: 'frigo', periode: 9, surface: 10 };
  assert.deepEqual(parseState(serialize(s)).clim, { on: true, type: 'airair', periode: 3, surface: 10 });
  const ancien = SAMPLE();
  delete ancien.clim;
  assert.deepEqual(parseState(serialize(ancien)).clim, { on: false, type: 'airair', periode: 3, surface: '' });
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
test('interface : climatisation dans « Préciser » (mode simple) et section dédiée (mode avancé)', async () => {
  const p = await ouvrir();
  assert.equal(p.d.getElementById('f-clim-type'), null);
  const ep0 = p.ep();
  await p.saisir('f-clim-on', null, true);
  assert.ok(p.d.getElementById('f-clim-type') && p.d.getElementById('f-clim-periode') && p.d.getElementById('f-clim-surface'));
  assert.equal(p.d.getElementById('f-clim-periode').options.length, 3);
  assert.ok(p.ep() >= ep0);
  await p.saisir('f-clim-type', 'aireau');
  assert.equal(p.d.getElementById('f-clim-periode').options.length, 4);
  await p.saisir('f-clim-periode', '4');
  assert.equal(p.stocke().clim.periode, 4);
  await p.saisir('f-clim-type', 'airair');
  assert.equal(p.stocke().clim.periode, 3, 'période ramenée à 3 pour une PAC air/air');
  await p.clic('[data-act="mode-avance"]');
  assert.match(p.d.getElementById('form').textContent, /Climatisation.*Pompe à chaleur air\/air/);
  assert.deepEqual(p.erreurs, []);
});
