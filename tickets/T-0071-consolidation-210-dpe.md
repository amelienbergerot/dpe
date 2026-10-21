# T-0071 — Consolidation : 210 DPE supplémentaires, contrôle indépendant et tables officielles

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« donne-moi d'autres DPE à télécharger pour consolider l'outil »)
- **Dépendances :** T-0064, T-0066, T-0069

## Contexte / pourquoi
Les 402 XML précédents avaient servi à diagnostiquer et corriger l'outil : ils ne sont plus un contrôle indépendant. Nouvelle liste de 210 DPE : 100 maisons tirées au sort (contrôle), 70 maisons à générateur de chauffage peu fréquent, 40 configurations aujourd'hui exclues du rejeu (`dpe_reels/xml_ademe/A_TELECHARGER_consolidation.txt`, `scratch_debug/liste_consolidation.mjs`).

## Critères d'acceptation
- Mesurer la précision sur le contrôle aléatoire ; analyser les écarts des autres groupes ; corriger ce qui est un défaut ; ne pas ajuster sur du bruit.

## Journal
- 2026-10-21 : rejeu (`scratch_debug/bilan_consolidation.mjs`), analyse des écarts, vérification des tables du moteur contre les tables officielles.

## Décisions / tests / problèmes
- **Contrôle aléatoire (100 maisons, 94 rejouables), variante C, avant correction** : ±5 % 53, ±10 % 82 (87 %), ±20 % 92, même étiquette 73, à une près 94, biais −2,4 %.
- **Défaut trouvé et corrigé (validation, pas application)** : des DPE renseignent une période d'isolation avec la méthode « isolation inconnue » (2) ou « année de construction » (8) ; la table forfaitaire est alors lue avec cette période. `dpeToState` l'ignorait (parois comptées non isolées : mur 1,90 au lieu de 0,50, plafond 2,50 au lieu de 0,25, plancher 2,00 au lieu de 0,30), d'où des écarts de +47 % ; il rend maintenant la réponse « isolé, année d'isolation connue » du formulaire (méthode 7), que l'utilisateur peut donner. Effet : 105 fixtures, A ±10 % 93 -> 94, B 99 -> 100, C 94 -> 95 ; 612 XML : C ±10 % 465/542 (86 %), D 481 (89 %) ; contrôle aléatoire C : ±10 % 83/94, ±20 % 93/94, étiquette exacte 74/94, à une étiquette près 94/94. Baselines et `validation/README.md` mis à jour.
- **Générateurs rares (47 rejouables sur 70)** : C ±10 % 37 (79 %). Exclus : générateurs génériques 10, chauffage collectif 6, chauffage complexe 5, ECS complexe 2, climatisation complexe 2, sans ECS 2. Les chaudières charbon : l'outil donne 0,53 de rendement de génération contre 0,77 à 0,79 dans les DPE, car le logiciel du diagnostiqueur applique les valeurs des chaudières « standard » (rpn = 84 + 2 log Pn, rpint = 80 + 3 log Pn, qp0 de 1 à 2 % de Pn) alors que la table officielle associe l'id 121 (charbon 1978-1994) à la ligne 31 (bois bûche, rpn = 47 + 6 log Pn). Le moteur applique la table officielle : divergence du logiciel d'origine, **non corrigée** (trois cas, pas de règle sûre pour les autres périodes).
- **Configurations exclues du rejeu** : deux générateurs dans une installation 12/14 à ±10 % (biais −4,3 %), deuxième installation à deux générateurs 7/9, climatisation 10/14 (un écart de −42 % lié aux ponts). Rien à corriger par défaut ; ces cas sont rejouables.
- **Écarts restants** (> 20 %) : ponts thermiques très différents (2676E2197019W 11 contre 87 W/K, 2695E2521003N 38 contre 86, 2684E0498494H 46 contre 0), une surface de baies doublée (2669E1621225R, 51 contre 104 W/K), rendement de distribution d'une PAC eau/eau (0,95 contre 0,91, 2635E2208179N). À surveiller sur le prochain jeu.
- **Tables officielles contre le moteur 1.9.0** (`tools/exporter_valeur_tables.py` : `valeur_tables.xlsx` du dépôt observatoire-dpe -> JSON ; `scratch_debug/diff_tables_moteur.mjs`) : les tables de l'enveloppe (U des murs, planchers, toitures, vitrages, menuiseries, masques, ponts thermiques, coefficients de réduction) sont **identiques** aux tables officielles DPE 2.7. Écarts : libellés et lignes ajoutés par DPE 2.7 (SEER, facteur de couverture solaire, intermittence, PAC « entre 2015 et 2026 », ballons à commande intelligente), débit de ventilation de l'aération par fenêtres (qvarep_conv 1,2 devient 0 en 2.7), contenus CO₂ de plusieurs réseaux de chaleur 2024 et table 2025 absente du moteur. Aucun défaut du moteur à signaler hors évolution de version (T-0031).
