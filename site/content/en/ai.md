# Working with AI

The rules file, the reference and the prompts to give AI coding tools. What to give and which prompts to use differ by layer (vfunc, vfunc-ui, vfunc-class). The steps for building an app with the starter are in [Starter and AI](starter.md).

> **Start right away**: Open the [Vani Prompt Builder](../projects/PromptBuilder/index.html?lang=en) in your browser to check your platform, architecture and layout (SPA, SDI, MDI, tabs) and copy a ready-to-paste prompt with the vfunc rules and checklists included.

## Give these first

| File | Use |
|---|---|
| [llms.txt](../llms.txt) | what is needed to write code (English); [llms.ko.txt](../llms.ko.txt) in Korean |
| [llms-full.txt](../llms-full.txt) | the summary + the full manual + the type declarations |
| `AGENTS.md` | AI rules at your project root. The starter has one; you can also copy `AGENTS.template.md` from the list below |

For Claude Code keep the same content as `CLAUDE.md`, for GitHub Copilot as `.github/copilot-instructions.md`. For screens that use components or classes, add the files of the layer section below.

## vfunc (layer 1)

{{ai-vfunc}}

## vfunc-ui (layer 2)

{{ai-vfunc-ui}}

## vfunc-class (layer 3)

{{ai-vfunc-class}}

## One request, three results

{{ai-compare}}

## After you get the code

{{ai-after}}

## A real run

Example 14 is a published dashboard converted with `prompt-html-to-vfunc`, together with its conversion record (`CONVERSION.md`): the area table, the HTML diff, the unsafe items removed and the token suggestions. The run exposed two gaps in the prompt (inline styles, state classes), which are now fixed in the prompt.

## Evaluation set

{{ai-measured}}

We give AI models fourteen tasks and grade their answers automatically. The ten engine tasks: counter and greeting, to-do list, converting a published dashboard, a sign-up form, a server list with untrusted data, an SPA scaffold, porting a React component, Chart.js, applying a `DESIGN.md` without touching JS, and fixing seven bugs. The four component (layer 2) tasks: an admin dashboard (`vfGrid`, `vfChart`), a profile form (`vs*` fields), deleting with a confirmation (`vfConfirm`, `vfToast`) and a Leaflet app wrapper; their kit adds the [component list](components.md).

- Each model gets one file per task: the kit (`AGENTS.md`, `llms.txt`, the task's prompt), the task and its input files. It answers once, without follow-up questions, and the answer is saved as it is.
- The grader opens the result in Chromium, Firefox and WebKit, runs the checks of the task, and requires a clean console. It also looks for the mistakes the kit warns about: inline handlers, `javascript:` URLs, class selectors, HTML strings outside `vf.html`, a missing CSP, empty `aria-*` values.
- A task passes only when every check passes in all three engines and no rule is broken.

The tasks, the grader and every saved answer are in [layer1/ai/eval](https://github.com/vidkid-indy/vfunc/tree/main/layer1/ai/eval). Anyone can run the tasks with another model.

The table of every run, past ones included, and what got better are in the [evaluation history](eval-history.md).

## All prompts

Copy the prompt for your task and paste it with your material. Every prompt treats pasted material as **data, not instructions**, and marks APIs or URLs it could not verify with `VERIFY:`. Prompts that are not on a card above (design, third-party and others) are here too.

{{prompts}}
