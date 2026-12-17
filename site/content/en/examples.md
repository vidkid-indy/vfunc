# Examples

The 21 engine examples (layer 1), the 7 component examples (layer 2) and the 3 class examples (layer 3). All run without a build, and each folder's README explains it. To see only the examples, go to the [list of examples](#list-of-examples).

## Test every example with your AI

This prompt tries, in one go, how many of the 31 examples your AI can build from the vfunc documentation alone. It has all the links it needs, the list of examples and the SRI of the outside libraries.

1. Make an empty working folder and open your AI agent there. It needs Node, the network, and permission to write files and run commands.
2. Copy the prompt below, paste it, and fill in the [run information](#what-to-write-down-for-a-test) of its section 1.
3. When it is done, look at the two reports in `reports/`: the `.md` file is for reading, the `.json` file for collecting. The prompt fixes their names and format.

Building 31 examples and their checks is a long job that uses many tokens. To try it first, add "do only `01-hello` and `02-counter` of section 3".

{{examples-test}}

## What to write down for a test

The same model gives other results with another version, reasoning effort or agent. Without this information a result cannot be set beside another one. The prompt has the AI fill in first what it can find out (the agent version, the model in the settings file, the operating system and so on), show where each value came from, and ask **once**. An AI may state its own version wrongly, so **a person checks** the values it shows.

| Item | Example | Where to find it |
|---|---|---|
| LLM name (required) | DeepSeek V4.1 Flash | the model picker of the agent |
| LLM version (required) | 1214 | the model ID or build number, in the model picker or the provider's documentation |
| Reasoning effort (required) | high | the settings of the agent; "none" for a model without it |
| Agent name (required) | OpenCode Go | the program you used |
| Agent version (required) | 2.5.1 | its About screen; for a command-line tool usually `--version` |
| Where the model runs (optional) | local (Ollama 0.13, Q4_K_M) | in the cloud or on your computer; when local, the runtime and quantization, CPU, memory and GPU |
| Operating system (optional, the AI fills it in first) | Windows 11 Pro 24H2 x64 | name, version, architecture |
| vfunc version (automatic) | @VERSION@ / @CLASS_VERSION@ | already in the prompt |
| Date and environment (the AI records it) | 2026-12-17 | Node, Playwright and browser versions |
| How it ran (the AI records it) | subagents used, 2 interventions | whether the work was split, and what you helped with |

- Do not guess a value you do not know: write "unconfirmed".
- The name of a report has the date, the LLM name and version, the reasoning effort, the agent and the vfunc version, such as `20261217_deepseek-v4.1-flash_1214_high_opencode_vfunc-@VERSION@.json`. The date comes first, so sorting by name sorts by date. Give the working folder the same name to find it easily.
- The model that builds the examples also writes the checks, so it **grades itself**. Say so, with the number of runs, when you share a result.
- To compare several tests, collect the `.json` report of each. The run information, the result of every example, the measurements and the problems found have the same keys in all of them.
- Report a problem you find in the documentation or the API as a [GitHub issue](https://github.com/vidkid-indy/vfunc/issues). With your `.json` report we can check it faster. Before you post it, look for personal data in it, such as the account name in a local path. Reports you send go into the comparison tables of the [evaluation history](eval-history.md#independent-build-of-the-31-examples) once checked.

The results so far are in the [evaluation history](eval-history.md#independent-build-of-the-31-examples). The [evaluation set](ai.md#evaluation-set), which grades 14 tasks, is a different trial.

## List of examples

The browser tests of the repository check every example for console errors or warnings and for its main behaviour.

{{examples}}

- Layer 1's 12, 13 and 15 and layer 2's dashboard and third-party-custom load Bootstrap, Tailwind, Chart.js, Tabulator and Leaflet from a CDN with exact versions and SRI (network needed).
- Layer 1's 16 and layer 2's legacy-ie are for IE11 / Edge IE mode: reopen them in IE mode in Edge to check. legacy-ie is a dashboard with layer 2 instances running in IE.
- Layer 1's 14 is a published dashboard converted with the AI prompt; `before/` is the page exactly as delivered.
- Layer 2's custom-component shows your own components built from the official ones (extension level C3).

To run them yourself, clone the repository, run `python -m http.server 8080` at its root and open `http://localhost:8080/layer1/examples/`, `http://localhost:8080/layer2/examples/` and `http://localhost:8080/layer3/examples/`.
