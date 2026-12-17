# Design: tokens and DESIGN.md

Whenever the design arrives, the logic should not change. Example 19 puts three skins on one app without changing a line of JavaScript.

## Separation rules

1. Behaviour on `data-action` · `data-ref` · `id`; looks on classes (`<block>__<element>`).
2. State as `aria-*` or `data-state`; CSS styles those attributes.
3. No colors, fonts, spacing or shadows in JavaScript.
4. CSS reads only `var(--vf-*)` tokens; raw values live only in the token file.
5. `DESIGN.md` is the source; the token file is derived from it.
6. A design task never changes logic.

## Tokens — `css/vfunc.tokens.css`

An optional, neutral skin with light and dark themes. Token names are public API.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/vfunc@@VERSION@/css/vfunc.tokens.css">
<link rel="stylesheet" href="./brand.css">   <!-- override tokens here -->
```

| Group | Examples |
|---|---|
| Colors | `--vf-color-primary`, `--vf-color-surface`, `--vf-color-text-muted`, `--vf-color-danger-soft` |
| Charts | `--vf-chart-1` … `--vf-chart-8` |
| Shape | `--vf-space-1..7`, `--vf-radius-md`, `--vf-shadow-2` |
| Type | `--vf-font-body`, `--vf-font-size-md`, `--vf-font-weight-strong` |

- The dark theme follows the OS; `<html data-theme="dark">` forces it. Apply a saved theme before the first paint from an external script in `<head>`.
- Override the dark value of a brand color too. The dark selectors of the token file are more specific, so a color set only in `:root` goes back to the default in the dark theme (example below).
- The main text and background pairs of the default skin pass WCAG AA in light and dark.
- When a library needs a color (charts), read the token: `getComputedStyle(document.documentElement).getPropertyValue('--vf-chart-1')`.

```css
:root { --vf-color-primary: #7c3aed; }
@media (prefers-color-scheme: dark) {                        /* the OS is dark */
  :root:not([data-theme="light"]) { --vf-color-primary: #a78bfa; }
}
:root[data-theme="dark"] { --vf-color-primary: #a78bfa; }    /* forced dark */
```

## The DESIGN.md workflow

| Situation | Do |
|---|---|
| Design material in any format | `prompt-design-normalize` → a standard `DESIGN.md` |
| New app with a design | `prompt-new-app-with-design`: tokens and CSS first, then code |
| Design arrives later | `prompt-apply-design`: tokens and CSS only, confirm no JS change, `--scope` per screen |
| Published HTML arrives for finished screens | `prompt-merge-published-html`: replace only the render markup, with a hook mapping table |

The prompts and the `DESIGN.md` template are in [Working with AI](ai.md). With Tailwind, map `@theme` onto the tokens (example 13).

## Design check — `design-check`

The starter's `tools/design-check.mjs` checks the rules above with no build and no dependency (optional). It exits with code 1 when something is wrong, so it fits before a commit or in CI.

```bash
node tools/design-check.mjs          # this project
node tools/design-check.mjs ../other --tokens css/vfunc.tokens.css
```

- Raw colors outside token declarations (`--x: …`), in CSS and JS
- JS selectors that find elements by class (`selector: '.x'`, `querySelector('.x')`, `closest`, `vf.$`)
- `vf.unsafeHtml` without a comment saying why
- Token contrast (WCAG AA): 4.5:1 for text, 3:1 for the focus color, light and dark; the app's own `:root` overrides count.
- Where a finding is intended, add `design-check-ignore` to the line (or `design-check-ignore-file` to the file) with the reason.

## The vfunc mark

An app built with vfunc can put a small mark beside its title that names the layer it is built on. It is optional and you may change its look. Show only the highest layer.

A layer 3 app turns it on with one option of the app shell ([the app shell](class-app.md)).

Layer 2: `vf.vsMark('ui')` returns the mark as markup (`'core'` and `'class'` work the same way). Put it inside any `vf.html`. Its look is the `vf-mark` class of `vfunc-ui.css`.

```js
const header = vf.html`
  <h1>My app ${vf.vsMark('ui')}</h1>`;
```

An app that uses only `vfunc.js` (layer 1) has no components, so copy the HTML and CSS below. The CSS uses only vfunc design tokens, so it follows the colours of the app.

```html
<a class="vf-mark" data-layer="core" href="https://github.com/vidkid-indy/vfunc" rel="noopener" title="Built with vfunc core (layer 1)">vfunc core</a>
```

```css
.vf-mark {
  display: inline-block;
  padding-inline: var(--vf-space-2);
  border: 1px solid var(--vf-color-primary);
  border-radius: var(--vf-radius-full);
  color: var(--vf-color-primary);
  font-size: var(--vf-font-size-xs);
  font-weight: var(--vf-font-weight-strong);
  line-height: 1.6;
  white-space: nowrap;
  text-decoration: none;
}
.vf-mark:hover { background: var(--vf-color-primary-soft); }
```
