// T-0007bis : générateurs complémentaires du chauffage — chauffage électrique de salle de bain, chaudière en relève d'une pompe à chaleur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, attendre } from './ui_helpers.mjs';
import { buildDpe } from '../src/builder.mjs';
import { defaultState, toEngine, validate, SAMPLE, JOULE } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { applySimple } from '../src/simple.mjs';
import { maisonSynth } from './fixture.mjs';

const clone = (o) => structuredClone(o);
const inst = (d) => d.logement.installation_chauffage_collection.installation_chauffage;
const gens = (d, i = 0) => inst(d)[i].generateur_chauffage_collection.generateur_chauffage.map((g) => g.donnee_entree);
const ems = (d, i = 0) => inst(d)[i].emetteur_chauffage_collection.emetteur_chauffage.map((e) => e.donnee_entree);
const ep = (S) => compute(toEngine(S)).result.energie.kwhEpM2;
const avance = () => {
  const S = defaultState();
  S.mode = 'avance';
  return S;
};
const poele = () => {
  const S = avance();
  S.ch[0] = { ...S.ch[0], fam: 'poele', modele: 42, ecsMixte: false, interm: 1 };
  return S;
};
const pac = () => {
  const S = avance();
  S.ch[0] = { ...S.ch[0], fam: 'pacae', modele: 7, ecsMixte: false };
  return S;
};

// ---------- constructeur
test('buildDpe : générateur secondaire sur son propre émetteur (lien 2), configuration imposée', () => {
  const st = clone(maisonSynth);
  st.chauffage.cfg = 4;
  st.chauffage.secondaires = [{ lien: 'new', generateur: 99, energie: 1, emission: 2, surface: 6 }];
  const d = buildDpe(st);
  assert.equal(inst(d)[0].donnee_entree.enum_cfg_installation_ch_id, '4');
  assert.deepEqual(
    gens(d).map((g) => g.enum_lien_generateur_emetteur_id),
    ['1', '2']
  );
  assert.deepEqual(
    ems(d).map((e) => e.enum_lien_generateur_emetteur_id),
    ['1', '2']
  );
  assert.equal(ems(d)[1].surface_chauffee, 6);
  assert.equal(ems(d)[1].enum_type_emission_distribution_id, '2');
  assert.equal(gens(d)[1].enum_type_generateur_ch_id, '99');
});
test('buildDpe : générateur en relève (lien « same ») = même émetteur, pas d’émetteur ajouté', () => {
  const st = clone(maisonSynth);
  st.chauffage.cfg = 8;
  st.chauffage.secondaires = [{ lien: 'same', generateur: 93, energie: 2 }];
  const d = buildDpe(st);
  assert.equal(gens(d).length, 2);
  assert.equal(ems(d).length, 1);
  assert.deepEqual(
    gens(d).map((g) => g.enum_lien_generateur_emetteur_id),
    ['1', '1']
  );
});
test('buildDpe : appoint + chauffage de salle de bain -> liens 2 et 3 ; appoint seul = configuration 3 inchangée', () => {
  const st = clone(maisonSynth);
  st.chauffage.appoint = { generateur: 34, energie: 4 };
  assert.equal(inst(buildDpe(st))[0].donnee_entree.enum_cfg_installation_ch_id, '3');
  assert.equal(gens(buildDpe(st)).length, 2);
  st.chauffage.cfg = 5;
  st.chauffage.secondaires = [{ lien: 'new', generateur: 98, energie: 1, emission: 1 }];
  const d = buildDpe(st);
  assert.deepEqual(
    gens(d).map((g) => g.enum_lien_generateur_emetteur_id),
    ['1', '2', '3']
  );
  assert.deepEqual(
    ems(d).map((e) => e.enum_lien_generateur_emetteur_id),
    ['1', '2', '3']
  );
});

