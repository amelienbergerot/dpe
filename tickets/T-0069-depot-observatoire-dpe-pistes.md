# T-0069 — Dépôt officiel observatoire-dpe : pistes exploitables

- **Statut :** IDEA
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« jette un œil pour voir s'il y a d'autres choses intéressantes »)
- **Dépendances :** T-0068, T-0031

## Contexte / pourquoi
Le dépôt public https://gitlab.com/observatoire-dpe/observatoire-dpe (licence ouverte 2.0, CSTB / ADEME ; cloné dans `refs/observatoire-dpe`, non versionné) contient les XSD, les énumérations, les tables de valeurs, le service de contrôle de cohérence de l'observatoire, des exemples XML valides et la documentation de l'open data. Inventaire et pistes ci-dessous.

## Critères d'acceptation
- Chaque piste retenue devient son propre ticket ; ce ticket sert de mémoire de l'inventaire.

## Journal
- 2026-10-21 : inventaire ; export XML (T-0068) réalisé.

## Décisions / tests / problèmes
- **XSD DPE 2.2 à 2.7, audit réglementaire 2.0 à 2.6** (`modele_donnee/*.xsd`) : utilisés pour T-0068 (DPE 2.6). L'audit réglementaire (rénovation d'ampleur) a son propre XSD : piste produit éventuelle.
- **`versions.yml` et `CHANGELOG.md`** : DPE 2.7 / audit 2.6 publiés le **2026-10-16** (« intégration EPBD et nouvelles technologies », PEF électricité 1,7), avec période de transition ; ajoute `production_enr` et `mention_a0` obligatoires dans `sortie`, `flexibilite_reseau`, `chauffage_duree_vie_restante`, `clim_duree_vie_restante` (EPBD), RCEG, PAC hybride (saisie de couverture), commande intelligente des ballons électriques. C'est le périmètre exact de **T-0031** ; ces champs de sortie ne sont calculés que par un moteur plus récent que 1.9.0.
- **Énumérations** (`enums.json`, comparées à celles du moteur 1.9.0 par `scratch_debug/enums_2_7.mjs`) : 8 énumérations modifiées, 54 entrées ; 14 identifiants de nos catalogues de générateurs changent de libellé (PAC « après 2017 » devient « entre 2017 et 2026 » avec de nouveaux identifiants à partir de 2027 ; chaudière bois granulés 74 devient « 2020-2024 » ; ballons électriques « sans commande intelligente »). À reprendre lors du passage au moteur DPE 2.7 : libellés de l'interface et choix par défaut des générateurs récents.
- **Seuils officiels de « qualité d'isolation »** (`documentation_open_data/img/tableau_qualite_isolation*.png` : murs 0,65 / 0,45 / 0,3 ; combles perdus 0,3 / 0,2 / 0,15 ; planchers bas 0,65 / 0,45 / 0,25 ; menuiseries 3 / 2,2 / 1,6 ; Ubât 0,45 / 0,65 / 0,85) : les réponses du mode simple donnent des U discrets (`scratch_debug/bandes_qualite.mjs`) : murs « moins de 10 cm » 0,53 (moyenne), « plus de 10 cm » 0,29 (très bonne) : la bande « bonne » (0,30 à 0,45) n'est atteignable par aucune réponse ; toiture « 10 cm » 0,30 (déjà « insuffisante »), la bande « moyenne » inaccessible ; plancher isolé 0,42. La conversion qualité ADEME -> réponses de `validation/ademe.mjs` est donc approximative et le mode simple a des réponses trop grossières (3 niveaux contre 4 bandes) : **piste** : affiner les réponses (par exemple murs : aucune / moins de 6 cm / 6 à 12 cm / plus de 12 cm) et fonder la conversion sur les bandes exactes ; effet attendu sur la précision du mode simple, à mesurer sur les 50 000 maisons déjà collectées.
- **Service de contrôle de cohérence** (`svc_controle_coherence`, Python : Flask, lxml, pandas ; douze contrôles métier du logement décrits dans `docs/controles_logement_logique_robustesse.md`) : peut tourner hors ligne sur un XML. **Piste** : l'appliquer à nos exports et aux rejeux (vérification indépendante du builder et du moteur), à évaluer ; dépendances Python à installer dans `refs/venv`.
- **Exemples officiels** (`modele_donnee/exemples_metier/*valid*.xml`) : valides au XSD (utilisés pour valider le validateur) ; cas maison (`cas_test_maison_1_*`) en configuration complexe (chauffage et ECS hors périmètre du formulaire) : non rejouables ; utiles comme gabarits de DPE valides.
- **`documentation_open_data_ademe.md`** (52 Ko) : définition des champs de l'open data, doublons (à lire pour affiner les filtres d'échantillon : DPE remplacés, historisation), relations entre tables.
- **Différences moteur Tribu / observatoire** (`difference_enum_tribu_observatoire.md`) et scripts de comparaison de modèles (`scripts/compare_modele_donnee`) : outillage pour suivre les évolutions de la méthode.
- **Licence** : licence ouverte 2.0 (réutilisation libre, y compris commerciale, avec mention de la source) : la source est citée dans `README.md`.
