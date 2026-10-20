# T-0004 — Caractéristiques de générateurs saisies (puissance, SCOP / COP) — générateurs génériques : T-0016

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** T-0002

## Contexte / pourquoi
Cas exclus : `carac_*_saisies` (chaudières saisies à la plaque) et générateurs génériques.

## Critères d'acceptation
- Saisie des caractéristiques de plaque supportée dans le builder et l'UI. ✔ (puissance nominale ; SCOP / COP des pompes à chaleur et chauffe-eau thermodynamiques ; méthodes 3-5 des chaudières : aucun cas dans les fixtures)
- Cas correspondants du roundtrip reproduits à ±10 %. ✔ (74/76 ; les générateurs génériques restent exclus, voir T-0016)

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 : sur les 30 générateurs « à caractéristiques saisies » des fixtures (méthode de saisie ≠ 1), 28 sont en méthode 2 (« puissance nominale + autres données forfaitaires ») et 4 en méthode 6 (SCOP / COP saisi). **La méthode 2 est déjà prise en charge** : le champ « Puissance du générateur » du formulaire alimente `pn` et le moteur l'utilise quelle que soit la méthode déclarée (résultats identiques en forçant la méthode 1). Il s'agissait donc surtout d'une exclusion artificielle du roundtrip, levée.
- Ajouts : `carac` (méthode déclarée, fidélité au DPE) et **`scop`** (chauffage, pompes à chaleur) / **`cop`** (eau chaude, chauffe-eau thermodynamique et PAC double service) dans le builder (méthode 6), le formulaire (champ facultatif « SCOP / COP de la PAC », « COP du chauffe-eau thermodynamique », validé entre 0,8 et 8), la sauvegarde et le roundtrip. Un SCOP saisi deux fois plus élevé divise par ≈ 2 la consommation de chauffage (test).
- **Générateurs génériques non traités** (20 maisons : « autre système à combustion gaz / fioul / bois / autres énergies », « autre système thermodynamique électrique », collectif par défaut) : le moteur n'a pas de valeur forfaitaire pour eux ; le DPE doit fournir `pn`, `rpn`, `rpint`, `qp0` (chauffage) ou les rendements (eau chaude). Interface lourde (4 paramètres techniques qu'un occupant ne connaît pas) pour peu de valeur : reporté dans T-0016.
- **Résultat de validation** : 76 maisons reproductibles (66 avant), **74/76 à ±10 %**, ±20 % 75/76, ±5 % 59/76, même étiquette 56/76, à une étiquette près 74/76, biais +0,5 %. Les deux maisons au-delà de ±10 % (2187E1039187C : +20 % ; 2287E1043883T : +14 %) ont des écarts de géométrie (ponts thermiques, plancher bas, déperdition des murs), sans lien avec les générateurs. Baseline mise à jour.
- Tests : `test/carac_saisies.test.mjs` (9). `npm test` : 359 tests.
