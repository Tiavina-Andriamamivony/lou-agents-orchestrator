---
doc: onboarding
audience: ai-agents
version: 1
repo: Tiavina-Andriamamivony/lou-agents-orchestrator
default_branch: main
integration_branch: dev # target, does not exist yet — see §8
staging_branch: preprod # target, does not exist yet — see §8
release_branch: main # target: main is what ships to prod
language: typescript-strict
runtime: node >= 22.7
package_manager: pnpm 10.33.3
quality_gate: pnpm check
feature_register: docs/features.md
raw_bug_log: ERRORS.md # git-ignored, local only
---

# Onboarding — Lou Agents Orchestrator

This document is the operating contract for every human **and every AI agent** that works
on this repository. It is written to be parsed, not admired. If a rule here conflicts with
a habit, the rule wins. If a rule here is wrong, fix the rule in the same PR that proves it
wrong.

Read §4 (invariants), §9 (definition of done) and §12 (procedure) before touching a file.
Everything else is context you will need sooner rather than later.

---

## 1. What Lou is

Lou turns an AI coding agent into a governed engineer.

You give it a GitHub issue. Lou forces the work through a fixed, bounded process:

```
understand → plan → [HUMAN GATE] → tests first → implementation
          → Lou runs the test command itself → review → [HUMAN GATE] → pull request
```

Lou is a **control plane**, not an IDE. It does not write the code; the coding agent does.
Lou decides what is allowed, in what order, with what proof, and where a human must
intervene.

Three sentences that encode the whole philosophy:

1. **An agent's claim is not evidence.** "The tests pass" means nothing until Lou runs them.
2. **Fail closed.** When a check cannot decide, it refuses and asks a human.
3. **Small blast radius.** One ticket, one branch, one PR, one bounded loop.

### Branding note

The French product spec (`docs/cahier-des-charges.md`) predates
the brand and calls the product **ADD** (Agentic-Driven Development). **ADD ≡ Lou.** Code,
docs, commits and branches use **Lou**.

---

## 2. What we are actually fixing

The bottleneck of AI-assisted development is no longer text generation. It is **trust and
control**: an agent writes fast, nothing verifies it, and a bad instruction can rewrite half
a codebase.

Lou exists to close that gap with four mechanisms:

| Mechanism               | Question it answers                            |
| ----------------------- | ---------------------------------------------- |
| Bounded state machine   | What is allowed to happen next?                |
| Verification over trust | Did it actually work? (Lou runs the command)   |
| Human approval gates    | Who signs off, and when?                       |
| Audit trail             | What happened, in what order, with what input? |

The current engineering focus is the **recovery loop**: what a run does when an agent
disagrees with a reviewer, stalls, repeats itself, or claims work it did not do. Recent
work is recorded feature by feature in [`docs/features.md`](docs/features.md).

---

## 3. Where the project is (honest state)

Do not infer capability from a green test suite. It has stayed green while the CLI was
structurally unable to open a pull request.

**Proven end to end**

- Issue → pull request against a real repository, with the real git adapter, a real audit
  log on disk and the real test command (`apps/cli/test/run-wiring.test.ts`).
- Every command Lou spawns (git, `gh`, the test command, the runtime invocation) is confined
  to the workspace root and classified by the policy engine before it runs.
- The constitution (`.add/constitution.md`) is read and injected into every agent prompt.
- The recovery loop now refuses to loop forever (§ `docs/features.md`, records F-01 → F-05).

**Implemented, not yet trusted**

- Agent output parsing (`CHANGED:`, `SUMMARY:`, `VERDICT:`) has mostly been fed the exact
  shape the parser expects. Real agent output is messier; that is the class of bug the
  recent work addresses.

**Not covered**

- What an agent does _inside_ its own CLI session. Lou gates the invocation, not the shell
  commands the model chooses to run inside it. That needs an OS-level sandbox and does not
  exist.
- No real agent run has completed a full green path in a development environment yet.

**Known defects, open**

| Defect                                                                                                         | Evidence                                 | Status                                      |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------- |
| Root `package.json` reports `version: 0.1.0` while the shipped CLI reports `0.7.1.0` (`apps/cli/package.json`) | `cat package.json apps/cli/package.json` | Open — two sources of truth for the version |
| `dev` / `preprod` branches do not exist; only `main` and release tags                                          | `git branch -r`                          | Open — see §8 for the target model          |
| `ERRORS.md` is git-ignored by design, so bug evidence must be re-stated inside each feature record             | `.gitignore:29`                          | By design — see §11                         |

