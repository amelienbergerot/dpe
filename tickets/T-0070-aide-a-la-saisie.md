# T-0070 — Aide à la saisie dans chaque section du formulaire

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** demande utilisateur du 2026-10-21 (« pour chaque bloc de saisie, ajoute une aide avec les infos, détails et procédures de saisie »)
- **Dépendances :** aucune

## Contexte / pourquoi
Les champs du formulaire ont des indications courtes ; l'utilisateur ne sait pas toujours où relever l'information (épaisseur d'isolant, année du générateur, type de ventilation…) ni dans quel ordre saisir.

## Critères d'acceptation
- Chaque section du formulaire (modes simple et avancé) a une aide repliable : à quoi elle sert, où trouver l'information, procédure de saisie pas à pas, points de vigilance.
- Les aides ouvertes le restent quand le formulaire est redessiné ; lisibles sur mobile et en thème sombre.
- Test : toute section a son aide ; les champs cités existent dans l'interface.

## Journal
- 2026-10-21 : textes (`src/aides.mjs`), rendu, tests, contrôle visuel Chrome (bureau, mobile sombre).

## Décisions / tests / problèmes
- **Contenu** : `src/aides.mjs` (texte brut, échappé au rendu) : 19 aides (niveau de détail ; mode avancé : logement, murs, plancher bas, toiture, fenêtres, portes, ponts, ventilation, chauffage, eau chaude, véranda, climatisation, photovoltaïque ; mode simple : logement, isolation, fenêtres et ventilation, chauffage et eau chaude, « Préciser »). Quatre rubriques : à quoi cela sert, où trouver l'information, comment saisir (étapes numérotées dans l'ordre des champs), à surveiller. Les affirmations sont limitées à ce que la méthode 3CL et l'outil font (définition de la surface habitable, classes d'altitude, plancher « non isolé » ≠ « inconnu », ventilation « après 2012 »…) ; aucun chiffre non sourcé.
- **Rendu** : `aide(id)` dans `app/app.html`, bloc `<details class="aide aide-champ">` en tête de chaque section ; l'état ouvert est mémorisé (`aidesOuvertes`, événement `toggle` écouté en capture) pour survivre aux redessins du formulaire (ajout ou suppression d'un mur, etc.). Style : variables du thème (clair, sombre) ; contrôle visuel dans Chrome : bureau 1280 px et mobile 390 px en thème sombre, aucun débordement horizontal.
- **Tests** (`test/aides.test.mjs`) : entrées complètes et sans balise, chaque section de chaque mode porte son aide (ordre d'affichage), aide du niveau de détail, mémorisation de l'état ouvert, intitulés de champs cités présents dans l'interface.
- **Entretien** : si un champ est renommé ou ajouté, mettre à jour l'aide de la section ; le test des intitulés cités détecte les renommages.
