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

## Independent build of the 31 examples

This is a different trial from the 14 tasks above. The model built each of the 31 [examples](examples.md) in a new folder from the public documentation and the AI kit alone, and ran checks written by the same model with a local server and Playwright. The numbers of the two trials cannot be compared. To run the same trial, use the [prompt that tests every example](examples.md#test-every-example-with-your-ai).

The collected results are in the tables below. Use the filters to pick the LLM, agent, reasoning effort, vfunc version, where the model runs and the scope, and compare runs. In each run the model writes its own checks (it grades itself), so the same "pass" may mean different checks. The numbers are passed/checked; a browser that was left out is not counted. The two DeepSeek runs made before the report format had only their result for each example and browser carried over.

{{example-runs}}

To add a result, send the `.json` report of your test as a [GitHub issue](https://github.com/vidkid-indy/vfunc/issues); it goes into these tables once checked.

What follows is about the two DeepSeek runs (2026-12-16 and 12-17).

- The five that use a CDN (layer 1's 12, 13 and 15, layer 2's dashboard and third-party-custom) were checked in Chromium only. 25 became 26 because example 14 was now checked in all three engines, not because anything got better.
- No console errors or warnings, except the one render error example 08 makes on purpose.
- The model was told beforehand how callbacks changed in 1.5.0; in the examples it built they behaved as documented.
- IE11 and Edge IE mode were not checked in this trial.
- We compared the 30 notes the model left with the source and in three engines. We fixed code for 5 and documentation for 20, put 1 off, and 4 needed nothing. Among those handled in the documentation, the report that the screen does not change after `setValue()` did not reproduce (it draws on the next tick). The changes are in the [CHANGELOG](https://github.com/vidkid-indy/vfunc/blob/main/CHANGELOG.md).

Measured in the trial of 2026-12-17: medians in headless Chromium on Windows with a local server. These are the apps the model wrote, not a benchmark of the library.

| Example | Action | Time | Also checked |
|---|---|---|---|
| layer 1 02 | +10 | 1.1 ms | one render per tick |
| layer 1 10 | route change | 4.8 ms | still 73 nodes and 2 subscriptions after 12 changes |
| layer 2 dashboard | sort | 5.6 ms | nothing left over after switching to the adapters and back |
| layer 2 third-party-custom | mounting the map again 45 times | — | still 160 nodes |
| layer 3 admin-app | route change | 6.3 ms | still 98 nodes |
| layer 3 playground | opening 96 classes in turn | 23.5 ms each, 19.2 ms on the second round | 446 nodes after both rounds |

Headless WebKit limits its timers, so no time limit was applied there.

## How to read this

- Each of the 14 tasks ran once. These are not averages of several runs.
- Nothing here compares vfunc with another library, or with a run without the kit.
- Runs up to 2026-09-27 used Claude Code subagents; the runs since 2026-12-07 used the Claude Code CLI with no tools. We do not know how much that difference affected the results.
- The manual scores are given by the maintainer's AI assistant and reviewed by the maintainer. Those of the run of 2026-12-07 were reviewed on 2026-12-09, those of 2026-12-10 on 2026-12-10.
- The run of 2026-12-10 was corrected the same day. The grader had reported flat locale keys such as `"nav.home"` as an error, although `vf.t` finds them. Task 06 had failed in both languages for that alone and now passes. The answers and the browser checks are unchanged.
- Some runs were cut off by a usage limit. The settings of each result say how that was handled.
