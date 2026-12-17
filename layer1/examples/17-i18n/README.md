# 17 i18n

vf.i18n.setup: allow-listed locale loading, vf.t with plurals, data-i18n attributes, Intl formats and re-render on locale change. / vf.i18n.setup: 허용 목록 로케일 로딩, 복수형 vf.t, data-i18n 속성, Intl 형식, 로케일 변경 시 재렌더.

- `vf.i18n.setup({ locales, fallback, load, persist })`: the first locale is the saved one, then the browser language, then `fallback`. Only locales in the allow-list are loaded. / 허용 목록의 로케일만 불러옵니다.
- ⚠️ A locale given in `messages` counts as loaded: `load` is never called for it, so keys you left out stay missing. Give every key, or add the first few with `vf.i18n.add(locale, messages, { defaults: true })` and let `load` bring the rest. / `messages`로 준 로케일은 불러온 것으로 보아 `load`를 부르지 않습니다. 빠진 키는 계속 비어 있으니 전부 주거나, 일부만 먼저 줄 때는 `{ defaults: true }`로 넣으세요.
- `vf.t('cart.items', { count })` fills `{count}` and picks the plural form (`zero` / `one` / `other`). The result is plain text, escaped by `vf.html`. / 치환과 복수형, 결과는 평문입니다.
- Published markup is translated with `data-i18n="key"` (text only, never HTML) and `data-i18n-attr="placeholder:key; aria-label:key"` (allowed attributes only). / 퍼블리싱 HTML은 속성으로 번역합니다.
- `vf.fmt.currency` / `vf.fmt.date` follow the current locale through `Intl`. / 날짜·숫자는 현재 로케일로 포맷합니다.
- On a locale change: re-render components and call `vf.i18n.apply()` again. `<html lang>` is updated for you. / 로케일이 바뀌면 다시 렌더하고 apply를 부릅니다.
- ⚠️ A component renders when it is **created**. Create components that call `vf.t` after `setup()` resolves, or they render missing keys (the development build warns). / 컴포넌트는 **만들 때** 렌더합니다. `vf.t`를 쓰는 컴포넌트는 setup 이후에 만드세요.
