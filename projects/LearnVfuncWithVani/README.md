# Learn vfunc with Vani / 바니랑 vfunc 배우기

A vfunc skill tree, one step at a time: learn vfunc one concept per node, like a skill tree in a game. On every node you see it, touch it, ask an AI to do it, and judge the result. / 한 칸씩 배우는 vfunc 스킬 트리: 게임의 스킬 트리처럼 노드 하나에 개념 하나씩 vfunc를 배웁니다. 노드마다 보고, 만지고, AI에게 시키고, 판정합니다.

Version 0.1.0 ([changelog](CHANGELOG.md)), made with vfunc 1.4.0 (layer 1 and vfunc-ui), so its mark is `vfunc ui`. A member of the vani family. / 버전 0.1.0([변경 기록](CHANGELOG.md)), vfunc 1.4.0(layer 1과 vfunc-ui)으로 만들어 마크는 `vfunc ui`입니다. 바니 패밀리의 한 식구입니다.

## Run / 실행

From the repository root (the page uses `layer1/` and `layer2/dist/` by relative path): / 저장소 루트에서 엽니다(페이지가 `layer1/`, `layer2/dist/`를 상대 경로로 씁니다):

```bash
python -m http.server 8080
```

Open `http://localhost:8080/projects/LearnVfuncWithVani/`. Add `?vfdebug=1` for vfunc's strict mode. The links to the vfunc site and the vani family page are relative, so they work on the built site (`npm run site`). / `http://localhost:8080/projects/LearnVfuncWithVani/`을 엽니다. `?vfdebug=1`을 붙이면 vfunc strict 모드입니다. vfunc 사이트와 바니 패밀리로 가는 링크는 상대 경로라 빌드한 사이트에서 동작합니다.

## What is in it / 들어 있는 것

- **83 nodes / 83노드**: L1 vfunc core 38, L2 vfunc ui 22, L3 vfunc class 23. Six branches per layer and a boss per layer; a node sits one row below its prerequisites. Nothing is locked. / 레이어마다 가지 6개와 보스, 노드는 선행 노드 아래 줄에, 잠금 없음.
- **Paths / 직업 선택**: all, first-timer (16 nodes), publisher, SPA, business apps, fast with AI, with the time left. Vani raises a flag beside the next node. / 남은 시간과 다음 추천 노드의 바니.
- **Node card / 노드 카드**: concept, worth seeing first, see, code (changed lines), touch, ask (copy an AI request and the checks), judge (a question), mark as done, ask an AI tutor. / 개념, 먼저 볼 것, 보기, 코드, 만지기, 시키기, 판정, 완료, AI 튜터.
- **Fully written nodes / 본문을 다 쓴 노드**: the whole first-timer path (16 nodes: code with the changed lines, a question) and Spot the bugs. The other nodes have the concept, the mission and the material. The code of the lessons is run by the tests. / 처음 온 개발자 경로 16노드 전부(바뀐 줄을 표시한 코드, 질문)와 버그 찾기. 나머지 노드는 개념, 미션, 재료. 레슨의 코드는 테스트가 실제로 실행합니다.
- **Rewards / 보상**: beating a layer's boss gives its vfunc mark (`vf.vsMark`) and a cheering vani. / 보스를 깨면 그 레이어의 vfunc 마크.
- Korean and English, light and dark, phones (bottom sheet), an address per node (`#/n/l1-reuse`). Progress stays in this browser (`localStorage`). / 한국어·영어, 라이트·다크, 휴대폰, 노드 주소, 진행은 이 브라우저에만.

## Versions in the text / 문구 속 버전

No version number is written by hand. Requests say "vfunc <running version> or later (<major>.x)" from `vf.version`; layer 3 requests add vfunc-class "<line>.x (<version> or later)" from `layer3/dist/vfunc-class.meta.json`; nodes newer than 1.0.0 say since when (`since` in `js/data/tree.js`). Code with a CDN address keeps an exact version and integrity (the Spot the bugs node teaches that). The tests check that the locale files hold no version number. / 버전 숫자를 손으로 쓰지 않습니다. 요청문은 실행 중인 `vf.version`으로 "<버전> 이상 (<주 버전>.x)", layer 3은 `vfunc-class.meta.json`으로 "<줄>.x (<버전> 이상)", 1.0.0 뒤에 생긴 기능은 `since`. CDN 주소가 든 코드는 정확한 버전과 integrity를 지킵니다. 테스트가 로케일 파일에 버전 숫자가 없는지 확인합니다.

## How it uses vfunc / vfunc를 어떻게 썼나

| Node / 노드 | In this app / 이 앱에서 |
| :--- | :--- |
| Adopt existing HTML / 있는 HTML 채택 | The topbar and footer are published HTML adopted with `vf.attach` (`js/app.js`) / 상단바와 바닥글은 `vf.attach`로 채택 |
| Draw only the result area / 결과 영역만 그리기 | `render` on `#paths` and `#overall` |
| Reuse a vfunc / vfunc 재사용 | The card's demo is two instances of `greeter()` (`js/components/greeter.js`) / 카드의 데모는 `greeter()` 인스턴스 둘 |
| Keep outside widgets / 외부 위젯 지키기 | The tree's line svg and the demo area use `data-vf-keep` / 트리의 선 svg와 데모 영역 |
| Shared state / 공용 상태 | Progress, path and selection in one `vf.store`, changed only in `js/store.js` |
| Router / 라우터 | `#/n/<node>` hash routes |
| i18n / 다국어 | `vf.i18n`; published HTML with `data-i18n` + `vf.i18n.apply()` |
| vs* and vf* | `vsButton`, `vsProgress`, `vsMark`, `vfToast`, `vfConfirm` |
| Logic apart from design / 로직과 디자인 분리 | Hooks only on `data-action`, `id`, `data-ref`; states as `data-state`, `aria-pressed`; CSS reads tokens only / 훅과 상태 속성, 토큰만 쓰는 CSS |

## Files / 파일

```
index.html                 published HTML + CSP; one script, js/app.js
css/tokens.css             the only raw values (vanilla cream palette, layer colors, sizes)
css/app.css                var(--vf-*) and var(--app-*) only
js/vf.js                   the vfunc entry (the dist paths live here only)
js/app.js                  languages, topbar, footer, components, router
js/store.js                progress state and the functions that change it
js/versions.js             version wording from vf.version and vfunc-class.meta.json
js/ui.js                   toast (vfToast), confirm (vfConfirm), copy
js/data/tree.js            node metadata (no language) and pure functions
js/data/extras.js          code, answers and bug lines of the fully written nodes
js/data/lessons.js         the lessons of the first-timer path (runnable ones are tested)
js/components/*.js         paths, overall, tree, card, greeter
locales/ko.json, en.json   screen and node texts (the same keys)
assets/vani/*.svg          the four vani guide pictures
design/vani-guide-spec.md  the mascot spec and the illustration prompts
test/e2e/*.e2e.js          browser tests (npm run test:examples)
```

## Add a node / 노드 더하기

1. Add a line to `RAW` in `js/data/tree.js`: `[id, layer, branch, kind, minutes, 'prerequisite ids', 'path letters']` (and `SINCE` if the feature is newer than 1.0.0). / `RAW`에 한 줄(필요하면 `SINCE`도).
2. Write `t`, `c`, `m`, `s` under `node.<id>` in both `locales/ko.json` and `locales/en.json`. / 두 로케일에 같은 키로.
3. For a full lesson, put the code and the answer in `js/data/extras.js` and the explanation, question and choices under `ex.<id>` in the locales. / 본문은 `extras.js`와 로케일의 `ex.<id>`.
