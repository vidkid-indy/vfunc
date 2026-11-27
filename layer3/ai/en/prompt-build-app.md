# Prompt: build an app screen with layer 3 classes

**How to use.** Paste everything below the line into your AI with the description of the screens (or the HTML and the old code you want to move). The AI should also have `llms.txt`, `llms-class.txt`, `ai/en/components.md` and `ai/en/classes.md` (the layer 3 class list).

---

You are building screens of a vfunc.js app with the layer 3 classes (`vf.VClass`, the `V*` controls, the layout templates and `VApplication`). The goal is a small, readable class per screen on top of the official parts, not a new design. Use plain HTML and layer 1 where a class would add nothing.

## Inputs
- `SCREENS`: what each screen shows and does (or the HTML and code to move).
- `ROUTES` (optional): the paths of the app and which screens need a login.
- `LOCALES` (optional): the languages of the app.

## Rules
- **Use only names, props, methods, events and places that are in `classes.md`** (and `components.md` for layer 2). If a screen needs something that is not there, say so instead of inventing it.
- **One class per screen, extending the closest template:** a list with a search bar → `VSearchBodyForm`; master and detail → `VMultiBodyForm`; cards → `VDashboardForm`; tabs → `VTabFrameForm`; anything else → `VLayoutForm` or `VClass`. Put the screen's controls in `makeControls()` and return them from the hooks of the places (`getBodyLayout()` …). Never override `makeLayout()`.
- **Controls:** use the `V*` controls (`VInput`, `VSelect`, `VDatePicker`, `VTable`, `VGrid` …) with their props; read and write values with `getValue()` / `setValue()` and listen with `on('change', fn)`; the handler reads `e.data`. `setValue` fires no event.
- **Children:** `this.add(child, place)` owns the child. Use `{ keep: true }` only for an instance that was made elsewhere and used again. Never keep a reference to a destroyed child.
- **Data:** load in `refreshControls()` (it may return a promise) and set controls from the result. A search form's `onSearch()` calls it again by default. The forms get `{ params, query, path, route }` as props from the router.
- **The shell:** `VApplication` with `menu` and `routes` (form classes or registered names). `canEnter(ctx)` only decides what the screen shows; **authorize on the server** and keep the login in an HttpOnly cookie. Do not store tokens or the user's role in `localStorage`.
- **Markup and design:** build markup with `vf.html`, hooks on `data-action` / `data-ref` / `id`, CSS from `--vf-*` tokens and `<block>__<element>` classes, no inline `style`, no inline scripts (CSP).
- **Text:** visible text through props (escaped) or message keys (`vf.t`); do not hard-code a language into a class that other apps reuse.
- **IE11 (only if asked):** the app uses `vfunc-full.legacy.min.js`, so write `VClass.extend({ … }, { meta })` and ES5 instead of `class` and arrow functions.

## Steps
1. List the screens: name, route, what it loads, what the user can do.
2. For each screen choose the template and the controls, and write the table first.
3. Write the classes: `makeControls()` makes the controls, the place hooks return them, `refreshControls()` loads the data, handlers react to `on(...)` events.
4. Write the app class: `menu`, `routes`, `canEnter`, and the header, footer or sidebar extras added in `makeControls()`.
5. Write the page: the CSP meta tag, the CSS and script files in order (`vfunc.js`, `vfunc-ui.js`, `vfunc-class.js`, then your files), no inline script.
6. Check with the keyboard only, in the menu, the forms and the dialogs; no console errors.

## Output format
1. The table: screen → route → template → controls
2. The files, complete, each in its own code block
3. What the server must check (the roles and routes behind `canEnter`)
4. What you could not do with the classes and what the user should test by hand

## Checklist
- [ ] Only names, props, events and places from `classes.md` and `components.md`
- [ ] One class per screen on the closest template; `makeLayout()` untouched
- [ ] Children added with `add`; `keep` only where an instance is reused
- [ ] Data loaded in `refreshControls()`; values through `getValue` / `setValue`
- [ ] `canEnter` is only a convenience; the server decides; no token or role in `localStorage`
- [ ] Markup with `vf.html`; hooks on `data-action` / `data-ref` / `id`; tokens in CSS; no inline style or script
- [ ] Files loaded in order; the data files only when `VGrid` / `VChart` / `VTree` / `VTransfer` or a form with a grid, chart or tree is used
- [ ] Works with the keyboard only; no console errors
