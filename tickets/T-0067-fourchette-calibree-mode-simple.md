# T-0067 — Mode simple : fourchette calibrée sur un gros échantillon ADEME

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** piste 3 de la liste du 2026-10-21 (« il faudrait récupérer un gros échantillon auprès de l'ADEME »)
- **Dépendances :** T-0063, T-0064

## Contexte / pourquoi
La fourchette automatique du mode simple (T-0063) contenait l'EP réel dans 55 à 60 % des cas alors que l'interface parlait de « 80 % des cas » (percentiles de candidats équiprobables, non calibrés).

## Critères d'acceptation
- Récupérer un gros échantillon de maisons de l'open data ADEME, sans recouvrement avec les échantillons déjà utilisés.
- Calibrer la fourchette pour viser 80 % de couverture, mesurée sur des maisons non utilisées pour l'ajuster ; contrôle indépendant sur l'échantillon hors calibration.
- L'interface affiche ce que l'intervalle garantit réellement ; tests ; documentation.

## Journal
- 2026-10-21 : récupération de 50 000 maisons, collecte (20 processus), analyse, module généré, interface, contrôle indépendant.

## Décisions / tests / problèmes
- **Données** : API publique data-fair de l'ADEME (`tools/fetch_ademe_gros.mjs`, pages de 1000 lignes toutes les 700 ms, champs utiles seulement, minimisation de `tools/minimiser_ademe.mjs`) ; lignes 7000 à 56999 de l'ordre aléatoire stable : aucun recouvrement avec la calibration (0-199), le hors calibration (1000-1999) ni l'échantillon étendu (2000-6999). 50 000 numéros distincts, 45 232 maisons convertibles. Fichier dans `refs/` (non versionné, 184 Mo).
- **Collecte** (`validation/calibrage_collecte.mjs`) : pour chaque maison, centre et fourchette structurelle dans cinq scénarios de réponses (aucune inconnue, murs, toiture, murs + toiture, trois inconnues).
- **Constat** (moitié de contrôle, 22 602 maisons, `validation/calibrage_analyse.mjs`) : fourchette structurelle = couverture 55 à 61 % (sous-estime surtout : 24 à 28 % des EP réels sont au-dessous). Quantiles du rapport EP ADEME / centre, par scénario : **80,2 à 80,8 % pour une largeur égale** (80 % du centre contre 81 %) ; tranches de consommation ou période ne gagnent rien d'utile (largeur 92 % pour une couverture par segment à peine plus homogène).
- **Choix** : le plus simple, des facteurs par nombre de réponses « je ne sais pas » (1, 2 ou 3), ajustés sur tout l'échantillon : bas / haut = 0,685 / 1,417 (1), 0,617 / 1,427 (2), 0,603 / 1,401 (3) (`src/calibrage.mjs`, **fichier généré**, `fourchetteCalibree` dans `src/hypotheses.mjs`). Non appliquée si l'utilisateur a marqué des champs incertains (≈) : la calibration ne couvre pas ce cas. S'applique aussi aux maisons récentes (la calibration inclut toutes les périodes).
- **Contrôle indépendant** (`npm run validate:hors-echantillon`, 893 maisons jamais utilisées) : la valeur ADEME est dans la fourchette pour **704/893 (79 %)** contre 54 % avant ; marge ±10 % : 780 (87 %), ±20 % : 837 (94 %) ; largeur médiane 80 %. Résultat publié mis à jour (`validation/ademe_hors_echantillon.json`), pied de page de l'appli lu au build.
- **Limites mesurées** : couverture inégale selon le segment du jeu de contrôle (avant 1948 71 %, fioul 71 %, 1948-1974 74 % ; surtout les maisons très mauvaises : étiquette G 39 % avec l'ancienne méthode) ; l'intervalle est large (± 40 % autour du centre pour trois inconnues) : c'est l'information réelle que contiennent les réponses « je ne sais pas ». Les scénarios avec toutes réponses connues (« informé ») ont eux aussi une incertitude de ±33 % pour 80 % (66 % de largeur) : l'interface ne l'affiche pas, à discuter.
- **Interface** : intervalle statistique en tête (dit sur combien de maisons ADEME et avec quelle couverture mesurée), étiquettes extrêmes, valeurs candidates d'isolation en second (étiquettes « équiprobables » conservées, étiquetées comme telles).
- Tests : `test/hypotheses.test.mjs` (nombre d'inconnues, absence si ≈ saisi / désactivée / mode avancé, bornes, couverture de contrôle proche de 80 %, interface).
- Régénération : `node tools/fetch_ademe_gros.mjs` puis `validation/calibrage_collecte.mjs` (shards) et `node validation/calibrage_analyse.mjs --module=src/calibrage.mjs`. À refaire quand le moteur change (les centres changent).
- Hors périmètre : recalibrage du résultat central (le biais suit l'étiquette : régression vers la moyenne) ; il altérerait la méthode 3CL, il n'est pas fait.
