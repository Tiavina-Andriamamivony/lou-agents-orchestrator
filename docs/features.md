# Feature Register

One record per feature that changed observable behaviour. Newest first. Stable IDs —
never reused, never renumbered. The contract for these records is
[`onboarding.md` §10](../onboarding.md).

A record without a reproducible proof is not a record.

| ID                                                                   | Title                                                  | Status  | Commits                              |
| -------------------------------------------------------------------- | ------------------------------------------------------ | ------- | ------------------------------------ |
| [F-06](#f-06-local-launcher-uses-a-runtime-that-can-transform-types) | Local launcher uses a runtime that can transform types | shipped | — (local launcher, outside the repo) |
| [F-05](#f-05-staging-is-verified-against-git)                        | Staging is verified against git                        | shipped | `ad8b8d2`                            |
| [F-04](#f-04-a-run-stops-when-the-developer-stops-working)           | A run stops when the developer stops working           | shipped | `d645d35`                            |
| [F-03](#f-03-a-reviewer-that-repeats-itself-goes-to-a-human)         | A reviewer that repeats itself goes to a human         | shipped | `9a002eb`                            |
| [F-02](#f-02-the-developer-receives-the-review-verdict)              | The developer receives the review verdict              | shipped | `7feb9ce`                            |
| [F-01](#f-01-a-sentence-can-never-reach-git-add)                     | A sentence can never reach `git add`                   | shipped | `21aee1f`                            |

---

## F-06 Local launcher uses a runtime that can transform types

| Field           | Value                                                                      |
| --------------- | -------------------------------------------------------------------------- |
| **id**          | F-06                                                                       |
| **status**      | shipped                                                                    |
| **commits**     | none — this is the local launcher `~/.lou/bin/lou`, outside the repository |
| **environment** | local development machine                                                  |

**In plain words.** The `lou` command on a developer's machine was crashing before it did
anything, whatever you asked it. It now starts correctly.

**What it does.** The launcher that runs the TypeScript sources chooses
`--experimental-transform-types` instead of `--experimental-strip-types`.

**Why it matters.** Without this, no command works at all — not even `lou --version`. Every
test of every other feature is blocked behind it.

**How it works.**

1. `~/.lou/bin/lou` shells out to the local Node binary with the CLI entry point.
2. The sources use TypeScript parameter properties (`constructor(private readonly child: …)`).
3. Node's strip-only mode cannot compile parameter properties; transform mode can.
4. The launcher now passes `--experimental-transform-types`.

**Problems encountered**

| Symptom                                                                                                                                        | Source                                                                                                                                                             | Proof                                                                                                            | Resolution                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Every command aborts: `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property is not supported in strip-only mode`     | `packages/core/command-runner/src/running-command.ts:11`, reached at import time from the CLI entry point                                                          | Command pair below                                                                                               | Launcher flag changed to `--experimental-transform-types` |
| The first diagnosis blamed PR #73, which was innocent: it had already converted the parameter properties (`d75aed7`) before switching the flag | `git log --oneline main..chore/quality-round-1 -- packages/core/command-runner/src/running-command.ts` → `d75aed7 refactor: declare constructor fields explicitly` | The branch is internally consistent; the crash came from running `main`-based sources with a strip-only launcher | Diagnosis corrected; no code change needed in #73         |

**Proof**

```bash
# Fails — strip-only mode cannot compile parameter properties
node --no-warnings --experimental-strip-types \
  apps/cli/src/cli.ts --version
# → SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript parameter property
#   is not supported in strip-only mode

# Passes — transform mode compiles them
node --no-warnings --experimental-transform-types \
  apps/cli/src/cli.ts --version
# → lou 0.7.1.0
```

**Caveat.** `~/.lou/current` is a symlink to the working tree, so the flag that works
depends on the checked-out branch: `main` still contains parameter properties and needs
`--experimental-transform-types`; `chore/quality-round-1` removed them and can run under
either flag.

---

## F-05 Staging is verified against git

| Field           | Value     |
| --------------- | --------- |
| **id**          | F-05      |
| **status**      | shipped   |
| **commits**     | `ad8b8d2` |
| **environment** | `main`    |

**In plain words.** Before saving the agent's work, Lou now asks git which files actually
changed. Files the agent claimed but never touched are ignored, and if nothing is real the
run stops instead of publishing an empty change.

**What it does.** `GitAdapter` gains `changedPaths()`, backed by
`git status --porcelain --untracked-files=all`. `publish()` stages only the intersection of
the claimed paths and the paths git can see, and fails the run when the intersection is
empty.

**Why it matters.** The only guarantee that the files an agent claimed were the files it
produced used to be the agent's own honesty, checked by parsing text it printed. Git becomes
the authority instead.

**How it works.**

1. Agents report `CHANGED:` paths; the orchestrator accumulates them.
2. Before staging, `claimablePaths()` reads `git.changedPaths()`.
3. It keeps only the claimed paths that git reports as changed.
4. An empty result fails the run with `the agents reported no file change git can see`.
5. A rename is reported by its new name, which is the one to stage.

**Problems encountered**

| Symptom                                                                                                                                   | Source                                                                                     | Proof                                                                                                                                                                        | Resolution                                         |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `CHANGED: none — commit #1 already implemented the foundation…` survived the placeholder filter and was handed to `git add` as a pathspec | `apps/cli/src/run/opencode-steps.ts` — `changedPaths()` split on commas before classifying | `apps/cli/test/opencode-steps.test.ts` → `drops a CHANGED line that opens with a placeholder and continues in prose`                                                         | Classification moved before the split (see F-01)   |
| An agent could claim any path and `git add` failed only at publish time, after the whole loop                                             | `packages/git/src/git-adapter.ts` — `stage(paths)` had no verification                     | `packages/git/test/git-adapter.test.ts` → `lists no changed path when the tree is clean`, `lists a file inside a new directory`, `reports a renamed file under its new name` | `changedPaths()` added to the port and the adapter |
| A brand new source file is untracked, so a plain `git status --porcelain` misses it                                                       | `packages/git/src/node-git-adapter.ts:54` — `changedPaths()`                               | `packages/git/test/git-adapter.test.ts` → `lists a file inside a new directory`                                                                                              | `--untracked-files=all`                            |
| Porcelain renames read `XY old -> new`; staging the old name fails                                                                        | `packages/git/src/node-git-adapter.ts` — `porcelainPath()`                                 | `packages/git/test/git-adapter.test.ts` → `reports a renamed file under its new name`                                                                                        | Only the new name is returned                      |

**Proof**

```
packages/git/test/git-adapter.test.ts
  lists no changed path when the tree is clean
  lists a modified file
  lists a file inside a new directory
  lists a deleted file
  reports a renamed file under its new name

packages/core/orchestrator/test/orchestrator.test.ts
  refuses to open a pull request when git sees none of the claimed files
  stages only the claimed files that git can see
```

Removing the intersection makes both orchestrator tests fail.

---

## F-04 A run stops when the developer stops working

| Field           | Value     |
| --------------- | --------- |
| **id**          | F-04      |
| **status**      | shipped   |
| **commits**     | `d645d35` |
| **environment** | `main`    |

**In plain words.** If the developer agent says "nothing to do" twice in a row, Lou stops and
asks a human instead of spending the rest of its budget asking again.

**What it does.** Two consecutive implementation attempts that report no changed file
escalate the run to `human-intervention`. A single empty attempt is tolerated, and the
counter resets on any attempt that reports work.

**Why it matters.** On a real ticket the developer kept answering "no edits required" while
the reviewer reported that six of seven subtasks were still missing. The loop had no way to
notice, so it ran until the iteration budget was exhausted — the worst possible outcome,
because it burned tokens and time to learn nothing.

**How it works.**

1. After every implementation, `checkProgress(note)` inspects `note.changedFiles`.
2. A non-empty list resets `stalledAttempts` to 0.
3. An empty list increments it; at `STALLED_ATTEMPT_LIMIT` (2) the run stops.
4. The stop reason names the count so the audit log explains itself.

**Problems encountered**

| Symptom                                                                                                                              | Source                                                                                             | Proof                                                                                                                              | Resolution                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Run ended `human-intervention` with reason `iteration budget exhausted for IMPLEMENTATION` after repeated "no edits required"        | `.lou/runs/run-1.jsonl` in the consumer project (`NeuraNote`), 6 review rounds, 4 without progress | `packages/core/orchestrator/test/orchestrator.test.ts` → `asks a human when the developer reports no change twice in a row`        | `checkProgress()` + `STALLED_ATTEMPT_LIMIT`                                                                         |
| A single empty attempt is legitimate — an agent may judge it has nothing to add — so stopping on the first would be a false positive | `packages/core/orchestrator/src/orchestrator.ts:243` — `checkProgress()`                           | `asks a human when the developer reports no change twice in a row` vs `keeps going when an empty attempt is followed by real work` | The threshold is two, and the counter resets on real work                                                           |
| The test fake returned one fixed change note, so a scripted empty attempt was impossible                                             | `packages/core/orchestrator/test/fake-steps.ts`                                                    | Compile failure of the new tests before the fake was extended                                                                      | The fake gained a queue of change notes; parameters moved into an options object to respect the four-argument limit |

**Proof**

```
packages/core/orchestrator/test/orchestrator.test.ts
  asks a human when the developer reports no change twice in a row
  keeps going when an empty attempt is followed by real work
```

---

## F-03 A reviewer that repeats itself goes to a human

| Field           | Value     |
| --------------- | --------- |
| **id**          | F-03      |
| **status**      | shipped   |
| **commits**     | `9a002eb` |
| **environment** | `main`    |

**In plain words.** If the reviewer rejects the work twice with exactly the same complaint,
Lou hands the decision to a human instead of asking the developer again.

**What it does.** Two consecutive `CHANGES_REQUESTED` decisions with the same normalized
reason escalate to `human-intervention`, with the reason carried into the stop message.

**Why it matters.** An agent that cannot satisfy a reviewer will reproduce the same refusal
until the budget dies. On the reference run the reviewer sent six rounds of "only subtask 1.1
landed", and the loop only stopped because the budget ran out, not because anything changed.

**How it works.**

1. Every refusal reason is trimmed and lowercased.
2. `repeatReview(reason)` compares it with the previous one and stores it.
3. Two consecutive identical reasons stop the run.
4. A reviewer that keeps moving — a different reason each round — is still trusted to
   exhaust the budget.

**Problems encountered**

| Symptom                                                                 | Source                                                                  | Proof                                                                                                                      | Resolution                                     |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Six identical review rounds, no escalation                              | `.lou/runs/run-1.jsonl` (`REASON: only subtask 1.1 landed` repeated)    | `packages/core/orchestrator/test/orchestrator.test.ts` → `asks a human when the reviewer sends back the same reason twice` | `repeatReview()` guard in `applyVerdict`       |
| Naive string equality would escalate on harmless formatting differences | `packages/core/orchestrator/src/orchestrator.ts:313` — `repeatReview()` | Same test, plus `keeps retrying while the reviewer keeps changing its reason`                                              | Compare trimmed, lowercased, non-empty reasons |
| Escalating on every repeat would block legitimate progress              | `packages/core/orchestrator/test/orchestrator.test.ts:239`              | `keeps retrying while the reviewer keeps changing its reason` → `pr-created`, 3 implementations                            | Only consecutive identical reasons escalate    |

**Proof**

```
packages/core/orchestrator/test/orchestrator.test.ts
  asks a human when the reviewer sends back the same reason twice
  keeps retrying while the reviewer keeps changing its reason
```

---

## F-02 The developer receives the review verdict

| Field           | Value     |
| --------------- | --------- |
| **id**          | F-02      |
| **status**      | shipped   |
| **commits**     | `7feb9ce` |
| **environment** | `main`    |

**In plain words.** When work comes back for changes, the developer agent is now told what
the reviewer complained about, which attempt it is on, and what it already delivered. Before
this, it received exactly the same instructions as the first time and had no way to know what
was wrong.

**What it does.** `implement()` takes an `ImplementInput` — plan, issue, review note, attempt
number, already-delivered files — instead of a bare `PlanDraft`. The developer prompt gains a
review section when a review sent the attempt back.

**Why it matters.** This is the root cause of the wasted rounds: a retry with an identical
prompt can only produce an identical answer. Telling the agent what failed is the difference
between a retry and a rerun.

**How it works.**

1. The orchestrator stores the last `ReviewNote` (verdict + reason) when a review fails.
2. `implement()` passes it in `ImplementInput`, along with the attempt number and the files
   already delivered.
3. The prompt builder adds a section: verdict, reason, previous deliveries, ticket number.
4. The section instructs the developer that disagreeing means saying so, not returning
   nothing.

**Problems encountered**

| Symptom                                                                                                     | Source                                                                                             | Proof                                                                                                                                                     | Resolution                                                  |
| ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Every retry used a prompt identical to the first attempt; the reviewer's reason never reached the developer | `packages/core/orchestrator/src/types.ts:30` — `implement(plan: PlanDraft)` carried no review data | `apps/cli/test/opencode-steps.test.ts` → `tells the developer why the reviewer sent the attempt back`                                                     | `ImplementInput` introduced and threaded through the prompt |
| A retry could return nothing with no explanation, which the orchestrator could not distinguish from success | `apps/cli/src/run/opencode-steps.ts` — developer prompt                                            | `apps/cli/test/opencode-steps.test.ts` → `refuses to let a retry return nothing without an explanation`                                                   | The review section requires an explicit disagreement        |
| The developer had no way to reread the ticket it was working on                                             | `packages/core/orchestrator/src/types.ts` — `ImplementInput`                                       | `tells the developer which attempt it is on`, `lists what the earlier attempt already delivered`, `says the ticket number so the developer can reread it` | Issue, attempt and delivered files included                 |
| The first attempt must not show a review section (there is no review yet)                                   | `packages/core/orchestrator/src/types.ts`                                                          | `gives the developer the plan on the first attempt and no review section`                                                                                 | The section is conditional on a review note                 |

**Proof**

```
apps/cli/test/opencode-steps.test.ts
  tells the developer why the reviewer sent the attempt back
  tells the developer which attempt it is on
  lists what the earlier attempt already delivered
  says the ticket number so the developer can reread it
  gives the developer the plan on the first attempt and no review section
  refuses to let a retry return nothing without an explanation
```

---

## F-01 A sentence can never reach `git add`

| Field           | Value     |
| --------------- | --------- |
| **id**          | F-01      |
| **status**      | shipped   |
| **commits**     | `21aee1f` |
| **environment** | `main`    |

**In plain words.** When an agent answers "no files changed" in a full sentence, Lou now
recognises the sentence and ignores it, instead of treating part of the sentence as a file
name.

**What it does.** A `CHANGED:` value is classified as a whole before it is split. Anything
carrying a prose marker is dropped entirely; only a clean value is split on commas and
stripped of state annotations.

**Why it matters.** A sentence fragment reaching `git add` fails the publish step at the end
of a long run — the most expensive possible place to fail.

**How it works.**

1. `candidatePaths()` trims the value and rejects an exact placeholder.
2. `isProse()` rejects the whole value when it contains `—`, `–`, `-`, `;` or a double
   space, or when its first word is a placeholder word.
3. Only a clean value is split on commas.
4. Each fragment loses a trailing state annotation such as `(modified)` or `(deleted)`.

**Problems encountered**

| Symptom                                                                                                                                            | Source                                                                     | Proof                                                                                                                           | Resolution                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `none — commit #1 (72933b0) already implemented the pnpm foundation; verified green, no edits required` passed the placeholder filter              | `apps/cli/src/run/opencode-steps.ts` — filter compared seven exact strings | `drops a CHANGED line that opens with a placeholder and continues in prose`                                                     | Whole-value prose classification (see below)       |
| Splitting on commas first produced `no edits required` as a standalone path, because the fragment lost the `;` that would have marked the sentence | `apps/cli/src/run/opencode-steps.ts:69` — `candidatePaths()`               | `apps/cli/test/opencode-steps.test.ts` → the placeholder test failed with `expected [ 'no edits required' ] to deeply equal []` | Classification moved before the split              |
| Parenthesised placeholders such as `(none — verified existing commit 72933b0)` also reached staging                                                | `apps/cli/src/run/opencode-steps.ts:57` — `isProse()`                      | `drops a parenthesised placeholder that trails off into a sentence`                                                             | Same classification path                           |
| A legitimate multi-path line (`package.json, pnpm-lock.yaml, README.md`) must still split                                                          | `apps/cli/src/run/opencode-steps.ts:69`                                    | `splits a CHANGED line that lists several paths at once`, `keeps the real paths next to a placeholder`                          | Prose markers are sentence punctuation, not commas |

**Proof**

```
apps/cli/test/opencode-steps.test.ts
  drops a CHANGED line that is a placeholder rather than a path
  keeps the real paths next to a placeholder
  drops a CHANGED line that opens with a placeholder and continues in prose
  drops a parenthesised placeholder that trails off into a sentence
  splits a CHANGED line that lists several paths at once
  strips the state annotation an agent appends to a path
  keeps the real paths of a sentence that also announces no change
  keeps a path that contains a dot and a dash
```

---

## Adding a record

Copy the shape of the simplest record above. Required fields are listed in
[`onboarding.md` §10](../onboarding.md). Minimum acceptable entry in `problems encountered`:

| Symptom                   | Source                       | Proof                                                                       | Resolution   |
| ------------------------- | ---------------------------- | --------------------------------------------------------------------------- | ------------ |
| the literal observed text | `path:line` or a commit hash | a test name that fails without the fix, or a command pair with both outputs | one sentence |

If you cannot fill the `Proof` column, the feature is not done.
