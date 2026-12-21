# 13 with-tailwind

Tailwind utility classes for looks and data-action for behaviour; state stays in aria-* / data-state and @theme maps colors to --vf-* tokens. / Tailwind 유틸리티 클래스로 모양을, data-action으로 동작을 붙이고 상태는 aria-*·data-state로 표현하며 @theme으로 색을 --vf-* 토큰에 매핑합니다.

- Tailwind utility classes for looks, `data-action` for behaviour. / 모양은 유틸리티 클래스, 동작은 data-action.
- **Classes do not change with state.** State is written to `aria-pressed` and `data-state`, and Tailwind variants (`aria-pressed:bg-primary`, `group-data-[state=done]:line-through`) style it. / 상태는 속성으로 쓰고 Tailwind 변형이 꾸밉니다.
- `@theme` maps Tailwind colors onto `--vf-*` tokens, so a new `tokens.css` restyles Tailwind screens and vfunc components together (plan K-4, Tailwind track). In this track a design change may edit classes in `render`, but never the logic. / `@theme`로 토큰에 연결합니다. 이 트랙에서는 디자인 적용 때 render의 클래스를 고쳐도 되지만 로직은 고치지 않습니다.
- Write `@theme` in the page's `<style type="text/tailwindcss">`, as `index.html` does: the browser build compiles that element, not a linked `.css` file, where `@import "tailwindcss"` is fetched as a file (404) and `@theme` is ignored. / `@theme`은 `index.html`처럼 페이지 안 `<style type="text/tailwindcss">`에 씁니다. 브라우저 빌드는 이 요소를 컴파일하며, 링크한 `.css` 파일에서는 `@import "tailwindcss"`를 파일로 요청해 404가 나고 `@theme`도 적용되지 않습니다.
- `@tailwindcss/browser@4.3.3` (MIT) builds CSS in the browser and injects a `<style>` element, so this page's CSP needs `style-src 'unsafe-inline'` (scripts stay strict). **For production, build a CSS file with the Tailwind CLI** and drop `'unsafe-inline'`. The exact URL and SRI are in this example's `index.html`. / 운영에서는 Tailwind CLI로 CSS를 빌드하세요. 정확한 주소와 SRI는 이 예제의 `index.html`에 있습니다.
