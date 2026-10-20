// Maison synthétique de référence partagée par les tests (ex-test_synth.mjs).
export const maisonSynth = {
  codePostal: '35000',
  altitude: 1,
  anneeConstruction: 1975,
  surfaceHabitable: 100,
  niveaux: 2,
  hsp: 2.5,
  murs: [
    {
      nom: 'Façade sud',
      orientation: 'sud',
      longueur: 10,
      hauteur: 5,
      materiau: '12',
      epaisseur: 20,
      doublage: '3',
      isolation: { type: '3', methode: 'epaisseur', epaisseur: 6 }
    },
    {
      nom: 'Façade nord',
      orientation: 'nord',
      longueur: 10,
      hauteur: 5,
      materiau: '12',
      epaisseur: 20,
      doublage: '3',
      isolation: { type: '3', methode: 'epaisseur', epaisseur: 6 }
    },
    {
      nom: 'Pignon est',
      orientation: 'est',
      longueur: 10,
      hauteur: 5,
      materiau: '12',
      epaisseur: 20,
      doublage: '3',
      isolation: { type: '3', methode: 'epaisseur', epaisseur: 6 }
    },
    {
      nom: 'Pignon ouest',
      orientation: 'ouest',
      longueur: 10,
      hauteur: 5,
      materiau: '12',
      epaisseur: 20,
      doublage: '3',
      isolation: { type: '3', methode: 'epaisseur', epaisseur: 6 }
    }
  ],
  planchersBas: [{ nom: 'Dalle sur terre-plein', adjacence: '5', surface: 50, perimetre: 40, type: '9', isolation: { methode: 'construction' } }],
  planchersHauts: [
    {
      nom: 'Combles perdus',
      adjacence: '11',
      cfgLnc: '2',
      surface: 50,
      surfaceAiu: 50,
      surfaceAue: 60,
      type: '2',
      isolation: { type: '3', methode: 'epaisseur', epaisseur: 20 }
    }
  ],
  baies: [
    {
      nom: 'Fenêtres sud',
      mur: 0,
      orientation: 'sud',
      largeur: 1.2,
      hauteur: 1.2,
      nombre: 4,
      vitrage: '2',
      menuiserie: '5',
      type: '4',
      fermeture: '4',
      pose: '2',
      gaz: '1',
      lame: 16
    },
    {
      nom: 'Fenêtres nord',
      mur: 1,
      orientation: 'nord',
      largeur: 1.2,
      hauteur: 1.2,
      nombre: 2,
      vitrage: '2',
      menuiserie: '5',
      type: '4',
      fermeture: '4',
      pose: '2',
      gaz: '1',
      lame: 16
    }
  ],
  portes: [{ nom: "Porte d'entrée", mur: 0, surface: 2, type: '1' }],
  ventilation: { type: '1' },
  chauffage: { generateur: 90, energie: 2, emission: 39, typeChauffage: 2, temperature: 3, regulation: 2, intermittence: 1, ecsMixte: true, generateurEcs: 50 },
  ecs: {}
};
