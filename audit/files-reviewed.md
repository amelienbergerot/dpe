# Fichiers examinés
| Chemin | Rôle | Niveau | Notes |
|---|---|---|---|
| package.json, package-lock.json | scripts, deps | complet | engines >=24.12.0 vs docs Node ≥ 22.2 ; engine résolu registry 1.9.0 |
| .gitignore | | complet | gitea.txt, refs/, dist/, releases/ ignorés |
| build_app.mjs | build | complet | jetons {{X}} depuis validation/*.json |
| package_deploy.mjs | archive | complet | npm test + build + zip |
| cadre.txt, tickets/README.md, tickets/BACKLOG.md | règles, index | complet | index incomplet (OBS-025) |
| README.md, CLAUDE.md | docs | complet | chiffres périmés (OBS-017) |
| src/engine-entry.mjs | exports bundle | complet | |
| src/compute.mjs | pipeline | complet | OBS-009/010/021 |
| src/zones.mjs | zones | complet | RAS (Corse OK, DOM -> null) |
| src/deperditions.mjs | W/K par élément | complet | RAS |
| src/builder.mjs | état -> DPE | complet | OBS-003/004/019 |
| src/form.mjs | form logique | complet | OBS-003/007/019/020 |
| src/simple.mjs | mode simple | complet | OBS-008 |
| src/persist.mjs | sauvegarde | complet | OBS-013/020 ; protos/chemins sûrs |
| src/uncertainty.mjs | fourchettes | complet | erreurs avalées volontairement (comptées « ignorées ») |
| src/reglementation.mjs | jalons | complet | |
| src/maison3d.mjs | maquette 3D | complet | OBS-028 |
| app/app.html | UI | complet (1004 l.) | OBS-001/011/012/013/014/015/021 ; XSS OK |
| roundtrip.mjs, roundtrip_lib.mjs | validation XML | complet | OBS-016 |
| validation/run.mjs, compare.mjs, README.md, ademe.mjs, ademe_run.mjs, couverture.mjs | validation | complet sauf ademe_lib (survol) | OBS-016/017/023 |
| fetch_ademe_opendata.mjs, dpe_reels/README.md, corpus jsonl | données | complet | OBS-022/023 |
| tools/zip.mjs | zip | complet | RAS (noms contrôlés) |
| tools/engine_checks/validate_maisons.mjs | contrôle moteur | survol | |
| test/fixture.mjs, ui.test, baseline.test, ui_reglementation.test | tests | complet | OBS-018/026 |
| test/* (34 fichiers) | tests | comptage + grep ciblés | 469 tests exécutés |
| scratch_debug/* (51) | diagnostics | imports vérifiés par script | OBS-027 |
| node_modules/@open3cl/engine/engine.js, conso.js, utils.js | moteur | ciblé (date, coef, compat) | |
