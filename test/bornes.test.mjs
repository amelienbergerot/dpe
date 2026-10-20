// T-0039 : bornes de validation et d'import (audit R-05).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE, defaultState, toEngine, validate, FAM } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
import { parseState, serialize } from '../src/persist.mjs';
import { construireMaison } from '../src/maison3d.mjs';
import { deperditionsParElement } from '../src/deperditions.mjs';

const avec = (f) => {
  const S = SAMPLE();
  f(S);
  return validate(S);
};

test('saisies de l’audit refusées : nombre de fenêtres négatif, surface 1e7, année 9999, gaz avec un modèle de PAC', () => {
  assert.match(
    avec((S) => {
      S.baies[0].nombre = -4;
    }),
    /nombre doit être un entier entre 1 et 100/
  );
  assert.match(
    avec((S) => {
      S.sh = 1e7;
    }),
    /surface habitable/
  );
  assert.match(
    avec((S) => {
      S.annee = 9999;
    }),
    /année de construction/
  );
  const pac = FAM.find((f) => f.k === 'pacae').ids[0];
  assert.match(
    avec((S) => {
      S.ch[0].modele = pac;
    }),
    /modèle ne correspond pas/
  );
});

test('valeurs limites acceptées', () => {
  assert.equal(
    avec((S) => {
      S.sh = 5;
      S.ch[0].surface = '';
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.sh = 5000;
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.annee = 1000;
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.annee = 2100;
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.niveaux = 10;
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.hsp = '';
    }),
    null
  );
  assert.equal(
    avec((S) => {
      S.baies[0].nombre = 100;
    }),
    null
  );
});

test('chaque borne refuse la valeur juste au-delà', () => {
  const cas = [
    [
      (S) => {
        S.sh = 4;
      },
      /surface habitable/
    ],
    [
      (S) => {
        S.sh = 5001;
      },
      /surface habitable/
    ],
    [
      (S) => {
        S.annee = 999;
      },
      /année|Indiquez/
    ],
    [
      (S) => {
        S.annee = 2101;
      },
      /année de construction/
    ],
    [
      (S) => {
        S.niveaux = 0;
      },
      /niveaux/
    ],
    [
      (S) => {
        S.niveaux = 11;
      },
      /niveaux/
    ],
    [
      (S) => {
        S.niveaux = 1.5;
      },
      /niveaux/
    ],
    [
      (S) => {
        S.hsp = 1.4;
      },
      /hauteur sous plafond/
    ],
    [
      (S) => {
        S.hsp = 6.1;
      },
      /hauteur sous plafond/
    ],
    [
      (S) => {
        S.murs[0].longueur = 201;
      },
      /longueur/
    ],
    [
      (S) => {
        S.murs[0].hauteur = 31;
      },
      /hauteur doit/
    ],
    [
      (S) => {
        S.baies[0].nombre = 101;
      },
      /nombre/
    ],
    [
      (S) => {
        S.baies[0].nombre = 2.5;
      },
      /nombre/
    ],
    [
      (S) => {
        S.baies[0].largeur = 11;
      },
      /largeur et hauteur/
    ],
    [
      (S) => {
        S.portes[0].nombre = 21;
      },
      /porte/
    ],
    [
      (S) => {
        S.portes[0].surface = 11;
      },
      /surface/
    ],
    [
      (S) => {
        S.pbs[0].surface = 5001;
      },
      /plancher/
    ],
    [
      (S) => {
        S.phs[0].surface = 5001;
      },
      /toiture/
    ],
    [
      (S) => {
        S.ch[0].fam = 'inconnu';
      },
      /type de chauffage inconnu/
    ],
    [
      (S) => {
        S.ch[0].appoint = { on: true, gen: 99999 };
      },
      /appoint/
    ],
    [
      (S) => {
        S.ecs.modele = 99999;
      },
      /Eau chaude/
    ],
    [
      (S) => {
        S.ecs.fam = 'inconnu';
      },
      /Eau chaude/
    ]
  ];
  for (const [f, re] of cas) assert.match(avec(f), re, String(f));
});

test('chauffage électrique : modèle = indice de la liste des émetteurs électriques', () => {
  assert.equal(
    avec((S) => {
      S.ch[0].fam = 'joule';
      S.ch[0].modele = 0;
    }),
    null
  );
  assert.match(
    avec((S) => {
      S.ch[0].fam = 'joule';
      S.ch[0].modele = 99;
    }),
    /modèle/
  );
});

test('import : modèle incohérent, appoint inconnu, nombre démesuré -> valeurs du modèle (jamais acceptés tels quels)', () => {
  const S = SAMPLE();
  S.ch[0].modele = FAM.find((f) => f.k === 'pacae').ids[0]; // incohérent avec « gaz »
  S.ch[0].appoint.gen = 123456;
  S.ecs.modele = 424242;
  S.sh = 1e12;
  S.baies[0].nombre = -4e9;
  const R = parseState(serialize(S));
  assert.equal(validate(R), null, validate(R));
  assert.equal(R.sh, SAMPLE().sh);
  assert.ok(FAM.find((f) => f.k === 'gaz').ids.includes(R.ch[0].modele));
});

test('import : un état hostile reste calculable ou refusé proprement', () => {
  const S = defaultState();
  S.simple.fenetres.sud = 1e9;
  const R = parseState(serialize(S));
  const err = validate(R);
  assert.ok(err === null || typeof err === 'string');
  if (err === null) assert.ok(Number.isFinite(compute(toEngine(R)).result.energie.kwhEpM2));
});

test('maquette 3D : un nombre de fenêtres démesuré ne bloque pas (plafond de dessin par groupe)', () => {
  const S = SAMPLE();
  S.baies[0].nombre = 100;
  const st = toEngine(S);
  const c = compute(st);
  const t0 = Date.now();
  const m = construireMaison(st, deperditionsParElement(c.dpe));
  assert.ok(Date.now() - t0 < 1000);
  assert.ok(m.faces.filter((f) => f.id === 'baie_vitree_0').length <= 60);
  const st2 = structuredClone(st);
  st2.baies[0].nombre = 5e8;
  const t1 = Date.now();
  construireMaison(st2, deperditionsParElement(c.dpe));
  assert.ok(Date.now() - t1 < 1000, 'nombre énorme : boucle bornée');
});
