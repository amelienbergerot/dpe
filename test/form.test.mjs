import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAM, JOULE, EAU_EM, ECS_FAM, APPOINT_IDS, famCh, famEcs, ecsIdFor, SAMPLE, mkMur, lncCfg, isoOut, jn, toEngine, validate } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const sample = () => SAMPLE();
const chauffage = (over) => {
  const s = sample();
  Object.assign(s.ch[0], over);
  return s;
};

// ---------- catalogues
test('catalogues : clés uniques et champs obligatoires', () => {
  for (const [nom, liste] of [
    ['FAM', FAM],
    ['ECS_FAM', ECS_FAM]
  ]) {
    assert.equal(new Set(liste.map((f) => f.k)).size, liste.length, `${nom} : clés dupliquées`);
    for (const f of liste) assert.ok(f.nom && f.e, `${nom}.${f.k} incomplet`);
  }
  assert.ok(JOULE.length && EAU_EM.length && APPOINT_IDS.length);
});
test('famCh / famEcs : recherche par clé', () => {
  assert.equal(famCh('gaz').e, 2);
  assert.equal(famEcs('ballon').e, 1);
  assert.equal(famCh('inexistante'), undefined);
  assert.equal(famEcs('inexistante'), undefined);
});
test('ecsIdFor : décalage de famille, table explicite, ou aucun', () => {
  assert.equal(ecsIdFor(famCh('gaz'), 88), 48); // chaudière gaz : id - 40
  assert.equal(ecsIdFor(famCh('celec'), 106), 118);
  assert.equal(ecsIdFor(famCh('reseau'), 107), 72);
  assert.equal(ecsIdFor(famCh('pacae'), 4), null); // PAC : pas d'ECS mixte
  assert.equal(ecsIdFor(famCh('joule'), 98), null);
});

// ---------- mkMur / SAMPLE
test('mkMur : valeurs par défaut', () => {
  const m = mkMur('Mur 1', 'nord', 8, 5);
  assert.deepEqual([m.nom, m.orientation, m.longueur, m.hauteur, m.adjacence], ['Mur 1', 'nord', 8, 5, 1]);
  assert.equal(m.iso.mode, 'epaisseur');
});
test('SAMPLE : retourne un nouvel objet à chaque appel', () => {
  const a = SAMPLE();
  a.murs.pop();
  assert.equal(SAMPLE().murs.length, 4);
});

// ---------- lncCfg / isoOut / jn
test('lncCfg : isolé -> 4, non isolé ou absent -> 2', () => {
  assert.equal(lncCfg({ mode: 'epaisseur' }), '4');
  assert.equal(lncCfg({ mode: 'aucune' }), '2');
  assert.equal(lncCfg(undefined), '2');
});
test('isoOut : chaque mode de saisie', () => {
  assert.deepEqual(isoOut({ mode: 'aucune' }), { methode: 'aucune' });
  assert.deepEqual(isoOut({ mode: 'epaisseur', type: 3, epaisseur: '8' }), { type: '3', methode: 'epaisseur', epaisseur: 8 });
  assert.deepEqual(isoOut({ mode: 'resistance', type: 4, resistance: '2.5' }), { type: '4', methode: 'resistance', resistance: 2.5 });
  assert.deepEqual(isoOut({ mode: 'periode', type: 3, periode: 5 }), { type: '3', methode: 'periode', periode: '5' });
  assert.deepEqual(isoOut({ mode: 'inconnue' }), { type: '9', methode: 'inconnue' });
  assert.deepEqual(isoOut({ mode: 'construction' }), { type: '1', methode: 'construction' });
  assert.deepEqual(isoOut({ mode: 'n’importe quoi' }), { type: '1', methode: 'construction' });
});
test('isoOut : épaisseur vide -> 0 (pas NaN)', () => {
  assert.equal(isoOut({ mode: 'epaisseur', type: 3, epaisseur: '' }).epaisseur, 0);
});
test('jn : « oui » seulement', () => {
  assert.equal(jn('oui'), true);
  assert.equal(jn('non'), false);
  assert.equal(jn('inconnu'), false);
});

