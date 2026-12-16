# Vani Prompt Builder / 바니 프롬프트 빌더

Check the app, platform, architecture and layout you want, and the page assembles a prompt for an AI coding tool with the vfunc rules and a checklist in it. / 만들 앱과 플랫폼, 아키텍처, 화면 구조를 체크하면 vfunc 규칙과 점검표가 들어간 AI 코딩 도구용 프롬프트를 조립해 줍니다.

Made with vfunc (layer 1 and vfunc-ui), so its mark is `vfunc ui`. A member of the vani family. / vfunc(layer 1과 vfunc-ui)로 만들어 마크는 `vfunc ui`입니다. 바니 패밀리의 한 식구입니다.

## Run / 실행

From the repository root (the page uses `layer1/` and `layer2/dist/` by relative path): / 저장소 루트에서 엽니다(페이지가 `layer1/`, `layer2/dist/`를 상대 경로로 씁니다):

```bash
python -m http.server 8080
```

- Open `http://localhost:8080/projects/PromptBuilder/`. `?lang=ko` or `?lang=en` picks the language, and `?vfdebug=1` turns on vfunc's strict mode. / `http://localhost:8080/projects/PromptBuilder/`을 엽니다. `?lang=ko`나 `?lang=en`으로 언어를 고르고, `?vfdebug=1`은 vfunc strict 모드입니다.
- Opening `index.html` as a file also works inside a copy of the repository; the layer 3 prompts then name vfunc-class without its version. / 저장소 사본 안에서는 `index.html`을 파일로 바로 열어도 됩니다. 이때 layer 3 프롬프트에는 vfunc-class의 버전이 빠집니다.
- The links to the vfunc site and the vani family page are relative to the built site (`npm run site`). / vfunc 사이트와 바니 패밀리로 가는 링크는 빌드한 사이트(`npm run site`)에서 동작합니다.

## The four tabs / 탭 네 개

| Tab / 탭 | What it does / 하는 일 |
| :--- | :--- |
| Simple / 간단 버전 | The default, for vfunc-ui. A name and five groups of checks (platform, layout, data, back end, options); the prompt below follows every check. / 기본 탭이며 vfunc-ui 기준입니다. 앱 이름과 체크 그룹 5개(실행 환경, 화면 구조, 데이터, 백엔드, 추가 옵션)를 고르면 아래 프롬프트가 바로 바뀝니다. |
| Detailed / 상세 버전 | 27 architecture presets in 9 categories, with search, settings per axis, and a warning with a one-click fix when choices conflict. / 9개 카테고리의 아키텍처 프리셋 27종, 검색, 축별 세부 설정, 선택이 충돌할 때의 경고와 1클릭 보정. |
| General / 공용 기능 | Prompts for work without vfunc: debugging, refactoring, code review, tests, SQL, documents, design review. / vfunc와 상관없는 작업(디버깅, 리팩토링, 코드 리뷰, 테스트, SQL, 문서화, 설계 검토)의 프롬프트. |
| Guide / 사용법 | Three steps to start, which tab to use, four recipes that fill in a tab, and what to check in the AI's answer. / 시작 3단계, 탭 고르는 법, 탭을 채워 주는 레시피 4종, AI의 답에서 확인할 것. |

The choices stay in the address, so "Share link" gives the same screen to someone else. The text you type is sent nowhere; note that the app name is part of the shared address. / 고른 내용은 주소에 남아 "링크 공유"로 같은 화면을 전할 수 있습니다. 입력한 글은 어디에도 전송하지 않습니다. 다만 앱 이름은 공유 주소에 들어갑니다.

## The top bar / 상단바

The top bar is the one of the vfunc site: the same items, order and look, and the same saved theme. When the menu of the site changes (`gnbHtml` in `build/site.mjs`), change `index.html` and the `gnb*` texts too; a browser test compares them. / 상단바는 vfunc 사이트의 것과 항목, 순서, 모양, 저장된 테마가 같습니다. 사이트 메뉴(`build/site.mjs`의 `gnbHtml`)를 바꾸면 `index.html`과 `gnb*` 문구도 함께 고칩니다. 브라우저 테스트가 둘을 비교합니다.

## Versions in the text / 문구 속 버전

No current version is written by hand: the page and the prompts use `vf.version`, and layer 3 prompts read the vfunc-class version from `layer3/dist/vfunc-class.meta.json`. "1.5.0+" in a rule says since when the rule applies. / 현재 버전은 손으로 쓰지 않습니다. 화면과 프롬프트는 `vf.version`을, layer 3 프롬프트는 `layer3/dist/vfunc-class.meta.json`의 vfunc-class 버전을 씁니다. 규칙에 적힌 "1.5.0+"는 그 규칙이 적용되기 시작한 버전입니다.

## Files / 파일

```
index.html                  published HTML + CSP, no inline script or style
tokens.css                  the only raw values (vanilla cream palette, sizes)
style.css                   var(--vf-*) and var(--app-*) only
app.js                      the four tabs, languages, theme, address
core/axes.js                categories, layers, platforms, storages, back ends, layouts
core/presets.js             the 27 presets
core/guards.js              conflicts and their fixes, CSP, guard rules
core/composer.js            the prompts of the Detailed tab
core/simple.js, common.js   the prompts of the Simple and General tabs
core/i18n-en.js             screen texts (Korean and English) and the English data
assets/vani-icon.png        the mascot of the top bar (a copy of site/assets/img/vani/vani-icon.png)
assets/vani-prompt.svg      the picture (a copy of site/assets/img/family/prompt-builder.svg)
design/vani-prompt-spec.md  the mascot spec
test/e2e/builder.e2e.js     browser tests (npm run test:examples)
```

Apache-2.0.
