# T-0068 — Export XML au format du modèle de données DPE de l'ADEME (estimation non officielle)

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« export xml conforme à ce que l'ADEME attend »), puis pointage du dépôt officiel du XSD
- **Dépendances :** T-0064

## Contexte / pourquoi
Pouvoir relire une estimation dans un autre outil (Open3CL, tableur, script) ou la comparer à un DPE réel, dans le format que l'observatoire de l'ADEME définit.

## Critères d'acceptation
- Un bouton exporte un XML conforme au XSD officiel pour tout ce que l'outil sait calculer, relisible par le moteur.
- Le fichier ne se fait pas passer pour un DPE officiel ; aucune donnée de diagnostiqueur ni identifiant de logiciel inventés.
- Tests (dont validation XSD) ; documentation des limites.

## Journal
- 2026-10-21 : première version déduite de 402 DPE réels (XSD introuvable) ; puis XSD officiel trouvé sur gitlab.com/observatoire-dpe/observatoire-dpe : export refait selon le schéma et validé par lxml.

## Décisions / tests / problèmes
- **Source du schéma** : dépôt public https://gitlab.com/observatoire-dpe/observatoire-dpe (licence ouverte 2.0), `modele_donnee/DPEv2.6.xsd` (V9.2.3, 2026-03-31) ; `tools/extraire_xsd.py` en tire `src/schema_dpe_xsd.json` (structure seule : 1 200 éléments, obligatoire / nillable / type de base). Le dépôt est cloné dans `refs/observatoire-dpe` (non versionné) ; la validation utilise lxml (`refs/venv`). Version cible 2.6 : celle des DPE établis aujourd'hui (la 2.7, publiée le 2026-10-16, est en transition, voir T-0031).
- **Constat sur les fichiers de l'observatoire** : ils ne valident pas contre le XSD (champs personnels retirés à la publication : propriétaire, diagnostiqueur…), mais les exemples officiels du dépôt (`*_v2.6_valid.xml`) valident : le validateur est donc fiable. `numero_dpe` et `statut` ne font pas partie du XML déposé (ajoutés par l'observatoire).
- **Export** (`src/export_xml.mjs`) : logement calculé, élagué aux éléments du modèle (blocs internes du moteur retirés), rangé dans l'ordre de déclaration, éléments obligatoires nillables émis `xsi:nil`, collections vides conservées seulement si le modèle les exige (`ets_collection`). Entrées que le modèle exige et que l'outil a toujours supposées, inscrites sans effet sur le calcul : `paroi_lourde` (règle d'inertie du moteur), `enduit_isolant_paroi_ancienne`, méthode de saisie des performances de vitrage et du Q4Pa = 1 (valeurs forfaitaires), masque proche 19 (absence), protection solaire hors fermeture 0, `rdim` 1, `ratio_besoin_ecs`. Références (`PT_n`, installations, générateurs) créées.
- **Ce qui manque et ne sera pas inventé** : identité du diagnostiqueur, identifiant de logiciel agréé (`usr_logiciel_id`), numéro de certification, propriétaire, consentement, commanditaire, adresse (BAN) ; coûts par énergie (`cout_ch`, `cout_ecs`, `cout_5_usages` : le moteur 1.9.0 ne les calcule pas) ; rapports du diagnostiqueur (descriptif simplifié, fiches techniques, justificatifs, gestes d'entretien, travaux). `exporterXml` renvoie la liste exacte (`obligatoiresAbsents`, 34 éléments) ; l'interface la résume. **Le fichier ne peut pas être déposé** à l'observatoire.
- **Validation** : contre `DPEv2.6.xsd`, les seules erreurs sont celles-là (test `test/export_xml.test.mjs`, ignoré si python / lxml / le dépôt de l'observatoire sont absents). Relu par `calcul_3cl` après `xmlParser`, le fichier redonne exactement le même EP et la même étiquette (151 et 206 kWh ep/m²/an pour les deux exemples).
- Tests : structure (éléments du modèle, ordre), relecture par le moteur, échappement, absents annoncés, `normaliser`, validation XSD, bouton.
- **Autres trouvailles du dépôt** (non traitées ici) : voir `tickets/T-0069` si ouvert, sinon le compte rendu de la session.
