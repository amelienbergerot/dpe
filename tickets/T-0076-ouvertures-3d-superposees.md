# T-0076 — Maquette 3D : les ouvertures d'un même mur se superposaient

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** signalement de l'utilisateur du 2026-10-26 (« sur la visionneuse, quand j'ai beaucoup de fenêtres et de portes sur une même façade, elles se superposent toutes »)
- **Dépendances :** T-0033

## Décisions / tests / problèmes
- **Cause** (`src/maison3d.mjs`) : `pose` plaçait chaque entrée de fenêtres ou de portes séparément, en rangées centrées sur le mur et sans connaître les autres entrées : deux entrées du même mur commençaient donc toutes à la même position (milieu du mur, rangée du bas) et se recouvraient. Seules les fenêtres d'une même entrée (champ « nombre ») étaient alignées côte à côte.
- **Correction** : `pose` collecte maintenant les ouvertures de chaque mur ; une fois toutes déclarées, elles sont réparties ensemble dans les rangées du mur (une rangée par niveau chauffé). Les portes sont placées en premier et restent au rez-de-chaussée ; une fenêtre prend la première rangée qui a encore de la place. Écart de 0,3 m entre deux ouvertures voisines, rangée centrée sur le mur. Si un mur est trop chargé, la rangée la moins remplie est resserrée (largeurs et écarts réduits d'un même facteur) : les ouvertures restent dans le mur et ne se superposent plus, mais sont dessinées plus étroites que saisies. La surface, les déperditions et le calcul ne changent pas (la maquette est une représentation).
- **Tests** (`test/maison3d.test.mjs`) : pas de chevauchement (5 entrées de 2 fenêtres + 2 portes sur un mur), mur très chargé (8 entrées de 5 fenêtres : aucun chevauchement, tout dans la largeur du mur), portes au rez-de-chaussée ; vérifiés en échec sur l'ancien code.
- **Contrôle visuel** : maison de l'utilisateur, façade sud (3 entrées de fenêtres + porte) : avant, une pile au centre ; après, réparties le long du mur, porte en bas. Nouvelle option `--clip=<sélecteur>` de `tools/capture_ecran.mjs` (capture d'un seul élément, ici `#vz-cv`).
- **Limite** : l'ordre des ouvertures dans une rangée suit l'ordre de saisie (porte d'abord) ; la position réelle sur la façade n'est pas saisie dans le formulaire.
