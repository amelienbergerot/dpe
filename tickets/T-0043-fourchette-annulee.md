# T-0043 — Annuler la fourchette en cours sur saisie invalide ou erreur de calcul

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-10 (R-e / OBS-012)
- **Dépendances :** aucune

## Contexte / pourquoi
Quand la saisie devient invalide ou que le calcul échoue, la fourchette déjà programmée ou en cours n'est pas annulée et s'affiche à côté de « Calcul impossible ».

## Critères d'acceptation
- Toute saisie invalide ou erreur annule la fourchette programmée ou en cours.
- Test UI.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- Défaut reproduit : avec ≈ sur la surface habitable, une saisie invalide de cette surface était « réparée » par chaque valeur candidate et la fourchette déjà programmée s'affichait à côté du message d'erreur.
- Correctif : `cancelRange()` (annule le minuteur, invalide le calcul en cours, efface l'affichage), appelé sur saisie invalide et sur erreur de calcul.
- Test `test/ui_fourchette.test.mjs` : échoue sur l'ancien code (vérifié en rejouant le test sur la version précédente de l'interface), réussit avec le correctif. Le test « calcul en cours » ne discrimine pas l'ancien code (fenêtre de timing trop courte) mais garde la non-régression.
