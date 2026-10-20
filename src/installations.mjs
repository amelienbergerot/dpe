// Installation de chauffage supplémentaire (autre partie de la maison) : valeurs par défaut, partagées par le mode avancé (bouton « Ajouter une installation »)
// et le mode simple (« une partie de la maison est chauffée par une autre installation »).
export const mkInstallation = () => ({
  fam: 'joule',
  modele: 0,
  surface: '',
  emIdx: 0,
  haute: false,
  reg: true,
  interm: 1,
  per: 3,
  puissance: '',
  scop: '',
  ventouse: false,
  hors: false,
  appoint: { on: false, gen: 34 },
  sdb: { on: false, modele: 1, surface: 5 },
  releve: { on: false, fam: 'gaz', modele: 93 },
  ecsMixte: false
});
