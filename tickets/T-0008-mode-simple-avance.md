# T-0008 — Mode simple et mode avancé du formulaire

- **Statut :** TODO
- **Priorité :** P1
- **Dépendances :** aucune (précède T-0009)

## Contexte / pourquoi
Pitch : un mode « simple » (peu de questions, valeurs par défaut sensées déduites de l'année de construction, de la zone, etc.) et un mode « avancé » exposant tous les détails du moteur pour affiner. Le formulaire actuel mélange les deux.

## Approche envisagée
Classer chaque champ de `app/app.html` en essentiel / avancé ; bascule persistante (localStorage) ; l'état de formulaire reste unique, le mode n'affecte que l'affichage et les défauts. Les champs avancés non renseignés retombent sur les défauts du builder.

## Critères d'acceptation
- Bascule simple/avancé sans perte de saisie.
- Mode simple : estimation complète avec ≤ ~15 champs.
- Mode avancé : tous les champs que `builder.mjs` sait exploiter sont saisissables.
- Même résultat entre les deux modes à données identiques (test).
- `smoke_ui.mjs` couvre les deux modes.

## Questions ouvertes
- Quels champs sont essentiels ? (proposition à valider avec l'utilisateur avant dev.)

## Journal
- 2026-10-20 : ticket créé à partir du pitch utilisateur.

## Décisions / tests / problèmes
(à compléter)
