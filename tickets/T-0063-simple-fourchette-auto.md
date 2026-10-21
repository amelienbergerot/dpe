# T-0063 — Mode simple : « je ne sais pas » produit une fourchette automatique

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** demande utilisateur du 2026-10-20 (« que manque-t-il à l'outil pour gagner du terrain ? »)
- **Dépendances :** aucune

## Contexte / pourquoi
Le mode simple donne un chiffre unique alors que ses réponses « je ne sais pas » sont incertaines ; la fourchette existe (bouton ≈) mais doit être activée à la main.

## Critères d'acceptation
- Chaque réponse « je ne sais pas » est traitée comme incertaine avec des candidats plausibles selon l'année de construction.
- La fourchette s'affiche sans geste de l'utilisateur et dit pourquoi.
- Couverture mesurée sur l'open data ADEME (valeur réelle dans la fourchette) ; tests.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Constat chiffré** : un utilisateur qui répond « je ne sais pas » aux trois questions d'isolation obtient ±20 % 46 %, même étiquette 39 %, à une étiquette près 82 % sur 893 maisons ADEME (contre 59 / 49 / 89 % avec les bonnes réponses) : le résultat central est nettement moins fiable, d'où la fourchette.
- **Mécanisme** : `src/hypotheses.mjs` (valeurs possibles de chaque réponse selon la période de construction, d'après la répartition des qualités d'isolation de l'ADEME : calibration 200 maisons, stable sur les 1000 autres ; seuil 20 %) ; `incertitudesEffectives` = automatiques + ≈ de l'utilisateur (qui l'emportent) ; utilisé par le lancement de la fourchette de l'interface. Case « Fourchette automatique » (activée par défaut) dans « Préciser » ; le titre de la fourchette dit « n réponses « je ne sais pas » » et l'explication précise la source et la couverture mesurée. Une maison récente (isolation connue par la période) n'a pas de fourchette ; répondre à une question retire le champ de la fourchette.
- **Couverture mesurée** (893 maisons, `validation/ademe_lib.mjs` `evaluerAveugle`, rejouée par `npm run validate:hors-echantillon`) : l'EP réel est dans la fourchette dans **59 %** des cas, 72 % avec ±10 % de marge, 85 % avec ±20 % ; largeur médiane 81 % de la valeur centrale. Compromis de seuil : 10 % → 73 % de couverture mais largeur 98 % ; 30 % → 57 %. La fourchette ne couvre donc pas tout (comportement, géométrie, rendement des équipements…) : le texte l'indique avec le chiffre mesuré. Pied de page : étiquette exacte / à une étiquette près / couverture alimentés par le fichier de résultat publié.
- Tests : `test/hypotheses.test.mjs` (valeurs possibles, validité des réponses, priorité du ≈, largeur selon l'âge, interface) ; les tests de fourchette manuelle désactivent la fourchette automatique.
