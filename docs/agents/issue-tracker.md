# Issue tracker: GitHub Issues, in the dpe Project

This repository's tickets are the issues of `amelienbergerot/dpe`, each in the Project [dpe](https://github.com/users/amelienbergerot/projects/2). Use `gh` (`-R amelienbergerot/dpe` outside a clone).

T-0001 to T-0076 were migrated from `tickets/` (2026-11-28), issue #N for T-000N; the folder is gone. The graph (`graphe`) reads the issues themselves (`[tickets] github = true` in `graphe.toml`).

## Conventions

- The identifier is `T-NNNN`, first in the title: `T-0077: Les tickets passent dans les issues GitHub`. To cite a ticket, in code, a commit or another ticket, write its identifier, for example `T-0045`. Tickets are written in French, like the rest of the project.
- `T-NNNN` is not the issue number: pull requests share GitHub's numbering, so from T-0077 on they drift apart. Find a ticket by its identifier: `gh issue list --state all --search "T-0077 in:title"`.
- Next number: the largest `T-NNNN` among the issue titles, plus one: `gh issue list --state all --limit 1000 --json title --jq '.[].title'`.
- Every ticket is assigned to `amelienbergerot`, has an issue type (`Task`, `Bug` or `Feature`: a spec or a ticket on its own is a `Feature`, a child of a spec a `Task`) and one theme label: `calcul`, `interface`, `mode-simple`, `validation`, `reglementation`, `tests`, `qualite`, `documentation`.
- The body keeps the sections of `cadre.txt`: `Priorité` (P0 to P3) and `Dépendances` as the first bullets, then context, acceptance criteria, and decisions / tests / problems.
- The triage state is a label (values in `triage-labels.md`); a closed ticket has none, but `wontfix`.
- A spec is a ticket like any other. Its implementation tickets are its sub-issues (`gh issue edit N --parent M`).
- Blocking is GitHub's own relation: `gh issue edit N --add-blocked-by M,P`.
- Exchanges are issue comments: `gh issue comment N --body-file f`.
- Closing: the work goes through a pull request whose body says `Closes #N`: the merge closes the issue. A ticket dropped: `gh issue close N --comment "..." --reason "not planned"` with the `wontfix` label.

The Project's Status (Todo, In Progress, Done): an item is set by hand when added, `gh project item-edit --project-id PVT_kwHOAMyx6s4BtkBp --field-id PVTSSF_lAHOAMyx6s4BtkBpzhrs7uE --id <item> --single-select-option-id <option>`, with Todo `f75ad846`, In Progress `47fc9ee4`, Done `98236657`; the item id is what `gh project item-add` returns (`--format json`).

## When a skill says "publish to the issue tracker"

Write the body to a file (the title is not repeated in it), then:

```
gh issue create --title "T-NNNN: <title>" --body-file <file> --assignee amelienbergerot --type <type> --label <theme> --label <triage> --project dpe
```

then the parent and the blockers if any, and the Project's Status to Todo.

## When a skill says "fetch the relevant ticket"

`gh issue view N --comments`, N found from the identifier as above. The user normally gives the identifier, the number or the URL.

## Wayfinding operations

Used by `/wayfinder`. The map and its children are all issues.

- **Map**: a `Feature` with the label `map`, with the sections Notes / Decisions-so-far / Fog.
- **Child ticket**: a sub-issue of the map, a `Task` with the label of its kind (`research`/`prototype`/`grilling`, none for a task), the question in the body.
- **Blocking**: GitHub's "blocked by". The ticket is unblocked when each blocker is closed.
- **Frontier**: the map's sub-issues still open, unblocked and not In Progress. The smallest identifier goes first.
- **Claim**: the Project's Status to In Progress, before any work.
- **Resolve**: the answer as a comment headed `## Answer`, the issue closed, then a pointer (summary + identifier) in the map's Decisions-so-far.
