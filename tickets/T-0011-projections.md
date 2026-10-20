# T-0011 — Résultats actualisés avec les réglementations à venir

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** T-0010

## Contexte / pourquoi
Décision utilisateur (2026-10-20) : pas de projections de prix, de climat ni de scénarios de travaux. On veut seulement les **résultats actualisés avec les réglementations à venir** (changements déjà publiés ou programmés : coefficients d'énergie primaire, seuils d'étiquette, échéances d'interdiction de location G/F/E, évolutions de la méthode 3CL).

## Approche envisagée
Étendre la table de paramètres datés de T-0010 avec les entrées **futures**, chacune avec statut (en vigueur / publiée mais non applicable / projet) et source. L'affichage par année de T-0010 les inclut, marquées « à venir ». Ne rien inventer : une réglementation non publiée n'entre pas dans la table.

## Critères d'acceptation
- Les années futures de la frise reposent uniquement sur des textes publiés, cités. ✔ (coefficient 1,7 au 01/01/2027 ; interdictions F 2028 et E 2034 de la loi en vigueur ; projet de loi non voté exclu)
- Distinction visible en vigueur / à venir. ✔
- Mention claire : estimation sans valeur légale. ✔

## Questions ouvertes
- Aucune (textes recensés ci-dessous). Suivi d'un éventuel assouplissement des interdictions de location : T-0022.

## Journal
- 2026-10-20 : ticket créé, périmètre réduit sur demande de l'utilisateur (ex-« Projections à venir »).

## Décisions / tests / problèmes
- 2026-10-20 : recensement sourcé (recherche web, sources secondaires, pas de lecture directe de Légifrance) :
  - **Coefficient électricité 1,7 au 01/01/2027** — arrêté du 19 août 2026 (JO du 26/08/2026, NOR VLOL2617030A), abroge l'arrêté du 13 août 2025 ; seuils des classes inchangés ; les DPE déjà établis restent valables, une attestation ADEME peut mettre l'étiquette à jour.
  - **Interdictions de location** (loi Climat et Résilience, décret 2023-796 du 18/08/2023) : G depuis le 01/01/2025, F à partir du 01/01/2028, E à partir du 01/01/2034 (métropole ; outre-mer décalé : G 2028, F 2031, E 2034, non géré).
  - **Non pris en compte** : projet de loi annoncé en 2026 qui assouplirait les interdictions (location possible sous engagement de travaux), non voté d'après les sources trouvées.
- Implémentation commune avec T-0010 (`src/reglementation.mjs`, panneau « Évolutions réglementaires ») : pour chaque échéance de location, l'étiquette est celle obtenue avec le coefficient en vigueur à cette date (2,3 en 2025, 1,7 en 2028 et 2034) et le verdict « louable / non louable ».
- Limites : outre-mer non géré ; la décence dépend du DPE en cours de validité et du bail, le panneau est indicatif (« sans valeur légale »).
