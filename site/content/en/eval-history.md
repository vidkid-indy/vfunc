# Evaluation history

Every past result of the [evaluation set](ai.md#evaluation-set), where AI models write vfunc code from the AI kit alone. We run it again when the kit changes and never edit past results.

## All runs

Read the date and the kit version with each row: a result is what that kit and that model did on that day. `details` has the results per task, the failed checks and the manual scores.

{{eval}}

## How it changed

The set grew from ten tasks to fourteen, so this compares only tasks 01 to 10, which were there from the start (all runs with Claude Sonnet 5).

| Run date | Kit | English | Korean | Changed before this run |
|---|---|---|---|---|
| 2026-09-24 | 1.0.0-rc.5 | 3 | — | First trial run |
| 2026-09-25 | 1.0.0-rc.6 | 6, 8 (two runs) | — | Engine and kit changes, `onUpdate` for components without `render`, hook arguments explained |
| 2026-09-25 | 1.0.0-rc.7 | 7 | 8 | Stressed tokens in new CSS and `render` on the smallest changing element. First Korean run |
| 2026-09-26 | 1.0.0-rc.8 | 9 | 6 | A layer 2 section in `llms.txt`, four layer 2 tasks added |
| 2026-09-27 | 1.0.0 | 9 | 7 | Common mistakes added to `llms.txt` |
| 2026-12-07 | 1.3.0 | 8 | 6 | The Korean reference additions of 1.0.1, the new features of 1.1.0 to 1.3.0. The harness changed too (below) |
| 2026-12-10 | 1.4.0 | 7 | 7 | `blur` and `focus` in `delegates`, a warning for `mount()` on a `vf.attach` instance, `router.current()` explained |
| 2026-12-16 | after 1.4.0 (unreleased) | 9 | 7 | Notes found by an independent implementation of the examples, and one on message keys built at run time, added to `llms` |
| 2026-12-16 | 1.4.1 | 7 | 8 | Grid keyboard selection, tree focus, adapter `setValue`, the modal and sort notes of the kit corrected |

- In English, from 3 in the first trial up to 8 or 9, then 7 on 2026-12-10 and 9, then 7 (1.4.1), on 2026-12-16.
- In Korean they went 8, 6, 7, 6, 7, 7, 8. We cannot say it got better.
- On all fourteen tasks English went 10, 13, 11 and Korean 8, 10, 12 (2026-12-10, then two runs on 2026-12-16). Two runs of the same day differ too.
- The same kit (rc.6) once passed 6 and once 8. A difference of one or two tasks between single runs can be chance.

After the Korean run of 2026-09-27, 1.0.1 filled the gaps its answers showed: the Korean reference had no router or i18n code examples and no token list. In the Korean run of 2026-12-07, task 07, which had written raw values instead of tokens, passed, and tasks 04, 05, 11 and 12 failed for the first time.

1.4.0 fixed three places where the run of 2026-12-07 failed. On 2026-12-10 the browser checks of both languages went from 194 to 202 of 218, but the tasks passed went from 19 to 18 of 28. Most new failures came from other places, and these results do not show that the fixes made a difference.

The kit of 2026-12-16 is the unreleased state after 1.4.0. The line about message keys was added after a failure seen on an evaluation task, so the kit is partly tuned to this set. Each task ran once and there are no manual scores.

## What failed and how to fix it

The failures of the 1.4.1 run were a screen that did not follow the input (English 01), the sign-up submit (04 in both languages), a timer put straight on the instance as `inst._timer` (English 10), and a missing `aria-busy` loading state with a duplicate id (Korean 05). Earlier runs also had missing message keys, a directive that does nothing in a `<meta>` CSP, and inline styles that the CSP blocks.

An LLM can fail, and its result differs from run to run. Do not expect to finish in one go: plan a step that fixes. Open the page with the development file (`vfunc.js`), paste the `[vfunc]` warnings and errors of the console back to the AI as they are, and click through the screen for failures the console does not show. We have not measured how much this step helps.

## How to read this

- Each task ran once. These are not averages of several runs.
- Nothing here compares vfunc with another library, or with a run without the kit.
- Runs up to 2026-09-27 used Claude Code subagents; the runs since 2026-12-07 used the Claude Code CLI with no tools. We do not know how much that difference affected the results.
- The manual scores are given by the maintainer's AI assistant and reviewed by the maintainer. Those of the run of 2026-12-07 were reviewed on 2026-12-09, those of 2026-12-10 on 2026-12-10.
- The run of 2026-12-10 was corrected the same day. The grader had reported flat locale keys such as `"nav.home"` as an error, although `vf.t` finds them. Task 06 had failed in both languages for that alone and now passes. The answers and the browser checks are unchanged.
- Some runs were cut off by a usage limit. The settings of each result say how that was handled.
