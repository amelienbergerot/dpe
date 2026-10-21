# T-0068 — Export XML au format des DPE de l'ADEME (estimation non officielle)

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« export xml conforme à ce que l'ADEME attend »)
- **Dépendances :** T-0064

## Contexte / pourquoi
Pouvoir relire une estimation dans un autre outil (Open3CL, tableur, script) ou la comparer à un DPE réel, dans le format que l'observatoire de l'ADEME publie.

## Critères d'acceptation
- Un bouton exporte un XML dans la structure des DPE de l'ADEME (version 2.6), relisible par le moteur.
- Le fichier ne se fait pas passer pour un DPE officiel et le dit ; aucune donnée de diagnostiqueur n'est inventée.
- Tests ; documentation des limites.

## Journal
- 2026-10-21 : relevé de structure sur 402 DPE réels, module d'export, bouton, tests.

## Décisions / tests / problèmes
- **Pas de XSD** : le schéma officiel n'est pas publié en accès libre (recherche web : rien ; l'observatoire est derrière un défi anti-bot, non contourné). Le format est donc **déduit** de 402 DPE réels de maisons en version 2.6 : `tools/generer_schema_xml.mjs` -> `src/schema_xml_ademe.json` (chemins connus, fréquence, ordre des éléments enfants ; noms d'éléments seulement). Conformité à un XSD **non garantie, non vérifiable ici**.
- **Contenu de l'export** (`src/export_xml.mjs`) : le `logement` calculé (caractéristiques, enveloppe, ventilation, installations, sorties), élagué aux éléments connus des DPE réels (les blocs internes `donnee_utilisateur` du moteur en sont retirés), ordonné comme dans les fichiers réels ; `administratif` minimal (version 2.6, date, modèle 1, logiciel « Estimateur DPE Maison … (estimation non officielle, sans valeur légale) », moteur, code postal) ; collections vides que les DPE réels portent toujours (`ets_collection`…) ; références (`PT_n`, installations, générateurs) créées.
- **Garde-fous** : `numero_dpe` et `statut` valent `ESTIMATION`, commentaire XML « ESTIMATION NON OFFICIELLE », aucun identifiant ni certification de diagnostiqueur, aucune adresse. Sections des DPE réels **non générées** (annoncées à l'utilisateur et listées par `elementsManquants`) : diagnostiqueur, géolocalisation, fiches techniques et justificatifs, descriptifs, gestes d'entretien, packs de travaux, plusieurs valeurs de table (`tv_uw_id`, `rdim`, `paroi_lourde`, coûts par énergie…). **Le fichier ne peut pas être déposé à l'observatoire** (dépôt réservé aux diagnostiqueurs certifiés, avec logiciel agréé).
- **Vérification de fond** : un XML exporté, relu par `calcul_3cl` après `xmlParser`, redonne **exactement** le même EP et la même étiquette (mode avancé 151, mode simple 206 kWh ep/m²/an) : le fichier contient bien toutes les entrées du calcul, dans la forme que le moteur lit pour de vrais DPE.
- Tests : `test/export_xml.test.mjs` (bien formé, marque ESTIMATION, aucun élément inconnu des DPE réels, ordre des enfants, relecture par le moteur, échappement, sections absentes annoncées, bouton).
- Régénérer le schéma si de nouveaux DPE réels sont ajoutés ou si l'ADEME change de version : `node tools/generer_schema_xml.mjs` (nécessite les XML locaux).
