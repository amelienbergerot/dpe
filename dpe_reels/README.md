# DPE réels (corpus de validation)

Dépôt des DPE réels servant à éprouver l'outil (ticket T-0013). Un sous-dossier par source ; **toujours noter ici la source, la licence et la date de récupération**.

| Dossier | Source | Licence | Contenu | Usage |
|---------|--------|---------|---------|-------|
| `ademe_opendata/` | [DPE Logements existants (depuis juillet 2021)](https://data.ademe.fr/datasets/dpe03existant), ADEME, API Data Fair `data.ademe.fr/data-fair/api/v1/datasets/dpe03existant/lines` (4,7 M de maisons ; mise à jour hebdomadaire) | Licence Ouverte 2.0 | JSONL : champs **tabulaires** saisis par les diagnostiqueurs (année, surface, qualités d'isolation, générateurs, déperditions par poste, besoins, conso EP/EF, étiquette) | Comparaison **partielle** : on reconstruit l'entrée depuis les champs disponibles et on compare déperditions, besoins, conso, étiquette |
| `xml_ademe/` (à alimenter) | Observatoire DPE-Audit ADEME (observatoire-dpe-audit.ademe.fr) : recherche par n° de DPE, téléchargement du XML complet | Données publiques ADEME ; à vérifier au téléchargement | XML complet (entrées détaillées) | Validation **complète** par `roundtrip.mjs` (comme les 299 fixtures d'Open3CL) |
| fixtures Open3CL | `git clone https://github.com/Open3CL/engine` (voir `CLAUDE.md`) | à vérifier dans le dépôt | 299 XML de test | Déjà utilisées (`roundtrip.mjs`) |

## Limites des données ouvertes ADEME
- Pas de XML dans le jeu ouvert : les parois, baies et ponts thermiques ne sont pas détaillés, seulement leurs déperditions agrégées et des qualités d'isolation. Les jeux ouverts servent donc surtout à contrôler les ordres de grandeur et la cohérence statistique ; la validation fine reste celle des XML.
- Données brutes « telles que saisies » : non corrigées, non représentatives du parc (DPE faits à la vente, location, neuf).
- Minimisation (`tools/minimiser_ademe.mjs`, appliquée par `fetch_ademe_opendata.mjs`) : sont retirés tous les champs techniques de l'API commençant par « _ » (dont `_geopoint`, **coordonnées GPS**), l'adresse, le nom de la commune, le score et le statut du géocodage, les identifiants de bâtiment (BAN, RNB…). Sont conservés : code postal, INSEE, département et région (zone climatique) et `numero_dpe` (identifiant public du registre, nécessaire pour rejouer l'échantillon). Un test (`test/minimisation_ademe.test.mjs`) relit les clés du corpus versionné. Un fichier déjà récupéré se nettoie avec `node tools/minimiser_ademe.mjs <fichier.jsonl>`.
- Historique Git : la première version du corpus (commit initial) contenait `_geopoint` pour 186 lignes ; l'historique n'a **pas** été réécrit (décision laissée au porteur du projet, voir le ticket T-0045).

## Récupérer ou rafraîchir l'échantillon
    node fetch_ademe_opendata.mjs 200 2026-01-01     # n DPE aléatoires de maisons, 3CL 2021, depuis la date

## Obtenir des XML complets
Le jeu ouvert contient le `numero_dpe` de chaque DPE : on peut le saisir dans l'observatoire ADEME pour télécharger le XML (un compte peut être nécessaire). Déposer les XML dans `xml_ademe/` ; ne jamais committer de données permettant d'identifier une personne (retirer adresse et nom du propriétaire).

## Procédure : XML téléchargés à la main (T-0064)
L'observatoire est protégé par un défi anti-bot : le téléchargement se fait à la main, dans un navigateur, une maison à la fois (pas de script).
1. `node tools/choisir_dpe_a_telecharger.mjs 40` écrit `xml_ademe/A_TELECHARGER.txt` (numéros variés : énergie x étiquette, maisons rejouables).
2. Télécharger chaque XML sur l'observatoire et l'enregistrer dans `xml_ademe/` sous `<numéro>.xml`. Les XML contiennent des adresses : ils sont ignorés par git (`.gitignore`) et ne doivent pas être publiés.
3. `node roundtrip.mjs dpe_reels/xml_ademe` rejoue les maisons (variantes A, B, C, D) ; une analyse des écarts est ensuite consignée dans un ticket.
4. Pour éviter les erreurs de nom ou de dossier : `node tools/ranger_telechargements.mjs [dossier des téléchargements]` copie les XML de la liste depuis le dossier de téléchargement (le numéro est lu dans le fichier) et affiche ce qu'il reste à télécharger. Hors réseau.