---

## 4. Invariants (non-negotiable)

### 4.1 Product invariants

| ID  | Rule                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------ |
| P-1 | A human is the final authority. Never auto-approve a gate.                                             |
| P-2 | Lou runs the tests itself. Never trust an agent's success claim.                                       |
| P-3 | Every command is classified by the policy engine before it runs. `DENY` and `ASK_HUMAN` never execute. |
| P-4 | Every command is confined to the workspace root.                                                       |
| P-5 | Every run produces an append-only audit log under `.lou/runs/`.                                        |
| P-6 | Bounded loops. Every loop has an iteration budget and fails closed.                                    |
| P-7 | Model-agnostic. No logic may depend on a specific model or provider.                                   |
| P-8 | Least privilege per agent. An agent gets the capabilities its role needs and no more.                  |

### 4.2 Engineering invariants

| ID   | Rule                                                                                                                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-1  | **TDD.** A failing test exists before the fix. No behaviour change ships without a test that failed first.                                                                                |
| E-2  | Conventional commits, in English, imperative, lowercase subject.                                                                                                                          |
| E-3  | One issue → one branch → one PR. Never bundle unrelated work.                                                                                                                             |
| E-4  | `pnpm check` is green locally before you push.                                                                                                                                            |
| E-5  | Zero warnings. ESLint, `tsc`, `knip` are gates, not suggestions.                                                                                                                          |
| E-6  | No explanatory comments. If a comment feels necessary, extract a named function or constant. Only non-obvious invariants may carry one.                                                   |
| E-7  | One role per file, one class per file, one responsibility per function.                                                                                                                   |
| E-8  | Every relative import carries an explicit `.ts` extension (`./audit-log.ts`). Node resolves only full specifiers.                                                                         |
| E-9  | NASA Power of Ten adaptation (see `eslint.config.mjs`): complexity ≤ 8, ≤ 50 lines per function, ≤ 20 statements, ≤ 4 parameters, no `any`, no non-null assertions, no floating promises. |
| E-10 | `TODO` / `FIXME` / `HACK` comments are lint errors. Do not leave them.                                                                                                                    |

### 4.3 Documented-behaviour invariant

| ID  | Rule                                                                                                                              |
| --- | --------------------------------------------------------------------------------------------------------------------------------- |
| D-1 | Every feature that changes observable behaviour gets a record in `docs/features.md`, in the template of §10. No record, no merge. |

---

## 5. Toolchain and commands

Run everything from the repository root.

| Command             | What it does                   | Must pass before push |
| ------------------- | ------------------------------ | --------------------- |
| `pnpm install`      | Install every workspace        | yes                   |
| `pnpm lint`         | ESLint, `--max-warnings 0`     | yes                   |
| `pnpm format:check` | Prettier, check mode           | yes                   |
| `pnpm typecheck`    | `tsc --noEmit` across packages | yes                   |
| `pnpm knip`         | Dead-code analysis             | yes                   |
| `pnpm test`         | Vitest across packages         | yes                   |
| `pnpm check`        | All five gates, in order       | **required**          |
| `pnpm format`       | Prettier, write mode           | when needed           |

Target one package while iterating — it is much faster:

```bash
pnpm --filter @lou/orchestrator exec vitest run
pnpm --filter @lou/cli exec vitest run test/opencode-steps.test.ts
pnpm --filter @lou/orchestrator typecheck
```

### Two flags you must not confuse

