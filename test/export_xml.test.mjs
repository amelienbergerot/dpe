// T-0068 : export XML au format des DPE de l'ADEME (estimation non officielle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { SAMPLE, defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { exporterXml, MENTION, normaliser } from '../src/export_xml.mjs';
import SCHEMA from '../src/schema_xml_ademe.json' with { type: 'json' };
import { JSDOM, attendre } from './ui_helpers.mjs';

set_bug_for_bug_compat();
const DATE = '2026-10-21';
const cas = [
  ['mode avancé', () => SAMPLE()],
  ['mode simple', () => defaultState()]
];
const exporter = (S) => {
  const { dpe, result } = compute(toEngine(S), { date: DATE });
  return { ...exporterXml(dpe, { date: DATE, codePostal: S.cp }), result };
};
const chemins = (o, p = 'dpe', out = new Set()) => {
  if (Array.isArray(o)) {
    o.forEach((x) => chemins(x, p, out));
    return out;
  }
  out.add(p);
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) chemins(v, `${p}.${k}`, out);
  return out;
};

for (const [nom, fabrique] of cas) {
  test(`export XML (${nom}) : bien formé, marqué ESTIMATION, uniquement des éléments connus des DPE réels, dans leur ordre`, () => {
    const { xml } = exporter(fabrique());
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(xml, /ESTIMATION NON OFFICIELLE/);
    const d = xmlParser.parse(xml).dpe;
    assert.equal(d.numero_dpe, MENTION);
    assert.equal(d.statut, MENTION);
    assert.equal(String(d.administratif.enum_version_id), SCHEMA.version);
    assert.equal(d.administratif.date_etablissement_dpe, DATE);
    assert.match(d.administratif.diagnostiqueur.version_logiciel, /estimation non officielle/);
    assert.equal(d.administratif.diagnostiqueur.usr_logiciel_id, undefined, 'aucune identité ni certification de diagnostiqueur inventée');
    for (const c of chemins(d)) assert.ok(c in SCHEMA.frequence, `élément inconnu des DPE réels : ${c}`);
    assert.doesNotMatch(xml, /donnee_utilisateur|NaN|undefined|Infinity/);
    // ordre des enfants conforme aux DPE réels
    const verifierOrdre = (o, c) => {
      if (Array.isArray(o)) return o.forEach((x) => verifierOrdre(x, c));
      if (!o || typeof o !== 'object') return;
      const ordre = SCHEMA.ordre[c] ?? [];
      const rangs = Object.keys(o)
        .filter((k) => !k.startsWith('@_'))
        .map((k) => ordre.indexOf(k))
        .filter((i) => i >= 0);
      assert.deepEqual(
        rangs,
        [...rangs].sort((a, b) => a - b),
        `ordre des éléments sous ${c}`
      );
      for (const [k, v] of Object.entries(o)) verifierOrdre(v, `${c}.${k}`);
    };
    verifierOrdre(d, 'dpe');
  });

  test(`export XML (${nom}) : relu par le moteur, il redonne exactement le même résultat`, () => {
    const { xml, result } = exporter(fabrique());
    const log = console.log;
    console.log = console.error = console.warn = () => {};
    let relu;
    try {
      relu = calcul_3cl(xmlParser.parse(xml).dpe);
    } finally {
      console.log = log;
    }
    assert.equal(relu.logement.sortie.ep_conso.ep_conso_5_usages_m2, result.energie.kwhEpM2_2026);
    assert.equal(relu.logement.sortie.ep_conso.classe_bilan_dpe, result.energie.classe2026);
  });
}

test('export XML : caractères spéciaux échappés, code postal repris, sections absentes annoncées', () => {
  const S = SAMPLE();
  S.murs[0].nom = 'Mur A & B <nord> "x"';
  const { xml, absents } = exporter(S);
  assert.match(xml, /Mur A &amp; B &lt;nord&gt; &quot;x&quot;/);
  const d = xmlParser.parse(xml).dpe;
  assert.equal(String(d.administratif.geolocalisation.adresses.adresse_bien.code_postal_brut), String(S.cp));
  for (const attendu of [
    'administratif.diagnostiqueur',
    'administratif.geolocalisation',
    'fiche_technique_collection',
    'descriptif_travaux.pack_travaux_collection'
  ])
    assert.ok(
      Object.keys(absents).some((c) => c.startsWith(attendu)) || attendu === 'administratif.geolocalisation',
      `section absente non annoncée : ${attendu}`
    );
  assert.ok(absents['administratif.diagnostiqueur'] > 0, 'identité et certification du diagnostiqueur non générées');
  assert.ok(Object.keys(absents).some((c) => c.startsWith('fiche_technique_collection')));
});

test('normaliser : retire blocs internes, valeurs absentes, convertit les booléens', () => {
  const o = normaliser(
    { logement: { caracteristique_generale: { surface_habitable_logement: 90, annee_construction: NaN, hsp: undefined }, donnee_utilisateur: { a: 1 } } },
    'dpe'
  );
  assert.deepEqual(o, { logement: { caracteristique_generale: { surface_habitable_logement: 90 } } });
  assert.equal(normaliser(true), 1);
  assert.equal(normaliser(false), 0);
});

const html = readFileSync('dist/estimateur-dpe.html', 'utf8');
test('interface : le bouton télécharge un XML marqué ESTIMATION et prévient qu’il n’est pas déposable', async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'http://localhost/',
    beforeParse(w) {
      w.structuredClone = structuredClone;
      w.__DPE_DATE__ = '2026-10-20';
    }
  });
  await attendre(500);
  const d = dom.window.document;
  let blob;
  dom.window.URL.createObjectURL = (b) => {
    blob = b;
    return 'blob:test';
  };
  dom.window.URL.revokeObjectURL = () => {};
  let nom;
  dom.window.HTMLAnchorElement.prototype.click = function () {
    nom = this.download;
  };
  d.getElementById('tb-xml').click();
  assert.equal(nom, 'estimation-dpe-2026-10-20.xml');
  assert.equal(blob.type, 'application/xml');
  const texte = await blob.text();
  assert.match(texte, /<numero_dpe>ESTIMATION<\/numero_dpe>/);
  assert.match(d.getElementById('tb-msg').textContent, /ne peut pas être déposé à l’observatoire/);
  assert.match(d.getElementById('tb-xml').title, /non officielle/);
});
