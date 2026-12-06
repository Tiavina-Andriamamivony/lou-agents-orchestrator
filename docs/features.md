# Feature Register

One record per feature that changed observable behaviour. Newest first. Stable IDs —
never reused, never renumbered. The contract for these records is
[`onboarding.md` §10](../onboarding.md).

A record without a reproducible proof is not a record.

| ID                                                                   | Title                                                  | Status  | Commits                              |
| -------------------------------------------------------------------- | ------------------------------------------------------ | ------- | ------------------------------------ |
| [F-15](#f-15-the-runtime-flag-reaches-the-run-it-names)              | The runtime flag reaches the run it names              | shipped | `bbeb092`                            |
| [F-14](#f-14-the-pull-request-closes-the-ticket)                     | The pull request closes the ticket                     | shipped | `dcdb177`                            |
| [F-13](#f-13-the-copy-key-copies)                                    | The copy key copies                                    | shipped | `43ed851`                            |
| [F-12](#f-12-lou-sets-up-the-tests-when-the-project-has-none)        | Lou sets up the tests when the project has none        | shipped | `f7f9067`                            |
| [F-11](#f-11-a-ticket-carries-itself-to-a-pull-request)              | A ticket carries itself to a pull request              | shipped | `c688ee1`, `5f613b1`                 |
| [F-10](#f-10-lou-states-its-version-once)                            | Lou states its version once                            | shipped | `c688ee1`                            |
| [F-09](#f-09-a-session-answers-every-question-it-is-asked)           | A session answers every question it is asked           | shipped | `9f8f420`                            |
| [F-08](#f-08-the-opencode-adapter-speaks-the-language-of-opencode)   | The opencode adapter speaks the language of opencode   | shipped | `4d78d7d`                            |
| [F-07](#f-07-a-terminal-native-tui-makes-every-run-inspectable)      | A terminal-native TUI makes every run inspectable      | shipped | `6796214`, `d0cce10`                 |
| [F-06](#f-06-local-launcher-uses-a-runtime-that-can-transform-types) | Local launcher uses a runtime that can transform types | shipped | — (local launcher, outside the repo) |
| [F-05](#f-05-staging-is-verified-against-git)                        | Staging is verified against git                        | shipped | `ad8b8d2`                            |
| [F-04](#f-04-a-run-stops-when-the-developer-stops-working)           | A run stops when the developer stops working           | shipped | `d645d35`                            |
| [F-03](#f-03-a-reviewer-that-repeats-itself-goes-to-a-human)         | A reviewer that repeats itself goes to a human         | shipped | `9a002eb`                            |
| [F-02](#f-02-the-developer-receives-the-review-verdict)              | The developer receives the review verdict              | shipped | `7feb9ce`                            |
| [F-01](#f-01-a-sentence-can-never-reach-git-add)                     | A sentence can never reach `git add`                   | shipped | `21aee1f`                            |

---

## F-15 The runtime flag reaches the run it names

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-15                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `bbeb092` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** `--runtime` was parsed, validated and dropped. `lou run 80 --runtime
claude` still went through the opencode gate — if opencode was missing, the command
refused before starting — and the agents ran on opencode whatever the user asked for.

**What it does.**

- The opencode install is required only when the run will use opencode: the gate follows
  the **effective runtime**.
- The runtime travels into the run options, so `--runtime claude` builds a
  `ClaudeCodeRuntime` and `--runtime opencode` an `OpenCodeRuntime`.
- The default is untouched: no flag means opencode, and the gate stays exactly as it was.

**Why it matters.** A flag that is accepted but ignored is worse than a flag that does not
exist: the user reads the help, believes the run happens on the runtime they chose, and
gets another one. The same rule as everywhere else in Lou — a promise that is made is a
promise that is kept.

**How it works.**

1. `apps/cli/src/cli.ts` — `buildRunOptions()` carries the runtime, `needsOpenCode()` gates
   on the effective runtime.
2. `apps/cli/src/run/run-command.ts` — the run options are exported under the name they
   carry, so the CLI can build them.

**Problems encountered**

| Symptom                           | Source                                                          | Proof                                                                                | Resolution                             |
| --------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| A claude run demanded opencode    | `apps/cli/src/cli.ts` — the gate ran before the flags were read | `apps/cli/test/cli.test.ts` → `does not send a claude run through the opencode gate` | The gate follows the effective runtime |
| The runtime never reached the run | `apps/cli/src/cli.ts` — the options were built without it       | `apps/cli/test/cli.test.ts` → `forwards the runtime the flags selected into the run` | The options carry the runtime          |
| The default could have drifted    | the runtime is optional                                         | `apps/cli/test/cli.test.ts` → `leaves the runtime unset when the flags chose none`   | No flag means opencode, as before      |

**Proof**

```
apps/cli/test/cli.test.ts   33 tests — the gate, the forwarding, the default
```

```text
$ lou run 80 --runtime claude
(no opencode gate, the Claude Code runtime runs the agents)
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-14 The pull request closes the ticket

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-14                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `dcdb177` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** Lou opened the pull request but never closed the ticket it came from.
The body carried the ticket as a reference — `#80 — fix(release): …` — and a reference is
not a closure. The proof run had to close issue #80 by hand after merging pull request
#91.

**What it does.**

- The body starts with `Closes #<issue number>` on its own line, where GitHub expects the
  closing keyword.
- Everything else stays: the ticket line remains a human-readable reference, and the
  summary, the plan, the tests and the review are untouched.
- A named test reads the body the orchestrator sends and proves the keyword is there.

**Why it matters.** A ticket that stays open after its code is delivered makes the board
lie: the work is done, the ticket says it is not. The whole promise of Lou is that a
ticket travels to delivered code — the last step of that journey is the ticket closing
itself.

**How it works.**

1. `packages/core/orchestrator/src/pr-body.ts` — `buildPullRequestBody()` writes the
   closing keyword before the ticket section.
2. `packages/core/orchestrator/src/orchestrator.ts` — the body the orchestrator sends to
   `GitHubAdapter.createPullRequest()` is the one the builder produced.

**Problems encountered**

| Symptom                                         | Source                                                           | Proof                                                                                                           | Resolution                                          |
| ----------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| The ticket stayed open after its code landed    | `packages/core/orchestrator/src/pr-body.ts` — no closing keyword | `packages/core/orchestrator/test/orchestrator.test.ts` → `closes the ticket the pull request came from`         | The body carries `Closes #<number>`                 |
| The body could have lost its readable reference | the ticket line and the closing keyword are the same fact        | `packages/core/orchestrator/test/orchestrator.test.ts` → `composes the pull request body from the run outcomes` | The reference stays, the keyword is added beside it |

**Proof**

```
packages/core/orchestrator/test/orchestrator.test.ts   37 tests — the body carries the keyword
```

```text
$ gh issue list --state open
(empty — issue #100 closed itself when pull request #101 merged)
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-13 The copy key copies

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-13                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `43ed851` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** The footer of the run inspector said `c Copy`. Pressing `c` printed
"Copied the visible panel to the terminal clipboard." — and nothing was sent. The user
pressed the key, read a promise, and pasted nothing.

**What it does.**

- The visible panel goes to the terminal with the **OSC 52** sequence, the standard way for a
  terminal application to put something in the clipboard.
- What is copied is the text the user sees: the rendered frame, without the colour codes.
- The status line says what actually happened: the panel was **sent** to the terminal
  clipboard. A terminal that does not implement OSC 52 ignores the sequence, and the
  application cannot know — so it does not claim a copy it cannot prove.
- The reducer stays pure: the key press asks for a copy, the application performs it.

**Why it matters.** It is the kind of small lie that costs the most: a user who trusts the
first message stops checking the interface, and the interface stops being worth reading.
Every other promise of this product is checked before it is made — the same has to be true
of the status line.

**How it works.**

1. `apps/cli/src/tui/clipboard.ts` — `clipboardSequence()` builds the OSC 52 sequence with
   the text in base64, `plainText()` strips the colour codes from the frame.
2. `apps/cli/src/tui/terminal.ts` — `copyToClipboard()` writes the sequence to the terminal.
3. `apps/cli/src/tui/app/state.ts` and `apps/cli/src/tui/app/reducer.ts` — the `c` key
   increments a counter, the request the application watches.
4. `apps/cli/src/tui/app/tui-app.ts` — when the counter changes, the application sends the
   frame it just rendered.

**Problems encountered**

| Symptom                                                       | Source                                                                    | Proof                                                                                                | Resolution                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| The key promised a copy and copied nothing                    | `apps/cli/src/tui/app/reducer.ts` — the status line was the whole feature | `apps/cli/test/tui/reducer.test.ts` → `asks for a copy of the visible panel when c is pressed`       | The reducer asks; the application sends           |
| The copied text would have carried the colour codes           | the frame is painted with ANSI sequences                                  | `apps/cli/test/tui/clipboard.test.ts` → `copies the visible text without the colour codes`           | The codes are stripped before the text is encoded |
| A text with accents or symbols would have broken the sequence | the sequence carries raw bytes                                            | `apps/cli/test/tui/clipboard.test.ts` → `encodes the text in base64, so no byte breaks the sequence` | The text is encoded in base64                     |

**Proof**

```
apps/cli/test/tui/clipboard.test.ts   3 tests — the sequence, the encoding, the plain text
apps/cli/test/tui/terminal.test.ts    1 test  — the terminal receives the sequence
apps/cli/test/tui/reducer.test.ts    13 tests — the key press asks, and says what it did
```

```text
$ lou inspect 80
  ... press c ...
  Sent the visible panel to the terminal clipboard.
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-12 Lou sets up the tests when the project has none

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-12                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `f7f9067` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** A project that has no test command yet — or whose tests already fail —
made `lou run` refuse to start. Nothing was run and nothing was spent:

```text
Preflight failed — nothing was run and nothing was spent.
  ✖  Test verification — the test command exited 1
     → Fix the test script so it actually runs and proves the build.
```

The remedy was written for a human, but the work was Lou's. Setting up a test harness and
writing the first tests is exactly what the test agent is for. The pipeline never got there:
the preflight stopped the run before the agent existed. A green project could be worked on; a
brownfield project could not.

**What it does.**

- **The environment blocks the run. The project is Lou's job.** The GitHub CLI, the agent
  runtime and the Git repository stay blocking: if they are broken, the run stops and says
  why. The state of the project's tests is a note, not a wall.
- The **baseline** — the command, the result and the tail of its output, with the secrets
  redacted — reaches the three agents that have to act on it: the planner, because the setup
  of the harness belongs in the plan; the test writer, because it writes the harness and the
  tests; the developer, because it has to bring the suite to green.
- The human **sees the baseline at the gate**, so they can reject the run if they do not want
  Lou to touch the project's tests.
- The promise at the end is unchanged: **no pull request without a green suite**. A suite that
  never goes green loops back to the implementation until the iteration budget is spent, and
  the run ends asking a human. "Verification over trust" is not weakened — it is applied at
  the moment it matters.

**Why it matters.** The product exists to carry a ticket to delivered code. Half of the
projects a team owns have no test suite yet, or a red one. Refusing to work on them is not
governance, it is a refusal to do the job.

**How it works.**

1. `apps/cli/src/run/run-preflight.ts` — the verification finding is advisory, and
   `runPreflight` returns the baseline: the command, the exit code, the reason and the
   redacted tail of the output. A project with no test script gets a baseline too, so the
   agents see the absence as well as the failure.
2. `apps/cli/src/run/baseline-prompt.ts` — one section that carries the baseline into a
   prompt, with the instruction of the role that reads it.
3. `apps/cli/src/run/opencode-steps.ts` — the planner, the test writer and the developer
   prompts carry the section. The harness instruction now starts from the stack of the
   project — its languages, its build files, its package manager — not from `package.json`.
4. `apps/cli/src/run/terminal-keeper.ts` — the gate shows the baseline to the human.
5. `apps/cli/src/run/run-command.ts` — the wiring: the preflight outcome feeds the steps and
   the keeper, and the audit trail records what was not ready.

**Problems encountered**

| Symptom                                                                          | Source                                                                               | Proof                                                                                                                     | Resolution                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| The preflight stopped the run before a single agent had run                      | `apps/cli/src/run/run-preflight.ts` — the verification finding was `blocking`        | `apps/cli/test/run-preflight.test.ts` → `never blocks the run on the state of the project tests`                          | The verification is advisory; the environment checks stay blocking       |
| The agents were told to set a harness up, but not what the test command had said | `apps/cli/src/run/opencode-steps.ts` — the harness instruction was static            | `apps/cli/test/opencode-steps.test.ts` → `tells the test writer what the failing test command said`                       | The baseline is part of the prompt                                       |
| The baseline could carry a secret the test command printed                       | the output of the project test command                                               | `apps/cli/test/run-preflight.test.ts` → `redacts the secrets the failing test command printed`                            | The output goes through the secret redactor and is cut to its last lines |
| The audit trail said the preflight was fine, and hid the red suite               | `apps/cli/src/run/run-command.ts` — the reason was only written when the run stopped | `apps/cli/test/run-command.test.ts` → `records the preflight verdict and keeps the run alive when the project tests fail` | The reason lists every finding, blocking or not                          |

**Proof**

```
apps/cli/test/run-preflight.test.ts   17 tests — the environment blocks, the project does not
apps/cli/test/opencode-steps.test.ts  27 tests — the baseline reaches the three agents
apps/cli/test/terminal-keeper.test.ts   4 tests — the human sees the baseline at the gate
apps/cli/test/run-wiring.test.ts      31 tests — the real wiring, including the green promise
apps/cli/test/run-command.test.ts     69 tests — the run survives a red suite, and refuses a broken environment
```

```text
$ lou run 12
  ⚠  Test verification — the test command exited 1
     → Nothing to fix by hand: Lou hands this failure to the test agent, which sets the harness up and brings the suite to green.

  Preflight notes — the run continues.
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-11 A ticket carries itself to a pull request

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-11                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `c688ee1` (the work Lou delivered), `5f613b1` (the fix the proof forced)         |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** Until 4 December 2026, the product had never carried a ticket to a
pull request on its own. Every guarantee — the state machine, the two human gates, the
audit trail, the reviewer, the sandbox, the policy engine — had only ever been exercised
against fakes. On that day, `lou run 80` did the whole thing for real: it read a GitHub
issue, planned it, waited for a human, wrote the tests first, implemented the fix, ran the
test command itself, asked a reviewer, waited for a human again, committed, pushed and
opened pull request #91.

**What it does.**

- Nothing new. This record is the proof that the machinery already built does what it
  claims. The only code change it forced is the one in the "problems encountered" table
  below.
- The run is reproducible: the ticket, the model, the command and the evidence are all
  written down here.

**Why it matters.** A green test suite is not evidence. The suite was green while `lou run`
was structurally unable to open a pull request, because every test injected a fake git
adapter. The product promise — "opencode executes, Lou orchestrates" — is a promise about
what happens when a real agent is let loose on a real ticket, with a real human at the
gates. Until that happens, the promise is a hypothesis.

**How it works.**

1. `lou run 80 --model opencode/deepseek-v4.1-flash-free` — the free model was used
   because the default one is out of credits (`provider.quota`).
2. The planner read the issue and wrote the plan; the first human gate approved it.
3. The test designer wrote the acceptance cases; the test writer wrote
   `apps/cli/test/version.test.ts`, which failed before the fix.
4. The developer removed the duplicated version; Lou ran the project test command itself
   and got a green verdict.
5. The reviewer read the diff and returned `APPROVED`; the second human gate approved the
   pull request.
6. The git adapter committed, pushed and the GitHub adapter opened #91.

**Problems encountered**

| Symptom                                                                         | Source                                                                                                  | Proof                                                                             | Resolution                                                                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| The preflight refused to start: `Test verification — the test command exited 1` | `apps/cli/test/performance.test.ts` — absolute budgets (600 µs, 150 µs, 60 µs, 30 µs) on a busy machine | `apps/cli/test/performance.test.ts` → `gives a slower machine a bigger budget`    | The budgets follow the speed of the machine, measured next to the code under test (`5f613b1`) |
| The integration tests timed out at the 5 s default while the machine was busy   | `apps/cli/test/run-wiring.test.ts` — 28 tests that spawn real git processes                             | the same suite, green on a quiet machine, red under load                          | One suite-level timeout that fits what the suite does                                         |
| The first attempt created the pull request and was killed one second later      | the harness timeout of the shell that ran it                                                            | the pull request existed, the audit trail had no `pr_created` and no summary file | The run was repeated from a clean tree; the evidence below is the complete one                |
| A strong local model spent 30 minutes in the planner and returned no plan       | the planner prompt and the model                                                                        | `Run failed: planner output must contain PLAN_TITLE: <value>` after 30 minutes    | The free model planned in 33 seconds                                                          |
| The pull request body did not close the ticket                                  | the body template of the pull request                                                                   | the pull request body names the ticket but has no `Closes #80`                    | The ticket was closed by hand; the template still has to be fixed                             |

**Proof**

```
.lou/runs/run-80.jsonl        176 events — the whole history of the ticket, append-only
.lou/runs/run-80.summary.json status pr-created, 2 522 input tokens, 552 output tokens
```

```text
$ tail -5 .lou/runs/run-80.jsonl
2026-12-04T15:21:37 review_finished  success
2026-12-04T15:21:37 human_approval  human
2026-12-04T15:21:45 git_commit
2026-12-04T15:21:49 git_push
2026-12-04T15:21:53 pr_created
```

```text
$ lou inspect 80
▍ LOU / RUNS / run-80
  fix(release): the version of Lou is defined twice and the two values disagree

  ✓ SUCCESS   ·   15m 17s   ·   5 agents   ·   3.1k tokens
```

The pull request: <https://github.com/Tiavina-Andriamamivony/lou-agents-orchestrator/pull/91>
— opened by Lou, four files changed, a conventional commit
(`fix(release): read the Lou version from one manifest`), the review verdict recorded in
the body, and the ticket closed.

**What this does not prove.** One run, on one machine, with one runtime and one model. The
agent output parsing (`CHANGED:`, `SUMMARY:`, `VERDICT:`) still mostly sees the format it
expects. The Claude Code runtime has still never completed a real call. The pipeline has
not been run on more than one ticket at a time, and no cost budget has ever been reached
on purpose.

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-10 Lou states its version once

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-10                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `c688ee1` (the fix and its test)                                                 |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** The version of Lou was written in two places, and the two places
disagreed. The root manifest said `0.1.0`; the manifest of the package that actually ships
the binary said `0.7.1.0`. `lou --version` printed the second one, so the first was a lie
nobody ever saw reported — and any release automation reading the root manifest would have
published the wrong number.

**What it does.**

- The root `package.json` declares no version at all. One source of truth is left:
  `apps/cli/package.json`, the manifest of the package that ships the `lou` binary.
- `lou --version` reads that manifest and prints its value.
- A named test — `apps/cli/test/version.test.ts` — fails if the duplication comes back. It
  asserts that the root manifest declares no `version`, that `lou --version` prints the
  manifest value, and that the README and the onboarding document quote it.

**Why it matters.** Two sources of truth for one fact is a bug that no reader can see and
every release can ship. The number a reader of the repository sees first was the wrong one.

**How it works.**

1. `package.json` — the root manifest loses its `version` field. It is a private workspace
   manifest; nothing publishes it.
2. `apps/cli/src/cli.ts` — `readVersion()` already read `apps/cli/package.json`, through
   `new URL('../package.json', import.meta.url)`. It did not change.
3. `apps/cli/test/version.test.ts` — the guard: it reads both manifests, runs `lou
--version` through `runCli()`, and checks the two documents.
4. `README.md` and `onboarding.md` — the version they quote is now the version that is
   shipped.

**Problems encountered**

| Symptom                                                                                                                            | Source                                                                      | Proof                                                          | Resolution                                             |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------ |
| The agent added the row of its own record to the register and never wrote the record, and the edit stayed outside the pull request | the developer agent edited `docs/features.md` after staging the other files | pull request #91 contains four files and no record             | The record was completed by hand and shipped with F-11 |
| The bug was invisible to the suite                                                                                                 | nothing asserted that the two manifests agreed                              | `apps/cli/test/version.test.ts` fails on the old root manifest | The test is the proof and the guard                    |

**Proof**

```
apps/cli/test/version.test.ts   1 test — one source of truth for the version
```

```text
$ lou --version
lou 0.7.1.0

$ cat package.json | grep version
(no output)
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-10 Lou states its version once

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-10                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `c688ee1` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** Two files in the repository claimed to hold Lou's version and they
disagreed. The file at the top said `0.1.0`; the file of the package that actually ships the
`lou` command said `0.7.1.0`. A reader opening the repository saw a number that no user of
Lou could ever obtain. Now one file says it: the manifest of the package that ships the
command.

**What it does.**

- The root `package.json` no longer declares a `version`. The root is a private workspace
  root; it has no release of its own to number.
- `apps/cli/package.json` — the package that ships the `lou` binary — is the only file where
  the version is written: `0.7.1.0`.
- `lou --version` prints exactly that value. The reading path did not change; what changed is
  that no other file contradicts it any more.
- A test watches the duplication. If a second `version` comes back, or if the documentation
  drifts to another number, the suite fails.
- The README and the onboarding document state the real version, and the onboarding no longer
  lists the contradiction among the open defects.

**Why it matters.** Release automation reads the root manifest. It published `0.1.0` — a
version nobody could install. The test suite stayed green over it, because nothing asserted
that the two files agreed; the duplication was invisible until a human read both. The number
of the product is a promise, and it is now written once, in the place the shipped binary reads
it.

**How it works.**

1. `apps/cli/package.json` holds `"version": "0.7.1.0"`. It is the manifest of the package
   that installs the `lou` binary, so it is the manifest that travels with the binary: the
   installer extracts the whole repository archive, and the launcher runs
   `apps/cli/src/cli.ts` out of it.
2. `package.json` (repository root) declares no `version` at all — the root is private and is
   never published, so it has no version of its own to declare.
3. `readVersion()` in `apps/cli/src/cli.ts` reads `new URL('../package.json', import.meta.url)`
   — the CLI manifest, next to the source it is read from. It prints that value, or `0.0.0` if
   the manifest ever loses it.
4. `apps/cli/test/version.test.ts` asserts the whole chain: the root manifest has no
   `version`, the CLI manifest has one, `lou --version` prints exactly that value, and the
   README and the onboarding document quote it.
5. `onboarding.md` §3 states the single source, and the open-defect table drops the row that
   described the contradiction.

**Problems encountered**

| Symptom                                                                                                                                                                            | Source                                                                                                        | Proof                                                                                                                                                                                                                                                   | Resolution                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `package.json` says `"version": "0.1.0"`, `apps/cli/package.json` says `"version": "0.7.1.0"`; release automation reading the root manifest publishes a version nobody can install | `package.json:3` and `apps/cli/package.json:3` before `c688ee1`; the defect was listed in `onboarding.md:111` | `apps/cli/test/version.test.ts` → `version > keeps a single source of truth for the Lou version` — with `"version": "0.1.0"` put back in the root manifest: `AssertionError: expected { …(10) } to not have property "version"` / `+ Received: "0.1.0"` | The root manifest declares no version; `apps/cli/package.json` is the only place the number is written |
| The README quoted `0.7.0.0` — four times — while the binary printed `0.7.1.0`                                                                                                      | `README.md:113`, `README.md:121`, `README.md:332`, `README.md:347` before `c688ee1`                           | the same test — `expect(readme).toContain(String(cliManifest.version))`: `AssertionError: expected '<p align="center">\n  <img src="publi…' to contain '0.7.1.0'`                                                                                       | The four references quote `0.7.1.0`, the version the binary prints                                     |
| The onboarding document still listed the contradiction among the open defects, so the next agent read a defect that no longer exists                                               | `onboarding.md:111` — the row "Root `package.json` reports `version: 0.1.0` …"                                | `grep -n '0.1.0' onboarding.md` returned `111:…` before `c688ee1` and returns nothing after it                                                                                                                                                          | The row is gone; §3 states the single source of truth                                                  |

**Proof**

```
apps/cli/test/version.test.ts   1 test — version > keeps a single source of truth for the Lou version
```

```text
$ pnpm --filter @lou/cli exec vitest run test/version.test.ts
✓ test/version.test.ts (1 test)

$ node --no-warnings --experimental-transform-types apps/cli/src/cli.ts --version
lou 0.7.1.0

$ grep '"version"' package.json apps/cli/package.json
apps/cli/package.json:3:  "version": "0.7.1.0",
```

The same test fails the moment either half of the duplication comes back:

```text
$ # duplication back: put "version": "0.1.0" back in the root manifest
$ pnpm --filter @lou/cli exec vitest run test/version.test.ts
FAIL  test/version.test.ts > version > keeps a single source of truth for the Lou version
AssertionError: expected { …(10) } to not have property "version"
+ Received: "0.1.0"

$ # documentation back: put "0.7.0.0" back in the README
$ pnpm --filter @lou/cli exec vitest run test/version.test.ts
FAIL  test/version.test.ts > version > keeps a single source of truth for the Lou version
AssertionError: expected '<p align="center">\n  <img src="publi…' to contain '0.7.1.0'
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-09 A session answers every question it is asked

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-09                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `9f8f420` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** `lou run` could ask one question per session. The human gate — the
last line of defence of the product — was a single question with a timeout: the first
answer was read, the reader was destroyed, and every later question came back empty. An
empty answer is a refusal, so the run stopped at the first gate it could not answer.

**What it does.**

- One reader serves the whole session. Every question the run asks — the clarifications,
  the plan gate, the publish gate — gets its own answer.
- The answers that arrived before the question was asked are kept, not dropped. A piped
  session (`printf 'y\ny\n' | lou run 80`) now answers every gate.
- When the input ends, the answer is empty: a closed session refuses, it does not hang.
- The question is written to the output before the answer is read, so the person sees
  what they are answering.

**Why it matters.** The human gate is not a form to fill once; it is the boundary the
whole product leans on. A gate that can only be answered once is not a gate, and a CLI
that cannot be scripted is not the scriptable CLI the product promises.

**How it works.**

1. `apps/cli/src/ux/terminal-asker.ts` — `TerminalAsker` reads the lines of one input
   with one readline interface, keeps them in a queue, and hands them out one by one.
   The interface is created in non-terminal mode: the terminal keeps its own echo, and
   the prompt is written by the asker.
2. `sharedAsk()` / `closeSharedAsker()` — one asker per CLI session, created on the first
   question and closed when the command ends.
3. `apps/cli/src/cli.ts` and `apps/cli/src/run/run-command.ts` — the preflight and the
   run gates ask through that one asker instead of building their own reader.

**Problems encountered**

| Symptom                                                                    | Source                                                                                                                                    | Proof                                                                                                                          | Resolution                                                                                |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| The run stopped at the plan gate with `Approve plan? [y/N] ` and no answer | `apps/cli/src/run/run-command.ts` — `terminalQuestion()` built a new readline interface per question and closed it after the first answer | `apps/cli/test/terminal-asker.test.ts` → `keeps the answers that arrived before the questions` fails without the shared reader | One reader for the session; the queued answers are kept                                   |
| A piped session answered the first question and refused every later one    | the same `terminalQuestion()` — the first interface drained the whole pipe, the second read the end of the stream                         | `apps/cli/test/terminal-asker.test.ts` → `answers every question of the session`                                               | The lines are queued by the asker and served in order                                     |
| A question asked after the input ended waited forever                      | the same `terminalQuestion()` — the promise of `readline.question()` never settles when the stream is closed                              | `apps/cli/test/terminal-asker.test.ts` → `answers with nothing when the input ends`                                            | The asker answers with the empty string when the input ends                               |
| An input that never ends crashed the session                               | `apps/cli/src/ux/terminal-asker.ts` — every line was queued, without a limit                                                              | `apps/cli/test/terminal-asker.test.ts` → `survives an endless input`                                                           | The queue is bounded; the input is paused while it is full and resumed when there is room |

**Proof**

```
apps/cli/test/terminal-asker.test.ts   7 tests — one session, many questions, piped input, closed input, endless input
```

```text
$ printf 'y\nn\ny\n' | node --experimental-transform-types ask.ts
one? two? three? ANSWERS ["y","n","y"]

$ yes y | node --experimental-transform-types ask.ts
one? two? three? ANSWERS ["y","y","y"]
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-08 The opencode adapter speaks the language of opencode

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-08                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `4d78d7d` (the fix and its tests)                                                |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** `lou run` could not start a single agent. The runtime sent the opencode
CLI a flag that no longer exists, and it named agents that opencode has never heard of.
Every run died in the first second. The adapter now says what opencode understands, and
the workspace is where the process already is.

**What it does.**

- The agent runs **inside** the workspace: the runtime sets the working directory of the
  process instead of naming the directory as a flag.
- Lou's roles are translated into the agents opencode actually has, with the least
  privilege kept: `planner`, `test-designer` and `reviewer` get the read-only agent
  (`plan`); `test-writer` and `developer` get the writing agent (`build`); a role the
  adapter does not know gets the read-only one.
- A canary test runs the **real** installed binary with the exact flags and agent names
  the runtime sends, so the next time opencode changes its contract, the suite fails
  before a user does.

**Why it matters.** The product promise is a ticket carried to delivered code. The runtime
adapter is the only door to the agent, and it was shut. Every other guarantee of Lou — the
audit trail, the human gate, the reviewer, the pull request — was unreachable behind it.

**How it works.**

1. `packages/runtimes/opencode/src/opencode-runtime.ts` — `buildArgs()` no longer emits
   `--dir`; the runner is called with `cwd: input.workspace`.
2. `packages/runtimes/opencode/src/opencode-agents.ts` — `openCodeAgent(role)` maps a Lou
   role to an opencode agent. The table is the least-privilege boundary; the default for an
   unknown role is the read-only agent.
3. `packages/runtimes/opencode/test/opencode-integration.test.ts` — the canary runs the
   installed binary with a model that does not exist: opencode validates the flags, then
   the agent, then the model. The test asserts it reached the model, so the flags and the
   agent name were both accepted, and it costs no model call.

**Problems encountered**

| Symptom                                                                                                     | Source                                                                                                    | Proof                                                                                                                                                              | Resolution                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Every run stopped in the planner, in 0s, with `Run failed: planner output must contain PLAN_TITLE: <value>` | `.lou/runs/run-80/agents/planner-run-80.log` — the raw agent output was the help text of the CLI          | `apps/cli/test/run-wiring.test.ts` was green: the wiring was tested with a fake binary, never with the real one                                                    | The canary test now runs the installed binary and asserts the flags it accepts                      |
| The real CLI refused the run before doing anything: `Unrecognized flag: --dir in command opencode run`      | `packages/runtimes/opencode/src/opencode-runtime.ts` — `buildArgs()`                                      | `packages/runtimes/opencode/test/opencode-runtime.test.ts` → `never passes a flag the opencode CLI does not accept` failed with the flag in the arguments          | `--dir` removed; the workspace is the working directory of the process                              |
| The real CLI refused the agent: `Agent not found: "planner"`                                                | `packages/runtimes/opencode/src/opencode-runtime.ts` — `--agent <role>` sent the Lou role                 | `packages/runtimes/opencode/test/opencode-runtime.test.ts` → `gives the roles that only read the opencode plan agent` failed with `developer` in the arguments     | `openCodeAgent()` translates the role; the read-only roles get `plan`, the writing ones get `build` |
| The fake binary in the tests could not catch either defect: it accepted whatever it was given               | `packages/runtimes/opencode/test/fake-agent-binary.ts` — it read `--dir` instead of the working directory | `packages/runtimes/opencode/test/opencode-integration.test.ts` → `makes the agent work in the workspace it was given` passed while the real binary refused the run | The fake binary now records the working directory as the workspace when no `--dir` is given         |

**Proof**

```
packages/runtimes/opencode/test/opencode-runtime.test.ts       23 tests — the flags, the role mapping, the workspace
packages/runtimes/opencode/test/opencode-integration.test.ts     5 tests — the real installed binary, including the canary
packages/runtimes/opencode/test/opencode-events.test.ts          12 tests — the event stream
packages/runtimes/opencode/test/opencode-event-reader.test.ts    6 tests — the reader
```

```text
$ opencode run --dir /tmp "x"
ERROR
  Unrecognized flag: --dir in command opencode run

$ opencode run --format json --thinking --agent planner --print-logs "x"
{"type":"error","message":"Agent not found: \"planner\""}

$ opencode run --format json --thinking --agent build --model opencode/deepseek-v4.1-flash-free --print-logs "reply with ok"
{"type":"text","text":"ok"}
{"type":"step_finish","reason":"stop","cost":0,"tokens":{"input":4963,"output":3}}
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

---

## F-07 A terminal-native TUI makes every run inspectable

| Field           | Value                                                                            |
| --------------- | -------------------------------------------------------------------------------- |
| **id**          | F-07                                                                             |
| **status**      | shipped                                                                          |
| **commits**     | `6796214` (the TUI), `d0cce10` (the recorded title and usage)                    |
| **environment** | `dev` — branched from `main`; `dev` does not exist yet, see §8 of the onboarding |

**In plain words.** Until now, if you wanted to know what happened during an agent run,
your only options were one line per run from `lou runs`, or reading a JSON file by hand.
Now you open a terminal interface, move with the arrow keys, and see the run the way a
developer tool should show it: what ran, in which order, for how long, with which tool
calls, and what it cost.

**What it does.**

- `lou` with no argument opens the interactive overview: the project, the engine state, the
  provider, five metrics, and the list of recent runs.
- `lou inspect <issue>` opens the Run Inspector of one run: its identity, its status, its
  duration, and five panels — timeline, agents, tool calls, logs, costs & usage.
- `lou logs <issue>`, `lou agents` and `lou config` open the matching screens.
- Every screen is keyboard-driven: `↑↓` navigate, `⏎` inspect, `/` search, `Tab` change
  panel, `f` filter, `Esc` back, `q` quit.
- When the output is not a terminal, the same screen is printed as a static report, so the
  command stays usable in a script or in CI.

**Why it matters.** The audit trail already recorded every step of every run — the data was
there, but it was only readable as raw JSON-lines. Observability was the product promise
(`onboarding.md` §4, P-4) and the Run Inspector is where that promise becomes true.

**How it works.**

1. `apps/cli/src/tui/data/run-store.ts` reads `.lou/runs/run-<issue>.summary.json` and
   `.lou/runs/run-<issue>.jsonl` and projects them into a `RunRecord`.
2. `apps/cli/src/tui/data/projections.ts` turns the audit events into a timeline, one
   record per agent, and one record per tool call. The events are the source of truth; the
   projections never invent a step.
3. `apps/cli/src/tui/views/*` renders each screen as pure functions returning lines. No
   screen touches the terminal directly, so every screen is testable without a TTY.
4. `apps/cli/src/tui/app/reducer.ts` is the state machine: every key maps to a new state.
   `apps/cli/src/tui/terminal.ts` owns the terminal (raw mode, alternate screen) and nothing
   else.
5. `apps/cli/src/run/run-usage.ts` keeps the real token usage reported by the runtime, per
   agent, and `d0cce10` writes it — with the issue title — into the run summary so the
   Costs & Usage panel shows measured numbers, never estimates.

**Problems encountered**

| Symptom                                                                                                                         | Source                                                                      | Proof                                                                                                                             | Resolution                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `lou` printed a usage text and exited, so the product had no screen of its own — the opposite of a tool meant to observe agents | `apps/cli/src/cli.ts` before `6796214`                                      | `apps/cli/test/cli.test.ts` → `opens the TUI overview when no command is given` fails with `expected 0 to be 1` before the change | `lou` with no argument now opens the overview                                            |
| The runs table could not show what a run was about: the summary file had no title, only an issue number                         | `apps/cli/src/run/run-command.ts` before `d0cce10`                          | `apps/cli/test/tui/run-store.test.ts` → `reads the summary and the audit trail of a finished run` reads `title` from the summary  | The issue title is written into the run summary by `writeSummary`                        |
| The Costs & Usage panel would have had to invent numbers, because the token usage reported by the runtime was never stored      | `apps/cli/src/run/agent-stream.ts:48` — the usage was only rendered live    | `apps/cli/test/tui/views.test.ts` → `says nothing was recorded instead of estimating a cost`                                      | `RunUsageTracker` keeps the last reported usage per agent and `writeSummary` persists it |
| A run in progress had no summary file yet, so it could not appear at all in the overview                                        | `apps/cli/src/tui/data/run-store.ts` — the summary was the only entry point | `apps/cli/test/tui/run-store.test.ts` → `shows a run that has no summary yet as running`                                          | A run without a summary is read from its audit trail and shown as running                |
| A malformed audit line would have crashed the whole overview                                                                    | `apps/cli/src/tui/data/run-store.ts` — `JSON.parse` without a guard         | `apps/cli/test/tui/run-store.test.ts` → `skips a malformed audit line instead of failing`                                         | Unparsable lines are skipped; the rest of the run is still shown                         |

**Proof**

```
apps/cli/test/tui/keys.test.ts        6 tests — the keyboard decoder
apps/cli/test/tui/reducer.test.ts    10 tests — every key transition
apps/cli/test/tui/projections.test.ts 8 tests — audit events to timeline, agents, tool calls, logs
apps/cli/test/tui/run-store.test.ts   4 tests — reading .lou/runs
apps/cli/test/tui/views.test.ts       8 tests — every screen, including the honesty of the cost panel
apps/cli/test/tui/cli-tui.test.ts     6 tests — the commands lou, lou inspect, lou agents, lou config
```

```
$ cd /home/yuta/NeuraNote
$ lou
▍ LOU / AGENT ORCHESTRATOR  v0.7.1.0
  Developer tooling · Terminal-native experience

  PROJECT   /home/yuta/NeuraNote
  ENGINE    ready
  PROVIDER  opencode

  ▸ OVERVIEW

  Total runs    Running     Success rate    Tokens        Avg duration
  1             0           0%              0             1h 18m

  ▸ RECENT RUNS

  ID          TASK                                        STATUS            DURATION
▍run-1       #1                                          ● NEEDS HUMAN       1h 18m

  ↑↓ Navigate   ⏎ Inspect   / Search   n New run   q Quit
```

**Deviation from §8.** The branch was cut from `main` because `dev` does not exist yet. The
pull request targets `main`.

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