| Flag                             | Handles TypeScript parameter properties?            | Use it for                                    |
| -------------------------------- | --------------------------------------------------- | --------------------------------------------- |
| `--experimental-strip-types`     | **No** — throws `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | Never, until every parameter property is gone |
| `--experimental-transform-types` | Yes                                                 | Running the CLI sources directly              |

The local launcher (`~/.lou/bin/lou`) must use `--experimental-transform-types` on `main`.
Getting this wrong crashes every command, including `lou --version`.

### Codebase knowledge graph (Graphify)

Graphify turns this repository into a navigable knowledge graph: 2000+ nodes (symbols,
concepts, documents) with typed edges, community clusters and named communities.

| Fact           | Value                                                                                |
| -------------- | ------------------------------------------------------------------------------------ |
| Installed as   | `graphifyy` (uv tool), command `graphify`                                            |
| OpenCode skill | `~/.config/opencode/skills/graphify/` (invoked via `/graphify`)                      |
| Outputs        | `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html` |
| Committed?     | **Never** — `graphify-out/` is git-ignored build output                              |

Rules for agents:

1. If `graphify-out/graph.json` exists, treat architecture questions ("where does X
   happen", "what calls Y", "how do A and B relate") as graph queries **before** grepping
   raw files. The graph is pre-computed context; grepping is the fallback, not the default.
2. Query it, do not read it whole: `graphify query "<question>"` returns a scoped
   subgraph. `GRAPH_REPORT.md` is only for broad architecture context.
3. The graph is an index, not the truth. Before editing a file, open the file itself.
   Before claiming behaviour, run the tests (P-2). A graph edge is a lead, not proof.
4. After your change lands on the branch, refresh the graph so the next agent sees it:
   `graphify . --update` (re-extracts only new/changed files). Use `graphify . --force`
   after file deletions (a shrinking graph is otherwise refused).
5. A missing or stale `graphify-out/` never blocks the Definition of Done (§9). It is a
   navigation aid, not a gate.

---

## 6. Repository map

```
apps/cli/                        the `lou` binary and its commands (/init, doctor, run)
packages/core/state-machine/     phases, commands, transition rules, iteration budgets
packages/core/orchestrator/      the loop: drives a ticket to a pull request
packages/core/command-runner/    shared port for every shelled-out command
packages/core/sandbox/           confines runs to the workspace, gates on policy
packages/core/audit/             append-only audit log + per-run summary
packages/core/test-runner/       runs the project test command, reports pass/fail
packages/core/constitution/      the project's permanent rules
packages/core/budget/            cost and time accounting
packages/policy/engine/          ALLOW / DENY / ASK_HUMAN rulebook
packages/git/                    git adapter (branch, stage, commit, push, changedPaths)
packages/integrations/github/    `gh` adapter (issues, pull requests)
packages/runtimes/agent-runtime/ the runtime-agnostic port every adapter implements
packages/runtimes/opencode/      opencode CLI adapter
packages/runtimes/claude-code/   claude CLI adapter
packages/agents/reviewer/        review agent: prompt, run, verdict parsing
docs/                            spec + smoke-run + this file + features.md
```

Every package mirrors the same shape: `src/`, `test/`, `tsconfig.json`, `vitest.config.ts`,
and `lint` / `typecheck` / `test` scripts. New packages follow that shape or they do not
land.

---

## 7. Git protocol (irreproachable)

### 7.1 Branch names

```
feature/<ticket-id>-<short-slug>
fix/<ticket-id>-<short-slug>
docs/<short-slug>
chore/<short-slug>
```

Rules:

- Kebab-case, lowercase, no spaces, no uppercase.
- `<ticket-id>` is the GitHub issue number or the ticket key (for example `#75` → `75`).
- One ticket per branch. A branch that fixes two things is two branches.
- Branched from `dev` once it exists (§8); today, from `main`.

### 7.2 Commits

```
<type>(<scope>): <subject>

<body, wrapped at 100 columns, why not what>
```

- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`, `revert`.
- English, imperative mood, lowercase subject, no trailing period.
- Atomic: one idea per commit. A commit that says "and" is two commits.
- Body explains **why**, never **what** — the diff already says what.
- A pre-commit hook runs ESLint and Prettier on staged files; commitlint checks the message.

### 7.3 Pull requests

1. Push the branch.
2. `gh pr create` against the integration branch (`dev` once it exists, `main` today).
3. Fill the template (`.github/pull_request_template.md`) — all five sections, no blanks.
4. CI runs **Quality Gates** (Node 22 and 24) and **Conventional Commits**.
5. One approving human review is required. Admin merges may bypass via `--admin`; that is an
   exception, not the norm.
6. Merge, delete the branch.

### 7.4 Merge policy

| Topic           | Rule                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| Squash vs merge | Preserve the atomic commits; do not squash a multi-commit feature into one opaque blob. |
| Stale branch    | Rebase on the integration branch, never merge the base into the feature branch.         |
| Red CI          | Never merge, never bypass. Fix the branch.                                              |
| Branch deletion | Always, immediately after merge.                                                        |

---

## 8. Environment flow: issue → dev → preprod → prod

This is the target model. It is **not** enforced today: `dev` and `preprod` do not exist yet,
and everything merges to `main`. Do not assume the branches are there — check
(`git branch -r`) before you branch. When they are created, this section becomes the rule.

```
GitHub Issue
    │
    ▼
