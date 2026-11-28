# Estimateur DPE Maison

Application web **autonome** (un seul fichier HTML, aucun serveur) qui estime le DPE d'une **maison individuelle** avec le moteur
[Open3CL](https://github.com/Open3CL/engine) (méthode 3CL-DPE 2021). Le calcul se fait dans le navigateur, la saisie reste dans le navigateur.

> **Estimation indicative, sans valeur légale.** Seul un DPE établi par un diagnostiqueur certifié, sur visite, est opposable.

## Ce que fait l'outil
- **Mode simple** (13 questions) : la maison est reconstituée avec des hypothèses courantes. Précision : étiquette exacte une fois sur deux, à une étiquette près 9 fois sur 10 (EP à ±20 % environ), mesurée sur des DPE réels de l'ADEME hors échantillon (chiffres et protocole : `validation/README.md` ; ils sont aussi affichés au pied de l'application).
- **Mode avancé** : murs, planchers, toitures, fenêtres, portes, ponts thermiques, chauffage (plusieurs installations, appoint bois, salle de bain électrique, relève de PAC), eau chaude (plusieurs productions), photovoltaïque, climatisation, véranda, U saisis. Précision mesurée sur les DPE détaillés d'Open3CL rejoués avec les seules entrées que le formulaire accepte (variante C de `validation/README.md`, affichée au pied de l'application).
- **Champs incertains (≈)** : cocher plusieurs valeurs possibles ou un intervalle donne une fourchette de résultats, la probabilité de chaque étiquette et les champs qui pèsent le plus.
- **Évolutions réglementaires** : le même logement avec les coefficients de conversion de l'électricité 2,3 (avant 2026), 1,9 (2026) et 1,7 (2027), et son sort face aux interdictions de location (G 2025, F 2028, E 2034).
- **Sauvegarde** : enregistrement automatique dans le navigateur, export / import JSON, réinitialisation.

## Démarrage
Prérequis : Node.js, version minimale indiquée par `engines` dans `package.json` (le moteur Open3CL demande une version plus récente que celle testée : avertissement `EBADENGINE` sans conséquence ici).

    npm install
    npm run build        # -> dist/estimateur-dpe.html (à ouvrir dans un navigateur)
    npm test             # tests unitaires et d'interface (node:test + jsdom)
    npm run validate     # validation sur DPE réels (voir validation/README.md)
    npm run validate:hors-echantillon   # rejeu de 1000 maisons ADEME hors calibration, par numéros (réseau)
    npm run deploy       # tests + build + archive releases/estimateur-dpe-<version>-<date>.zip

Pour valider sur les DPE réels il faut les fixtures d'Open3CL (non versionnées) :
`git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine`.

## Déploiement
`npm run deploy` produit une archive contenant `estimateur-dpe/index.html`, `LISEZMOI.txt` (dont les en-têtes HTTP recommandés), `LICENCES-POLICES.txt` et `SHA256SUMS.txt`.
Copier le dossier `estimateur-dpe/` dans le répertoire web du site. La page ne fait aucune requête externe (polices intégrées) et déclare une politique de sécurité de contenu.

En production (https://bergerot.me/dpe/), le déploiement est automatique (`.github/workflows/deploy.yml`) :
1. monter `version` dans `package.json`, fusionner, puis `git tag v<version> && git push origin v<version>` ;
2. la CI tourne, puis le déploiement attend l'approbation dans l'onglet Actions (environnement `production`) ;
3. envoi SFTP de `index.html` et de `tools/ovh.htaccess` (en-têtes HTTP), l'ancienne page gardée en `index.html.prev` ; le job relit `index.html` par SFTP et vérifie qu'il est celui construit. Le site filtre les IP hors de France : depuis le runner GitHub, la page répond en général 403 (simple avertissement) ; la vérifier ensuite depuis la France.

Retour arrière : `gh workflow run deploy.yml --ref v<version précédente>`. Hôte, utilisateur et clé d'hôte sont des variables de l'environnement `production`, le mot de passe SFTP son secret.

## Organisation du dépôt
| Dossier / fichier | Rôle |
|---|---|
| `src/` | logique sans DOM : conversion formulaire → DPE (`builder`, `form`, `simple`, `actions`), calcul (`compute`, `horloge`), déperditions et maquette 3D (`deperditions`, `maison3d`), incertitudes, réglementation, sauvegarde |
| `app/app.html` | interface (assemblée avec le moteur par `build_app.mjs`) |
| `test/` | tests unitaires, d'intégration et d'interface |
| `validation/` | validation sur DPE réels (XML Open3CL, open data ADEME), baselines versionnées |
| `dpe_reels/` | corpus de DPE réels (sources, licences et limites dans son README) |
| `docs/agents/` | conventions des tickets : issues GitHub dans le [Project dpe](https://github.com/users/amelienbergerot/projects/2) (voir `cadre.txt`) |
| `tools/` | outils : contrôle du moteur, archive de déploiement, données ADEME, polices |
| `audit/` | rapport d'audit technique (chaque recommandation a un ticket) |
| `CLAUDE.md` | notes de continuité pour reprendre le projet |

## Licence
Code sous licence MIT (`LICENSE`). Les polices intégrées gardent la leur (SIL OFL 1.1, `app/fonts/LICENCES.txt`), les données leur source (ci-dessous et `dpe_reels/README.md`).

## Sources et données
- Moteur : Open3CL (licence MIT).
- Corpus : open data ADEME « DPE Logements existants (depuis juillet 2021) » (Licence Ouverte 2.0) et XML de test d'Open3CL.
- Textes réglementaires : voir `src/reglementation.mjs` (sources citées, à revérifier sur Légifrance).
- Modèle de données XML : XSD de l'observatoire DPE (dépôt public `observatoire-dpe/observatoire-dpe` sur GitLab, Licence Ouverte 2.0, source CSTB / ADEME). `src/schema_dpe_xsd.json` n'en contient que la structure (noms d'éléments, obligatoire ou non, nillable) ; il sert à l'export XML (« estimation non officielle », non déposable à l'observatoire). Validation avec `python tools/valider_xsd.py` (lxml requis).
