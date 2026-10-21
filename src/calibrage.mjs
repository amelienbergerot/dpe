// Fourchette calibrée du mode simple (T-0067) : fichier GÉNÉRÉ par `node validation/calibrage_analyse.mjs --module=src/calibrage.mjs`, ne pas modifier à la main.
// Facteurs bas / haut appliqués au résultat central : quantiles 10 % et 90 % du rapport (EP de l'ADEME / résultat de l'outil)
// sur 45232 maisons de l'open data ADEME (DPE 3CL 2021 de 2026), selon le nombre de réponses d'isolation « je ne sais pas » (1, 2 ou 3).
export const COUVERTURE_VISEE = 0.8;
export const MAISONS_CALIBRAGE = 45232;
export const COUVERTURE_CONTROLE = { 1: 0.803, 2: 0.801, 3: 0.802 }; // mesurée sur la moitié des maisons non utilisée pour ajuster
export const FACTEURS = {
  1: {
    bas: 0.685,
    haut: 1.417,
    n: 90464
  },
  2: {
    bas: 0.617,
    haut: 1.427,
    n: 45232
  },
  3: {
    bas: 0.603,
    haut: 1.401,
    n: 45232
  }
};
