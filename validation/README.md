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
| A (utilisateur) | 40/50 | 49/50 | 49/50 | 39/50 | 48/50 | −0,4 % |
| B (ponts du DPE) | 45/50 | 49/50 | 49/50 | 39/50 | 48/50 | −0,4 % |

## Écarts résiduels
Avant T-0017 (liaison plancher haut / mur générée pour chaque mur), A faisait 34/50 à ±5 %, 46/50 à ±10 %, biais +1,8 % : quatre maisons dépassaient 10 %, dont trois à cause des ponts thermiques surestimés (corrigés). Reste 2187E0982013C (réf. 497 G, calculé +25 % même avec les ponts du DPE) : voir T-0020.

## Couverture des fourchettes (T-0009)
`node validation/couverture.mjs` : pour chaque maison reproductible, l'isolation des murs est déclarée incertaine (non isolé, 6 cm, 12 cm, selon l'année) ; on regarde si l'EP réel du DPE tombe dans la fourchette calculée. Résultat (2026-10-20) : 29/50 sans marge, **47/50 avec ±5 %** (marge propre du modèle), 50/50 avec ±10 %. Largeur médiane de la fourchette : 171 kWh/m²/an.
