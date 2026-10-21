// T-0068 : export XML au format du modèle de données DPE 2.6 de l'ADEME (estimation non officielle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { xmlParser, set_bug_for_bug_compat } from '@open3cl/engine/utils.js';
import { calcul_3cl } from '@open3cl/engine';
import { SAMPLE, defaultState, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { exporterXml, MENTION, normaliser } from '../src/export_xml.mjs';
import SCHEMA from '../src/schema_dpe_xsd.json' with { type: 'json' };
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
// vérifie récursivement que chaque élément du fichier est décrit par le modèle et rangé dans son ordre de déclaration
const verifier = (o, noeud, chemin) => {
  if (Array.isArray(o)) return o.forEach((x) => verifier(x, noeud, chemin));
  if (!o || typeof o !== 'object') return;
  assert.ok(noeud, `élément sans description dans le modèle : ${chemin}`);
  const declares = Object.keys(noeud.e);
  const rangs = Object.keys(o)
    .filter((k) => !k.startsWith('@_'))
    .map((k) => {
      assert.ok(declares.includes(k), `élément inconnu du modèle de l'ADEME : ${chemin}.${k}`);
      return declares.indexOf(k);
    });
  assert.deepEqual(
    rangs,
    [...rangs].sort((a, b) => a - b),
    `ordre des éléments sous ${chemin}`
  );
  for (const [k, v] of Object.entries(o)) if (!k.startsWith('@_') && typeof v === 'object') verifier(v, noeud.e[k].c, `${chemin}.${k}`);
};

for (const [nom, fabrique] of cas) {
  test(`export XML (${nom}) : bien formé, marqué ESTIMATION, uniquement des éléments du modèle de l'ADEME, dans l'ordre du schéma`, () => {
    const { xml } = exporter(fabrique());
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(xml, /ESTIMATION NON OFFICIELLE/);
    const d = xmlParser.parse(xml).dpe;
    assert.equal(d.numero_dpe, undefined, 'le numéro est attribué par l’observatoire au dépôt : absent du modèle');
    assert.match(d.administratif.reference_interne_projet, new RegExp(`^${MENTION}-${DATE}$`));
    assert.equal(String(d.administratif.enum_version_id), '2.6');
    assert.equal(d.administratif.date_etablissement_dpe, DATE);
    assert.match(d.administratif.diagnostiqueur.version_logiciel, /estimation non officielle/);
    assert.equal(d.administratif.diagnostiqueur.usr_logiciel_id, undefined, 'aucun identifiant de logiciel agréé ni identité de diagnostiqueur inventés');
    assert.equal(d.administratif.diagnostiqueur.numero_certification_diagnostiqueur, undefined);
    verifier(d, SCHEMA.racine, 'dpe');
    assert.doesNotMatch(xml, /donnee_utilisateur|NaN|undefined|Infinity/);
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

test('export XML : caractères spéciaux échappés, code postal repris, éléments obligatoires absents annoncés', () => {
  const S = SAMPLE();
  S.murs[0].nom = 'Mur A & B <nord> "x"';
  const { xml, obligatoiresAbsents } = exporter(S);
  assert.match(xml, /Mur A &amp; B &lt;nord&gt; &quot;x&quot;/);
  const d = xmlParser.parse(xml).dpe;
  assert.equal(String(d.administratif.geolocalisation.adresses.adresse_bien.code_postal_brut), String(S.cp));
  for (const attendu of [
    'dpe.administratif.diagnostiqueur.usr_logiciel_id',
    'dpe.administratif.nom_proprietaire',
    'dpe.administratif.diagnostiqueur.numero_certification_diagnostiqueur'
  ])
    assert.ok(obligatoiresAbsents.includes(attendu), `devrait être annoncé absent : ${attendu}`);
  // les entrées que l'outil suppose toujours sont inscrites : elles ne sont pas annoncées absentes
  assert.ok(
    !obligatoiresAbsents.some((c) => /paroi_lourde|\.rdim|q4pa_conv_id|tv_coef_masque_proche_id|enduit_isolant/.test(c)),
    obligatoiresAbsents.join(', ')
  );
  assert.ok(
    obligatoiresAbsents.every((c) => /administratif|sortie_par_energie|descriptif|fiche_technique|justificatif|geste_entretien|travaux/.test(c)),
    'seuls identité, coûts et rapports sont absents'
  );
});

test('normaliser : retire blocs internes et valeurs absentes, émet xsi:nil les obligatoires nillables, consigne les obligatoires absents', () => {
  const absents = [];
  const o = normaliser(
    { caracteristique_generale: { surface_habitable_logement: 90, annee_construction: NaN, hsp: undefined }, donnee_utilisateur: { a: 1 } },
    {
      e: {
        caracteristique_generale: {
          c: {
            e: {
              surface_habitable_logement: { r: 1, t: 'double' },
              annee_construction: { n: 1, r: 1, t: 'int' },
              hsp: { t: 'double' },
              enum_x: { r: 1, t: 'int' }
            }
          }
        }
      }
    },
    'racine',
    absents
  );
  assert.equal(o.caracteristique_generale.surface_habitable_logement, 90);
  assert.equal(typeof o.caracteristique_generale.annee_construction, 'symbol', 'obligatoire et nillable : xsi:nil');
  assert.equal('hsp' in o.caracteristique_generale, false);
  assert.equal('donnee_utilisateur' in o, false);
  assert.deepEqual(absents, ['racine.caracteristique_generale.enum_x']);
});

// Validation par le XSD officiel de l'ADEME : nécessite python + lxml (refs/venv) et le dépôt public de l'observatoire cloné dans refs/observatoire-dpe ;
// sinon le test est ignoré. Seules les erreurs attendues (identité, coûts par énergie, rapports) sont admises : tout le reste du logement doit être valide.
const python = ['refs/venv/Scripts/python.exe', 'refs/venv/bin/python'].find(existsSync);
const xsd = 'refs/observatoire-dpe/modele_donnee/DPEv2.6.xsd';
test(
  'export XML : valide au regard du XSD officiel DPE 2.6, hors identité, coûts et rapports',
  { skip: !python || !existsSync(xsd) ? 'python/lxml ou dépôt de l’observatoire absents' : false },
  () => {
    const dossier = mkdtempSync(join(tmpdir(), 'dpe-xsd-'));
    try {
      const fichiers = cas.map(([, fabrique], i) => {
        const f = join(dossier, `export${i}.xml`);
        writeFileSync(f, exporter(fabrique()).xml);
        return f;
      });
      const sortie = execFileSync(python, ['tools/valider_xsd.py', xsd, ...fichiers, '--json'], { encoding: 'utf8', maxBuffer: 1e7 });
      const erreurs = JSON.parse(sortie);
      const inattendues = erreurs.filter(
        (e) =>
          !(
            e.chemin === '/dpe' ||
            e.chemin.startsWith('/dpe/administratif') ||
            /sortie_par_energie\[\d+\]$/.test(e.chemin) ||
            /^\/dpe\/(descriptif|fiche_technique|justificatif)/.test(e.chemin)
          )
      );
      assert.deepEqual(
        inattendues.map((e) => `${e.chemin} : ${e.message.slice(0, 160)}`),
        []
      );
      assert.ok(erreurs.length > 0, 'les champs d’identité du diagnostiqueur manquent : le schéma doit les signaler');
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  }
);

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
  assert.match(texte, /ESTIMATION-2026-10-20/);
  assert.match(d.getElementById('tb-msg').textContent, /ne peut pas être déposé à l’observatoire/);
  assert.match(d.getElementById('tb-xml').title, /non officielle/);
});
