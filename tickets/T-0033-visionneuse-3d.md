# T-0033 — Visionneuse 3D éclatée des déperditions par élément

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0029

## Contexte / pourquoi
Demande utilisateur (2026-10-20) : une visionneuse 3D simple, avec vue éclatée, pour visualiser ce qui est renseigné et les déperditions par élément ; puis détail des ponts thermiques.

## Décisions
- Aucune dépendance : projection orthographique faite maison (`projeter`) et dessin canvas 2D (tri des faces par profondeur), le fichier unique reste autonome.
- `src/deperditions.mjs` : W/K par élément = b × U × surface (parois, baies, portes), k × longueur (ponts), renouvellement d'air ; chaque somme égale celle du moteur (test). Références = celles du moteur (`mur_0`, `baie_vitree_1`…).
- `src/maison3d.mjs` : volume rectangulaire d'après les longueurs / hauteurs saisies, ouvertures posées sur leur mur par rangées, toiture décorative ; chaque face porte un vecteur d'éclaté.
- Interface : curseur d'éclaté, rotation (glisser), zoom (molette), couleur selon W/K ou W/K·m², survol / clic (vue ↔ liste), liste triée avec parts, « Détail des ponts thermiques » (liaison, longueur, k, W/K).
- Limites : maquette schématique (pas de plan réel, pas de refends, pans de toit non saisis) ; testée dans Chrome headless (capture) et jsdom (canvas simulé) ; tactile non testé.
- Tests : `test/maison3d.test.mjs`, `test/ui_viz3d.test.mjs`.
- Suite (2026-10-20) : survol d'une ligne du détail des ponts -> arêtes de la liaison tracées sur la maquette (`aretesPont` : arêtes communes aux deux parois, ou pourtour des menuiseries) ; « Ponts thermiques » sélectionné -> toutes les liaisons. Test : la longueur retrouvée sur la maquette égale la longueur du moteur à 5 % près, pour chaque liaison (modes simple et détaillé).
- Suite : vues prédéfinies (perspective, sud, nord, est, ouest, dessus ; test que la façade annoncée est la plus proche), flèches du clavier et +/- (canvas focalisable), export PNG de la vue. Version du projet passée à 1.2.0 (moteur 1.9.0, visionneuse 3D).
