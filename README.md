# Estimateur DPE Maison

Application web **autonome** (un seul fichier HTML, aucun serveur) qui estime le DPE d'une **maison individuelle** avec le moteur
[Open3CL](https://github.com/Open3CL/engine) (méthode 3CL-DPE 2021). Le calcul se fait dans le navigateur, la saisie reste dans le navigateur.

> **Estimation indicative, sans valeur légale.** Seul un DPE établi par un diagnostiqueur certifié, sur visite, est opposable.

## Ce que fait l'outil
- **Mode simple** (13 questions) : la maison est reconstituée avec des hypothèses courantes. Précision attendue : étiquette exacte une fois sur deux, à une étiquette près 9 fois sur 10 (EP à ±20 % environ), mesurée sur 646 DPE réels de l'ADEME hors échantillon.
- **Mode avancé** : murs, planchers, toitures, fenêtres, portes, ponts thermiques, chauffage (plusieurs installations, appoint bois, salle de bain électrique, relève de PAC), eau chaude (plusieurs productions), photovoltaïque, climatisation, véranda, U saisis. Précision : EP à ±10 % pour 93 des 102 DPE détaillés rejoués.
- **Champs incertains (≈)** : cocher plusieurs valeurs possibles ou un intervalle donne une fourchette de résultats, la probabilité de chaque étiquette et les champs qui pèsent le plus.
- **Évolutions réglementaires** : le même logement avec les coefficients de conversion de l'électricité 2,3 (avant 2026), 1,9 (2026) et 1,7 (2027), et son sort face aux interdictions de location (G 2025, F 2028, E 2034).
- **Sauvegarde** : enregistrement automatique dans le navigateur, export / import JSON, réinitialisation.

## Démarrage
Prérequis : Node.js ≥ 22.2.

    npm install
    npm run build        # -> dist/estimateur-dpe.html (à ouvrir dans un navigateur)
    npm test             # 427 tests (node:test + jsdom)
    npm run validate     # validation sur DPE réels (voir validation/README.md)
    npm run deploy       # tests + build + archive releases/estimateur-dpe-<version>-<date>.zip

Pour valider sur les DPE réels il faut les fixtures d'Open3CL (non versionnées) :
`git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine`.

## Déploiement
`npm run deploy` produit une archive contenant `estimateur-dpe/index.html`, `LISEZMOI.txt` et `SHA256SUMS.txt`.
Copier le dossier `estimateur-dpe/` dans le répertoire web du site. La page charge ses polices depuis Google Fonts (seul appel réseau).

## Organisation du dépôt
| Dossier / fichier | Rôle |
|---|---|
| `src/` | logique sans DOM : conversion formulaire → DPE (`builder`, `form`, `simple`), calcul (`compute`), incertitudes, réglementation, sauvegarde |
| `app/app.html` | interface (assemblée avec le moteur par `build_app.mjs`) |
| `test/` | tests unitaires, d'intégration et d'interface |
| `validation/` | validation sur DPE réels (XML Open3CL, open data ADEME), baselines versionnées |
| `dpe_reels/` | corpus de DPE réels (sources, licences et limites dans son README) |
| `tickets/` | backlog et historique du travail (voir `cadre.txt`) |
| `tools/` | outils de contrôle du moteur et d'archive de déploiement |
| `CLAUDE.md` | notes de continuité pour reprendre le projet |

## Sources et données
- Moteur : Open3CL (licence MIT).
- Corpus : open data ADEME « DPE Logements existants (depuis juillet 2021) » (Licence Ouverte 2.0) et XML de test d'Open3CL.
- Textes réglementaires : voir `src/reglementation.mjs` (sources citées, à revérifier sur Légifrance).
