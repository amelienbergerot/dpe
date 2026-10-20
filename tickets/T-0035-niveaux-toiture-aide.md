# T-0035 — Liaisons entre niveaux, position de l'isolant des toitures et planchers, aide « combles aménagés »

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0017

## Contexte / pourquoi
Questions utilisateur (2026-10-20) : « est-ce normal de ne pas avoir à décrire les niveaux ? » et « je ne comprends pas comment détailler l'isolation d'un toit avec des combles aménagés ».

## Décisions
- **Niveaux** : la méthode ne modélise pas chaque niveau, mais le constructeur gérait déjà `plancherIntermediaireLourd` et `refendsLongueur` sans champ dans l'interface. Ajout (modes simple et avancé, section « Le logement ») : case « plancher intermédiaire lourd » (grisée à 1 niveau, avec explication) et « longueur de refends ». Effet mesuré sur l'exemple : ponts 9,3 -> 23,1 W/K (plancher lourd), 17,5 (refends 20 m), EP 151 -> 160 / 156 kWh/m²/an. Validation (0 à 500 m), persistance (anciennes sauvegardes acceptées).
- **Position de l'isolant** : les libellés « Sous la dalle » (ITI) / « Au-dessus » (ITE) étaient **inversés** pour un plancher bas : le moteur (`deperdition-plancher-bas.service.js`) appelle « isolé par l'extérieur (ITE) » l'isolant en sous-face, et les DPE réels le confirment (planchers bas isolés : ITE largement majoritaire). Libellés séparés pour plancher bas (`ISO_TYPE_PB`) et toiture / plafond (`ISO_TYPE_PH` : intérieur = sous rampants / sous plafond). Les valeurs enregistrées ne changent pas, seuls les libellés.
- **Combles aménagés** : encart repliable dans « Toiture et plafond » : rampants (toiture directement sur l'extérieur, type « combles aménagés sous rampant », surface suivant la pente, isolation par l'intérieur), plafond plat sous combles perdus, genouillères dans « Murs », rattachement mur / toiture.
- Suppression du CSS de la classe `.rng` (demande utilisateur) : les panneaux fourchette, réglementation et visionneuse perdent leur cadre ; la règle `.lad .rng` (légende des échelles, autre usage de la classe) est conservée.
- À suivre : en mode simple, « plancher isolé » utilise une isolation de type ITI (au-dessus) alors que les DPE réels de planchers isolés sont surtout ITE (sous-face, ponts plus élevés) : à mesurer sur l'open data ADEME avant de changer.
- Tests : `test/niveaux_toiture.test.mjs`.
