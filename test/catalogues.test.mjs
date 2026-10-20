// T-0002 : les identifiants des catalogues du formulaire doivent exister dans enums.js du moteur et décrire le bon équipement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FAM, JOULE, EAU_EM, ECS_FAM, APPOINT_IDS, ecsIdFor } from '../src/form.mjs';
import { enums as E } from '../src/engine-entry.mjs';

// mot-clé attendu dans le libellé moteur de chaque famille de chauffage
const MOT_CH = {
  gaz: /^chaudière gaz/,
  fioul: /^chaudière fioul/,
  gpl: /^chaudière gpl/,
  buche: /^chaudière bois bûche/,
  granule: /^chaudière bois granulés/,
  plaq: /^chaudière bois plaquette/,
  charbon: /^chaudière charbon/,
  celec: /^chaudière électrique/,
  pacae: /^pac air\/eau/,
  pacee: /^pac eau\/eau/,
  pacgeo: /^pac géothermique/,
  pacaa: /^pac air\/air/,
  poele: /^(cuisinière|foyer fermé|poêle bûche|insert)/,
  poeleg: /^poêle à granulés/,
  reseau: /^réseau de chaleur/,
  pacglyc: /^pac eau glycolée\/eau/,
  airchaud: /^générateur à air chaud à combustion/,
  radgaz: /^radiateur à gaz indépendant/,
  bouilleurb: /^poêle à bois bouilleur bûche/,
  bouilleurg: /^poêle à bois bouilleur granulés/,
  poelef: /^poêle fioul ou gpl ou charbon/,
  poelegpl: /^poêle fioul ou gpl ou charbon/,
  poelec: /^poêle fioul ou gpl ou charbon/
};
const MOT_ECS = {
  ballon: /^ballon électrique/,
  instant: /^chauffe-eau électrique instantané/,
  cet: /^cet /,
  pacds: /^pac double service/,
  gazi: /^chauffe-eau gaz à production instantanée/,
  gaza: /^accumulateur gaz/,
  gpli: /^chauffe-eau gpl.*instantanée/,
  gpla: /^accumulateur gpl/
};

test('FAM : chaque famille a une règle de libellé de contrôle', () => {
  for (const f of FAM) if (f.ids) assert.ok(MOT_CH[f.k], `pas de règle pour ${f.k}`);
});

for (const f of FAM.filter((x) => x.ids)) {
  test(`chauffage « ${f.k} » : ids existants, bon équipement, énergie cohérente`, () => {
    assert.ok(E.type_energie[f.e], `énergie ${f.e} inconnue`);
    for (const id of f.ids) {
      const lib = E.type_generateur_ch[id];
      assert.ok(lib, `type_generateur_ch ${id} inconnu`);
      assert.match(lib, MOT_CH[f.k], `id ${id} « ${lib} » ne correspond pas à la famille ${f.k}`);
    }
  });
  if (f.off != null || f.ecs) {
    test(`chauffage « ${f.k} » : l’ECS mixte associée décrit la même chaudière`, () => {
      for (const id of f.ids) {
        const ecsId = ecsIdFor(f, id);
        assert.equal(E.type_generateur_ecs[ecsId], E.type_generateur_ch[id], `ch ${id} -> ecs ${ecsId}`);
      }
    });
  }
}

test('chauffage : un identifiant n’est partagé entre deux familles que si leur énergie diffère (poêle fioul / GPL / charbon : id 47)', () => {
  const vus = new Map();
  for (const f of FAM)
    for (const id of f.ids ?? []) {
      if (vus.has(id)) assert.notEqual(vus.get(id).e, f.e, `id ${id} dans ${vus.get(id).k} et ${f.k} avec la même énergie`);
      vus.set(id, f);
    }
});

test('JOULE : générateurs et émetteurs existants et cohérents', () => {
  for (const j of JOULE) {
    assert.ok(E.type_generateur_ch[j.g], `générateur ${j.g}`);
    assert.ok(E.type_emission_distribution[j.em], `émetteur ${j.em}`);
    assert.match(E.type_generateur_ch[j.g], /électrique|effet joule|rayonnant|bi-jonction/, `${j.l}`);
  }
});

test('EAU_EM : émetteurs basse (b) et haute (h) température existants et distincts', () => {
  for (const e of EAU_EM) {
    assert.ok(E.type_emission_distribution[e.b], `${e.l} b=${e.b}`);
    assert.ok(E.type_emission_distribution[e.h], `${e.l} h=${e.h}`);
    assert.notEqual(e.b, e.h);
    assert.ok([1, 2].includes(e.reg));
  }
});

test('APPOINT_IDS : poêles, foyers, inserts, cuisinières et poêles à granulés existants', () => {
  assert.equal(new Set(APPOINT_IDS).size, APPOINT_IDS.length);
  for (const id of APPOINT_IDS) assert.match(E.type_generateur_ch[id] ?? '', /^(cuisinière|foyer fermé|poêle|insert)/, `appoint ${id}`);
});

for (const f of ECS_FAM) {
  test(`ECS « ${f.k} » : ids existants, bon équipement, énergie et stockage cohérents`, () => {
    assert.ok(E.type_energie[f.e], `énergie ${f.e}`);
    assert.ok(E.type_stockage_ecs[f.stock], `stockage ${f.stock}`);
    for (const id of f.ids) {
      const lib = E.type_generateur_ecs[id];
      assert.ok(lib, `type_generateur_ecs ${id} inconnu`);
      assert.match(lib, MOT_ECS[f.k], `id ${id} « ${lib} » ne correspond pas à ${f.k}`);
    }
  });
}