// ---------- toEngine
test('toEngine : conversion de l’exemple', () => {
  const st = toEngine(sample());
  assert.equal(st.codePostal, '35000');
  assert.equal(st.anneeConstruction, 1975);
  assert.equal(st.murs.length, 4);
  assert.equal(st.murs[0].adjacence, '1');
  assert.equal(st.murs[0].cfgLnc, '4');
  assert.ok(Math.abs(st.planchersHauts[0].surfaceAue - 57.5) < 1e-9); // combles perdus : Aue = 1,15 × surface
  assert.equal(st.baies[0].joints, true);
  assert.equal(st.portes[0].mur, 1);
  assert.equal(st.chauffages[0].generateur, 88);
  assert.equal(st.chauffages[0].ecsMixte, true);
  assert.equal(st.chauffages[0].generateurEcs, 48);
  assert.deepEqual(st.ecs, {}); // ECS mixte : pas d'installation séparée
});
test('toEngine : n’altère pas l’état du formulaire', () => {
  const s = sample();
  toEngine(s);
  assert.deepEqual(s, sample());
});
test('toEngine : rattachement plancher/toiture borné au nombre disponible', () => {
  const s = sample();
  s.murs[0].pb = 7;
  s.murs[0].ph = 9;
  const st = toEngine(s);
  assert.equal(st.murs[0].plancherBas, 0);
  assert.equal(st.murs[0].plancherHaut, 0);
});
test('toEngine : orientation d’une baie déduite de son mur', () => {
  assert.equal(toEngine(sample()).baies[1].orientation, 'nord');
});
test('toEngine : ECS séparée (hors mixte) -> générateur ECS propre', () => {
  const s = chauffage({ ecsMixte: false });
  const st = toEngine(s);
  assert.equal(st.chauffages[0].ecsMixte, undefined);
  assert.equal(st.ecs.generateur, 69);
  assert.equal(st.ecs.stockage, 3);
  assert.equal(st.ecs.volume, 200);
});
test('toEngine : chauffage Joule -> pas d’ECS mixte, émetteur du modèle choisi', () => {
  const st = toEngine(chauffage({ fam: 'joule', modele: 0, ecsMixte: true }));
  assert.equal(st.chauffages[0].ecsMixte, undefined);
  assert.equal(st.chauffages[0].generateur, 98);
  assert.equal(st.chauffages[0].emission, 1);
  assert.equal(st.chauffages[0].regulation, 2);
  assert.equal(toEngine(chauffage({ fam: 'joule', modele: 0, reg: false })).chauffages[0].regulation, 1);
});
test('toEngine : chaudière eau, basse ou haute température', () => {
  const basse = toEngine(chauffage({ emIdx: 0, haute: false })).chauffages[0];
  const haute = toEngine(chauffage({ emIdx: 0, haute: true })).chauffages[0];
  assert.equal(basse.emission, EAU_EM[0].b);
  assert.equal(haute.emission, EAU_EM[0].h);
  assert.equal(basse.temperature, 3);
  assert.equal(haute.temperature, 4);
});
test('toEngine : appoint bois bûches ou granulés', () => {
  const s = chauffage({ appoint: { on: true, gen: 34 } });
  assert.deepEqual(toEngine(s).chauffages[0].appoint, { generateur: 34, energie: 4, emission: 21, regulation: 2 });
  s.ch[0].appoint.gen = 45;
  assert.equal(toEngine(s).chauffages[0].appoint.energie, 5);
  assert.equal(toEngine(chauffage({ appoint: { on: false, gen: 34 } })).chauffages[0].appoint, undefined);
});
test('toEngine : plusieurs installations, ECS mixte seulement sur la première', () => {
  const s = sample();
  s.ch.push({ ...structuredClone(s.ch[0]), surface: 30 });
  const st = toEngine(s);
  assert.equal(st.chauffages.length, 2);
  assert.equal(st.chauffages[0].ecsMixte, true);
  assert.equal(st.chauffages[1].ecsMixte, undefined);
  assert.equal(st.chauffages[1].surface, 30);
});
test('toEngine : volume ECS seulement pour un ballon', () => {
  const s = chauffage({ ecsMixte: false });
  s.ecs = { fam: 'instant', modele: 117, volume: 150, pieces: true, hors: false };
  const st = toEngine(s);
  assert.equal(st.ecs.volume, 0);
  assert.equal(st.ecs.piecesNonContigues, true);
});
test('toEngine : toitures hors combles -> Aue = surface', () => {
  const s = sample();
  s.phs[0].adj = 1;
  assert.equal(toEngine(s).planchersHauts[0].surfaceAue, 50);
});