// ---------- formulaire
test('toEngine : salle de bain électrique avec poêle principal -> configuration 4', () => {
  const S = poele();
  S.ch[0].sdb = { on: true, modele: 1, surface: 6 };
  const c = toEngine(S).chauffages[0];
  assert.equal(c.cfg, 4);
  assert.equal(c.secondaires.length, 1);
  assert.deepEqual(
    [c.secondaires[0].lien, c.secondaires[0].generateur, c.secondaires[0].emission, c.secondaires[0].surface],
    ['new', JOULE[1].g, JOULE[1].em, 6]
  );
});
test('toEngine : salle de bain électrique avec appoint bois -> configuration 5 ; sans bois, ignorée', () => {
  const S = avance();
  S.ch[0].sdb = { on: true, modele: 0, surface: 5 };
  assert.equal(toEngine(S).chauffages[0].secondaires, undefined); // chaudière gaz sans appoint bois
  S.ch[0].appoint.on = true;
  assert.equal(toEngine(S).chauffages[0].cfg, 5);
  assert.equal(toEngine(S).chauffages[0].secondaires.length, 1);
});
test('toEngine : chaudière en relève d’une PAC -> configuration 8 (9 avec appoint bois) ; ignorée si le chauffage n’est pas une PAC à eau', () => {
  const S = pac();
  S.ch[0].releve = { on: true, fam: 'fioul', modele: 79 };
  let c = toEngine(S).chauffages[0];
  assert.equal(c.cfg, 8);
  assert.deepEqual([c.secondaires[0].lien, c.secondaires[0].generateur, c.secondaires[0].energie], ['same', 79, 3]);
  S.ch[0].appoint.on = true;
  assert.equal(toEngine(S).chauffages[0].cfg, 9);
  const g = avance();
  g.ch[0].releve = { on: true, fam: 'gaz', modele: 93 };
  assert.equal(toEngine(g).chauffages[0].secondaires, undefined);
});
test('validate : surface de la salle de bain et chaudière de relève cohérentes', () => {
  const S = poele();
  S.ch[0].sdb = { on: true, modele: 1, surface: 0 };
  assert.match(validate(S), /salle de bain/);
  S.ch[0].sdb.surface = 500;
  assert.match(validate(S), /salle de bain/);
  S.ch[0].sdb.surface = 5;
  assert.equal(validate(S), null);
  const P = pac();
  P.ch[0].releve = { on: true, fam: 'gaz', modele: 4 }; // 4 = PAC, pas une chaudière gaz
  assert.match(validate(P), /relève/);
  P.ch[0].releve = { on: true, fam: 'gaz', modele: 93 };
  assert.equal(validate(P), null);
});
test('mode simple : applySimple désactive les générateurs complémentaires', () => {
  const S = poele();
  S.ch[0].sdb.on = true;
  S.ch[0].releve.on = true;
  const A = applySimple({ ...S, mode: 'simple' });
  assert.equal(A.ch[0].sdb.on, false);
  assert.equal(A.ch[0].releve.on, false);
});

// ---------- calcul
test('compute : salle de bain électrique ajoutée à un poêle -> calcul valide et consommation d’électricité en plus', () => {
  const sans = poele();
  const avec = poele();
  avec.ch[0].sdb = { on: true, modele: 1, surface: 6 };
  const a = compute(toEngine(sans)).result,
    b = compute(toEngine(avec)).result;
  assert.ok(Number.isFinite(b.energie.kwhEpM2) && b.energie.kwhEpM2 > 0);
  assert.ok(b.energie.kwhEf !== a.energie.kwhEf);
});
test('compute : PAC avec chaudière en relève -> calcul valide, résultat différent de la PAC seule', () => {
  const seule = pac();
  const hybride = pac();
  hybride.ch[0].releve = { on: true, fam: 'gaz', modele: 93 };
  const a = ep(seule),
    b = ep(hybride);
  assert.ok(Number.isFinite(b) && b > 0);
  assert.notEqual(a, b);
});

// ---------- sauvegarde
test('persistance : sdb et releve, aller-retour, valeurs invalides corrigées, ancien fichier', () => {
  const s = pac();
  s.ch[0].sdb = { on: true, modele: 2, surface: 7 };
  s.ch[0].releve = { on: true, fam: 'fioul', modele: 79 };
  const r = parseState(serialize(s));
  assert.deepEqual(r.ch[0].sdb, s.ch[0].sdb);
  assert.deepEqual(r.ch[0].releve, s.ch[0].releve);
  s.ch[0].releve = { on: true, fam: 'pacaa', modele: 1 };
  s.ch[0].sdb.modele = 99;
  const c = parseState(serialize(s)).ch[0];
  assert.deepEqual(c.releve, { on: true, fam: 'gaz', modele: 93 });
  assert.equal(c.sdb.modele, 1);
  const ancien = SAMPLE();
  delete ancien.ch[0].sdb;
  delete ancien.ch[0].releve;
  const a = parseState(serialize(ancien)).ch[0];
  assert.equal(a.sdb.on, false);
  assert.equal(a.releve.on, false);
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
test('interface (mode avancé) : relève d’une PAC et chauffage électrique de salle de bain', async () => {
  const p = await ouvrir();
  await p.clic('[data-act="mode-avance"]');
  assert.equal(p.d.getElementById('f-ch-0-releve-on'), null, 'pas de relève pour une chaudière gaz');
  assert.equal(p.d.getElementById('f-ch-0-sdb-on'), null, 'pas de salle de bain sans bois');
  await p.saisir('f-ch-0-appoint-on', null, true);
  assert.ok(p.d.getElementById('f-ch-0-sdb-on'), 'salle de bain proposée avec un appoint bois');
  await p.saisir('f-ch-0-sdb-on', null, true);
  assert.ok(p.d.getElementById('f-ch-0-sdb-surface'));
  assert.equal(p.stocke().ch[0].sdb.on, true);
  await p.saisir('f-ch-0-fam', 'pacae');
  assert.ok(p.d.getElementById('f-ch-0-releve-on'));
  const avant = p.ep();
  await p.saisir('f-ch-0-releve-on', null, true);
  assert.ok(p.d.getElementById('f-ch-0-releve-modele'));
  assert.notEqual(p.ep(), avant);
  await p.saisir('f-ch-0-releve-fam', 'fioul');
  assert.equal(p.stocke().ch[0].releve.fam, 'fioul');
  assert.ok(FAM_FIOUL_IDS.includes(p.stocke().ch[0].releve.modele));
  assert.deepEqual(p.erreurs, []);
});
const FAM_FIOUL_IDS = [75, 76, 77, 78, 79, 80, 81, 82, 83, 84];
