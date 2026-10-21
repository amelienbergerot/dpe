// Point d'entrée empaqueté pour le navigateur.
export { compute, summarize } from './compute.mjs';
export { dateLocale } from './horloge.mjs';
export { exporterXml } from './export_xml.mjs';
export { AIDES } from './aides.mjs';
export { buildDpe, periodeFromAnnee } from './builder.mjs';
export { zoneFromCode, ZONE_LABEL, DEPT_ZONE } from './zones.mjs';
export { getVersion } from '@open3cl/engine';
export { default as enums } from '@open3cl/engine/enums.js';
export { FAM, JOULE, EAU_EM, ECS_FAM, APPOINT_IDS, famCh, famEcs, ecsIdFor, SAMPLE, mkMur, lncCfg, isoOut, toEngine, validate } from './form.mjs';
export {
  STORAGE_KEY,
  serialize,
  parseState,
  saveToStorage,
  loadFromStorage,
  lireStockage,
  conserverCopie,
  lireCopie,
  supprimerCopie,
  exportFileName
} from './persist.mjs';
export { defaultState } from './form.mjs';
export {
  applySimple,
  geometrie,
  ventilationId,
  validateSimple,
  DEFAULT_SIMPLE,
  FACADES,
  ISO_MURS,
  ISO_TOITURE,
  ISO_PLANCHER,
  COMBLES,
  VITRAGES,
  VENTILATIONS,
  MITOYENNETES,
  MAX_FENETRES
} from './simple.mjs';
export { calculerFourchette, specsActives, valeursCandidates, nbCombinaisons, cheminValide, lire, MAX_COMBINAISONS } from './uncertainty.mjs';
export { nettoyerIncertitudes } from './persist.mjs';
export { JALONS, INTERDICTIONS_LOCATION, frise, echeancesLocation, locationInterdite, jalonA, statutJalon } from './reglementation.mjs';
export { altitudesPossibles } from './zones.mjs';
export { fenetresSuggerees } from './simple.mjs';
export { mkEcsExtra, MAX_ECS_EXTRA, MAX_INSTALLATIONS_CHAUFFAGE } from './form.mjs';
export { BOIS_PRINCIPAL, PAC_EAU, FAM_RELEVE } from './form.mjs';
export { CLIM_TYPES, climGenerateur } from './form.mjs';
export { VERANDA_ORIENTATIONS, cfgVeranda } from './form.mjs';
export { hauteurMur } from './form.mjs';
export { deperditionsParElement } from './deperditions.mjs';
export { construireMaison, emprise } from './maison3d.mjs';
export { projeter, VUES } from './maison3d.mjs';
export { aretesPont } from './maison3d.mjs';
export { incertitudesAuto, incertitudesEffectives, fourchetteCalibree } from './hypotheses.mjs';
export { mkInstallation } from './installations.mjs';
export { LIAISONS, MAX_PONTS, mkPont, typeAutre, choixAutre, pontsDepuisDpe } from './ponts.mjs';
export { appliquerAction, appliquerChangement, apresSuppression } from './actions.mjs';