// ---------- chaque famille de générateurs produit un calcul valide
for (const f of FAM) {
  test(`famille chauffage « ${f.k} » : calcul de l’exemple sans erreur`, () => {
    const modele = f.ids ? f.ids[0] : 0;
    const { result } = compute(toEngine(chauffage({ fam: f.k, modele, ecsMixte: false })));
    assert.ok(Number.isFinite(result.energie.kwhEpM2) && result.energie.kwhEpM2 > 0, `EP/m² = ${result.energie.kwhEpM2}`);
    assert.match(result.energie.classe, /^[A-G]$/);
  });
}
for (const f of ECS_FAM) {
  test(`famille ECS « ${f.k} » : calcul de l’exemple sans erreur`, () => {
    const s = chauffage({ ecsMixte: false });
    s.ecs = { fam: f.k, modele: f.ids[0], volume: f.vol, pieces: false, hors: false };
    const { result } = compute(toEngine(s));
    assert.ok(Number.isFinite(result.energie.kwhEpM2) && result.energie.kwhEpM2 > 0);
  });
}
test('appoints : chaque identifiant de poêle/insert donne un calcul valide', () => {
  for (const g of APPOINT_IDS) {
    const { result } = compute(toEngine(chauffage({ appoint: { on: true, gen: g } })));
    assert.ok(Number.isFinite(result.energie.kwhEpM2), `appoint ${g}`);
  }
});

// ---------- non-régression chiffrée de l'exemple
test('exemple SAMPLE : étiquette C, 151 kWh EP/m², 32 kg CO₂/m² (référence moteur 1.9.0)', () => {
  const { result } = compute(toEngine(sample()));
  assert.equal(result.energie.classe, 'C');
  assert.equal(result.energie.kwhEpM2, 151);
  assert.equal(result.climat.kgCo2M2, 32);
});

// ---------- validate
test('validate : exemple valide', () => {
  assert.equal(validate(sample()), null);
});
test('validate : chaque règle', () => {
  const cas = [
    [(s) => (s.cp = '99999'), /Code postal/],
    [(s) => (s.cp = ''), /Code postal/],
    [(s) => (s.sh = ''), /surface habitable/],
    [(s) => (s.sh = 0), /surface habitable/],
    [(s) => (s.annee = 0), /année/],
    [(s) => (s.murs = []), /au moins un mur/],
    [(s) => (s.pbs = []), /au moins un mur/],
    [(s) => (s.phs = []), /au moins un mur/],
    [(s) => (s.murs[1].longueur = 0), /Façade nord/],
    [(s) => (s.murs[0].hauteur = ''), /Façade sud/],
    [(s) => (s.pbs[0].surface = 0), /Dalle/],
    [(s) => (s.phs[0].surface = -3), /Combles/],
    [(s) => (s.baies[2].largeur = 0), /Fenêtre est/]
  ];
  for (const [mutation, motif] of cas) {
    const s = sample();
    mutation(s);
    assert.match(validate(s), motif);
  }
});

test('enduit isolant sur mur ancien : transmis au moteur et diminue les déperditions des murs de pierre', () => {
  const s = sample();
  s.annee = 1900;
  s.murs.forEach((m) => {
    m.materiau = 3;
    m.epaisseur = 50;
    m.iso = { mode: 'aucune', type: 3, epaisseur: 6, resistance: 2, periode: 3 };
  });
  assert.ok(toEngine(s).murs.every((m) => m.enduit === false));
  const sans = compute(toEngine(s)).result.deperditions.deperdition_mur;
  s.murs.forEach((m) => {
    m.enduit = true;
  });
  assert.ok(toEngine(s).murs.every((m) => m.enduit === true));
  const avec = compute(toEngine(s)).result.deperditions.deperdition_mur;
  assert.ok(avec < sans * 0.6, `${avec} < ${sans} × 0,6`);
});
