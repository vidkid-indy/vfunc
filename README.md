# vfunc.js

**UI as plain functions. No build, no virtual DOM — one script file.**

[한국어](README.ko.md) · [Website](https://vidkid-indy.github.io/vfunc/en/) · [Discussions](https://github.com/vidkid-indy/vfunc/discussions)

> **Status: vfunc 1.5.2, vfunc-class 0.9.3.** Two npm packages with their own versions under semantic versioning (`vfunc-class` is before 1.0, so a new minor version may still change its API): `vfunc` (the engine, layer 1, and the components, layer 2) and `vfunc-class` (the class layer, layer 3).

vfunc.js is a small vanilla JavaScript library for building interactive pages and single-page apps.
Its core idea: **keep your HTML as it is, and turn only the parts you need to control into vfunc components.**

- **No build step** — load one `<script>` and start. No bundler, no JSX, no transpiler. 9.6 KB min+gzip.
- **Works with published HTML** — `vf.attach` adds behavior to markup your designers or publishers already made.
- **Safe by default** — `vf.html` escapes every value by its position and refuses `on*` attributes, unquoted values and `javascript:` URLs.
- **Easy to hand to an AI** — one structure: `state` for data, `render` for the screen, `delegates` for events. An `llms.txt` reference, an `AGENTS.md` template and prompts ship with the package. How far the rules files get an AI is recorded in the [evaluation history](https://vidkid-indy.github.io/vfunc/en/eval-history.html); some tasks did not pass (missing message keys, code the CSP blocks, a missing loading state). Do not expect one go: open the page with the development file and give the `[vfunc]` warnings and errors of the console back to the AI to fix.
- **SPA ready** — router, store, i18n and number/date formatting are included.
- **Design-independent** — logic and design are separated, so a design can be applied later by changing CSS tokens only.

## Install

Script tag (pin the exact version and keep the SRI hash):

```html
<div id="counter"></div>
<script src="https://cdn.jsdelivr.net/npm/vfunc@1.5.2/dist/vfunc.min.js"
        integrity="sha384-b3iMUU7rtH8xIxsqDvDPPPNm2M7sW5+ZrZmGhGjoqwDoNS1GMOIwZfyFUqUsQWS9"
        crossorigin="anonymous"></script>
<script src="app.js"></script>
```

```js
// app.js
const counter = vf.vfunc({
  state: { count: 0 },
  render: (s) => vf.html`<button type="button" data-action="inc">Clicked ${s.count} times</button>`,
  delegates: [{ selector: '[data-action="inc"]', eventType: 'click',
                onEvent: (e) => { e.sender.count++; } }]
});
counter.mount('#counter');
```

npm (ES module, no bundler needed in the browser either):

```bash
npm install vfunc
```

```js
import vf from 'vfunc';
```

| File | Use |
|---|---|
| `dist/vfunc.min.js` | Production, global `vf` |
| `dist/vfunc.js` | Development, with warnings |
| `dist/vfunc.esm.min.js`, `dist/vfunc.esm.js` | ES module |
| `dist/vfunc.legacy.min.js` | IE11 and Edge IE mode (ES5, same API) |
| `css/vfunc.tokens.css` | Optional neutral design tokens (`--vf-*`) |
| `ai/` | `llms.txt`, `llms-full.txt`, `AGENTS.md` template, prompts, design templates |

The other layers are optional files that load after it:

| File | Use |
|---|---|
| `dist/vfunc-ui.min.js`, `dist/vfunc-ui.css` | Layer 2: the components |
| `dist/vfunc-ui-data.min.js` | Layer 2: grid, chart, tree and transfer list |
| `dist/vfunc-all.min.js` | Layers 1 and 2 in one file |
| `dist/vfunc-ui.esm.min.js`, `dist/vfunc-ui-data.esm.min.js` | Layer 2 as ES modules (development builds without `.min` too). They import `vfunc.esm.js` (`vfunc.esm.min.js` for the min files) from the same folder, so keep them next to the engine |

Layer 3 is a package of its own with its own version (`npm install vfunc vfunc-class`); its files load after those of `vfunc` ([details](layer3/README.md)):

| File in `vfunc-class` | Use |
|---|---|
| `dist/vfunc-class.min.js`, `css/vfunc-class.css` | Layer 3: `VClass`, the `V*` controls, layout templates, an app shell with routes and a menu |
| `dist/vfunc-class-data.min.js` | Layer 3: `VGrid`, `VChart`, `VTree`, `VTransfer` and the search-and-grid forms |
| `dist/vfunc-class-thirdparty.min.js` | Layer 3: wrappers for AG Grid, Tabulator, Chart.js, ECharts, SunEditor and SheetJS (the vendor library is not included) |
| `dist/vfunc-full.min.js` | Layers 1 to 3 in one file |

## Learn

- [Website](https://vidkid-indy.github.io/vfunc/en/) — getting started, guides, API reference, AI prompts.
- [Examples](https://vidkid-indy.github.io/vfunc/layer1/examples/) — 21 runnable samples, no build ([source](layer1/examples/)); [layer 2](https://vidkid-indy.github.io/vfunc/layer2/examples/) (a component gallery and more) and [layer 3](https://vidkid-indy.github.io/vfunc/layer3/examples/) (an admin app, a gallery of all the classes, a playground).
- [SimpleFrontend01](projects/SimpleFrontend01/) — a complete admin site on layer 3 (sign-in, users, roles, menus, posts with an HTML editor, settings, logs, Excel files) with a mock server in the page. It runs from the repository without a build or a network.
- [SimpleBackend01](projects/SimpleBackend01/) — the back end of that site (Java, Spring Boot, MyBatis; an embedded H2 database or MySQL): all 67 calls, cookie sessions, a default-deny call table, a CSRF guard, server-side HTML cleaning. The 49 browser tests of the front end pass against both the mock server and this server. It needs a JDK 17 and builds with Gradle; nothing else in the repository does.
- [Starter](layer1/starter/) — a project skeleton with router, store, i18n, theme and version-folder deployment.
- [AI kit](layer1/ai/) — give `llms.txt` and `AGENTS.template.md` to your AI assistant.
- [Extending](EXTENDING.md) — plugins through `vf.use`, without modifying vfunc.

## Browser support

| Build | Browsers |
|---|---|
| `vfunc.min.js`, ESM | Current Chrome, Edge, Firefox and Safari (desktop and mobile). Tested in Chromium, Firefox and WebKit on every change |
| `vfunc.legacy.min.js` | Internet Explorer 11 and Edge IE mode. Your app code must be ES5 as well |

## Layers

| Layer | Contents | Package | Since |
|---|---|---|---|
| layer1 | The engine `vf.vfunc` and helpers (`attach`, `html`, `router`, `store`, `i18n`, `fmt`) | `vfunc` | 1.0 |
| layer2 | Class-free components (`vs*` returns markup, `vf*` returns an instance), grid, chart, tree, third-party adapters (`vfunc/ui`, `vfunc/ui/data`, `vfunc/adapters/*`) | `vfunc` | 1.0 |
| layer3 | Class-based layer: `VClass`, the `V*` controls, layout templates, an app shell, forms with a grid, chart or tree, wrappers for third-party libraries (`vfunc-class`, `vfunc-class/data`, `vfunc-class/thirdparty`). The editor tools come later | `vfunc-class` | 0.8 |

Add only as much as you need: layer1 when you want to write freely, layer2 when screens should look and work alike (the choices narrow to ready-made components), layer3 for business apps with many screens.

## Who it is for

- **A good fit:** small tools you build alone, in-house business screens, small apps you build quickly with AI, demos and teaching examples that run without a build.
- **Other tools may fit better:** apps by a large team that relies on a large ecosystem, screens that update thousands of rows often, projects that already run well on React or Vue.

It does not try to replace the big frameworks. It tries to make the small screens that have been too heavy light again.

## Contributing and security

- [CONTRIBUTING.md](CONTRIBUTING.md) — contributions are accepted under the DCO (`Signed-off-by`).
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md) — report vulnerabilities privately, not in public issues.

## License

[Apache License 2.0](LICENSE). vfunc.js is provided "AS IS", without warranty: verify it for your use, especially in critical, financial, medical or safety systems. Sections 7 and 8 of the [LICENSE](LICENSE) govern.

If you redistribute vfunc.js, keep the header comment in the distributed files and the [NOTICE](NOTICE) file.