feature/<id>-<slug>  ──PR──▶  dev        (integration, a draft is fine)
                                  │
                                  ▼  promote when CI is green and the feature is complete
                                preprod    (manual QA, staging, end-to-end runs)
                                  │
                                  ▼  promote only a stable, tagged version
                                main       (production; vX.Y.Z tag + GitHub Release)
```

| Stage       | Branch               | Purpose                                                               | Entry criteria                                           | Who promotes      |
| ----------- | -------------------- | --------------------------------------------------------------------- | -------------------------------------------------------- | ----------------- |
| Work        | `feature/*`, `fix/*` | One ticket                                                            | Issue exists                                             | The author        |
| Integration | `dev`                | Collect work that is complete but not yet validated in an environment | `pnpm check` green, PR approved                          | The author        |
| Staging     | `preprod`            | Manual testing, end-to-end runs with a real agent                     | Feature complete, `lou doctor` 5/5, a real run attempted | Reviewer / tester |
| Production  | `main`               | What ships                                                            | `preprod` validated, version bumped, tag `vX.Y.Z`        | Release manager   |

### Rules for this flow

| ID  | Rule                                                                                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-1 | A PR targets the integration branch, never production directly.                                                                                                             |
| G-2 | A promotion PR (`dev → preprod`, `preprod → main`) contains **no new code** — only what already passed. If code changes during promotion, it goes back to a feature branch. |
| G-3 | `main` only receives tagged, validated versions.                                                                                                                            |
| G-4 | A hotfix may branch from `main`, but must be merged back into `dev` and `preprod` in the same day, or the branches drift and the next promotion fights.                     |
| G-5 | Nothing reaches `prod` that was not tested in `preprod`.                                                                                                                    |

### Until the branches exist

- Branch from `main`, PR to `main`.
- Record the deviation in the feature record (`Environment` field).
- Do not create `dev` / `preprod` silently. Creating them is a decision, documented in a
  `chore:` PR that also updates this section.

---

## 9. Definition of Done (machine-checkable)

A change is done when **all** of the following are true. An agent must verify each line
before opening a PR; a reviewer must reject any PR where one is false.

```
[ ] 1. A failing test existed before the fix (E-1). The commit series shows it.
[ ] 2. `pnpm check` exits 0 locally.
[ ] 3. No new comment explains code (E-6). Only invariants carry one.
[ ] 4. Every new file follows the layout in §6.
[ ] 5. Every relative import ends in .ts (E-8).
[ ] 6. Conventional commit messages only (E-2).
[ ] 7. One ticket, one branch, one PR (E-3).
[ ] 8. Behaviour changes have a record in docs/features.md (§10), with a proof pointer.
[ ] 9. PR template fully filled: object, ticket, files, rationale.
[ ] 10. No unrelated file touched. `git diff --stat` matches the stated scope.
```

---

## 10. Feature documentation contract

`docs/features.md` is the register. One section per feature, newest first, with a stable ID
(`F-01`, `F-02`, …). A feature without a record is invisible to the next agent, and an
invisible feature will be broken by the next agent.

Every record **must** contain these fields, in this order:

| Field                  | Requirement                                                              |
| ---------------------- | ------------------------------------------------------------------------ |
| `id`                   | `F-NN`, stable, never reused                                             |
| `title`                | Short, imperative                                                        |
| `status`               | `shipped` / `in-progress` / `reverted`                                   |
| `commits`              | Hashes that implement it                                                 |
| `in plain words`       | Two sentences, **zero jargon**, understandable by a non-technical reader |
| `what it does`         | Technical description of the observable behaviour change                 |
| `why it matters`       | The user or product value                                                |
| `how it works`         | The mechanism, in 3–6 steps                                              |
| `problems encountered` | One row per problem: symptom, exact source, proof, resolution            |
| `proof`                | Test names or files that fail if the feature is removed                  |
| `environment`          | `dev` / `preprod` / `main`, plus any deviation from §8                   |

### Hard rules for the `problems encountered` table

This is the part that makes the register worth reading. Vague entries are rejected.

| Column     | What is required                                                         | What is rejected        |
| ---------- | ------------------------------------------------------------------------ | ----------------------- |
| Symptom    | What was observed, ideally the literal text                              | "it didn't work"        |
| Source     | `path:line`, a commit hash, or a log line                                | "somewhere in the code" |
| Proof      | A test name that fails without the fix, or a command and its two outputs | "I tested it"           |
| Resolution | What changed, in one sentence                                            | "fixed"                 |

**The proof must be reproducible.** If the proof is a test, name it. If it is a command,
give the command and both outputs. An entry whose proof cannot be re-run is not a record, it
is a rumour.

---

## 11. Bug records and the proof standard

Two places, two purposes:

| File               | Committed?           | Purpose                                                                    |
| ------------------ | -------------------- | -------------------------------------------------------------------------- |
| `docs/features.md` | Yes                  | The durable, reviewed narrative: what, why, problems, proof                |
| `ERRORS.md`        | No (`.gitignore:29`) | The raw local diagnostic log: full command output, environment, timestamps |

`ERRORS.md` is git-ignored on purpose: it holds noisy raw evidence that would pollute
history. But that means **the repository cannot rely on it**. Every proof that matters must
also appear inside the feature record, self-contained.

### Proof standard

An acceptable proof is one of:

1. A named test that fails when the fix is reverted.
2. A command pair: the failing invocation and the passing invocation, with both outputs.
3. A log excerpt that shows the defect and the corresponding corrected log line.

Anything else is not a proof. "It works now" is not a proof.

---

## 12. Agent procedure (follow in order)

```
1. READ      onboarding.md (this file) and docs/features.md.
2. LOCATE    the issue. If there is no issue, stop and ask for one (E-3).
3. BRANCH    from the integration branch: feature/<id>-<slug> or fix/<id>-<slug>.
4. REPRODUCE write the failing test first. Run it. See it fail. Record the output.
5. FIX       the smallest change that makes the test pass. Nothing else.
6. PROVE     `pnpm check` exits 0. Re-run the targeted test to confirm.
7. DOCUMENT  add or update the record in docs/features.md, including the proof.
8. COMMIT    atomic conventional commits. One idea each.
9. PUSH      and open a PR with the template fully filled.
10. REPORT   state exactly what changed, what was proven, and what remains unproven.
```

### Stop and ask a human when

| Condition                                              | Why                                          |
| ------------------------------------------------------ | -------------------------------------------- |
| The request has no issue                               | E-3 forbids untracked work                   |
| A gate, budget or policy rule blocks the change        | P-1, P-3, P-6 — never force through          |
| The fix requires deleting user work you did not create | Destructive and irreversible                 |
| A test cannot be written for the change                | E-1 cannot be satisfied; the design is wrong |
| Two invariants conflict                                | Only a human can rank them                   |
| You are about to bypass CI or protected branches       | P-1, G-1                                     |

### Never

- Never merge a red pipeline.
- Never disable a lint rule to make a gate pass. Fix the code.
- Never write a comment instead of extracting a name (E-6).
- Never claim a test passed without running it (P-2).
- Never commit `.freebuff/`, `.lou/runs/` or `ERRORS.md`.
- Never touch `main` directly.

---

## 13. Glossary

| Term              | Meaning                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| **Issue**         | A task as a GitHub issue, identified by number                                     |
| **PR**            | A proposal to merge code; Lou opens one, a human merges it                         |
| **Agent**         | One AI role with one job: planner, test designer, test writer, developer, reviewer |
| **Runtime**       | The tool that actually runs the agents: `opencode` (default) or `claude`           |
| **Verification**  | Lou runs the test command itself; a green run is proof, a claim is not             |
| **Sandbox**       | The fence confining every spawned command to the workspace root                    |
| **Policy engine** | The rulebook answering `ALLOW` / `DENY` / `ASK_HUMAN` before a command runs        |
| **Audit trail**   | Append-only log of every step, command and approval                                |
| **Constitution**  | The project's permanent rules in `.add/constitution.md`                            |
| **Gate**          | A point where the run pauses and waits for a human; never auto-approved            |
| **TDD**           | Tests are written before the code they test                                        |
| **Fail closed**   | When a check cannot decide, it refuses rather than proceeds                        |

---

## 14. Where to change this document

This file is part of the product. Improve it in a `docs:` PR, like code:

- A rule that no longer matches reality → change the rule and state what changed.
- A new invariant → add it with an ID, and cite the test that enforces it if one exists.
- A target that becomes real (for example `dev` is created) → move it from "target" to
  "enforced" in the same PR that creates it.
