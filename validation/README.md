# Validation sur DPE réels

`npm run validate` rejoue les 299 DPE ADEME des fixtures Open3CL (maisons uniquement : 130, dont 50 reproductibles par le formulaire),
reconstruit l'état de formulaire, recalcule avec notre builder + le moteur, et compare à `baseline.json`.

- Fixtures : `git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine` (dossier ignoré par git, licence MIT) ou variable `OPEN3CL_FIXTURES`.
- Variante A = ponts thermiques générés depuis la géométrie (expérience utilisateur réelle) ; variante B = ponts repris du DPE (isole les erreurs de conversion hors géométrie).
- Seuils d'échec (variante A, voir `compare.mjs`) : EP ±10 % ou classes en baisse de plus de 1 maison, biais médian qui dérive de plus de 1,5 pt, une maison dont l'écart dérive de plus de 10 pts, moins de maisons reproductibles, une erreur de calcul de plus.
- `npm run validate:update` remplace la baseline (à faire dans le commit du ticket qui améliore le résultat).

## Résultat de référence (2026-10-20, moteur 1.7.0)
| | EP ±5 % | ±10 % | ±20 % | même classe | à une classe près | biais médian |
|--|--|--|--|--|--|--|
| A (utilisateur) | 34/50 | 46/50 | 49/50 | 39/50 | 48/50 | +1,8 % |
| B (ponts du DPE) | 45/50 | 49/50 | 49/50 | 39/50 | 48/50 | −0,4 % |

## Écarts résiduels (variante A, > 10 %)
| DPE | réf. | calculé A | calculé B | lecture |
|--|--|--|--|--|
| 2187E0982013C | 497 (G) | 637 (+28 %) | 619 (+25 %) | **non expliqué par les ponts thermiques** : erreur de conversion ou donnée non exprimable dans le formulaire, à investiguer |
| 2362E2296676E | 192 (D) | 225 (+17 %) | 206 (+7 %) | ponts thermiques générés trop élevés |
| 2287E1530029R | 542 (G) | 609 (+12 %) | 563 (+4 %) | idem |
| 2387E0507343Q | 344 (F) | 381 (+11 %) | 347 (+1 %) | idem |

Trois des quatre écarts viennent de la génération des ponts thermiques depuis la géométrie (surestimation) ; voir T-0017.
