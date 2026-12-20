# vfunc.js

**UI를 평범한 함수로. 빌드도, 가상 DOM도 없이 — 스크립트 파일 하나로.**

[English](README.md) · [웹사이트](https://vidkid-indy.github.io/vfunc/ko/) · [토론 게시판](https://github.com/vidkid-indy/vfunc/discussions)

> **상태: vfunc 1.5.2, vfunc-class 0.9.3.** 버전이 따로인 npm 패키지 두 개이며 유의적 버전(semver)을 따릅니다(`vfunc-class`은 1.0 전이라 새 MINOR 버전에서 API가 바뀔 수 있습니다). `vfunc`(엔진 layer1과 컴포넌트 layer2), `vfunc-class`(클래스 계층 layer3).

vfunc.js는 인터랙티브한 페이지와 SPA를 만드는 작은 바닐라 자바스크립트 라이브러리입니다.
핵심 개념은 **"HTML은 그대로 쓰고, 제어가 필요한 곳만 vfunc 컴포넌트로 만든다"**입니다.

- **빌드 없음** — `<script>` 하나로 시작합니다. 번들러도, JSX도, 트랜스파일러도 필요 없습니다. min+gzip 9.6KB.
- **퍼블리싱 HTML과 함께** — `vf.attach`로 디자이너나 퍼블리셔가 만든 마크업에 동작만 붙입니다.
- **기본이 안전** — `vf.html`은 모든 값을 위치에 맞게 이스케이프하고, `on*` 속성·따옴표 없는 값·`javascript:` URL을 거부합니다.
- **AI에게 맡기기 쉬움** — 구조가 하나입니다. 상태는 `state`, 화면은 `render`, 이벤트는 `delegates`입니다. `llms.txt` 레퍼런스, `AGENTS.md` 템플릿, 프롬프트가 패키지에 들어 있습니다. 규칙 파일을 주면 어디까지 되는지는 [평가 이력](https://vidkid-indy.github.io/vfunc/ko/eval-history.html)에 남기고 있으며, 통과하지 못한 과제도 있습니다(번역 키 누락, CSP에 막히는 코드, 로딩 상태 누락 등). 한 번에 끝내려 하지 말고, 개발용 파일로 열어 콘솔의 `[vfunc]` 경고와 오류를 AI에게 다시 주어 고치는 단계를 두세요.
- **SPA 지원** — 라우터, 스토어, 다국어, 숫자·날짜 포맷이 들어 있습니다.
- **디자인과 분리** — 로직과 디자인이 나뉘어 있어서, 디자인은 나중에 CSS 토큰만 바꿔 적용할 수 있습니다.

## 설치

스크립트 태그(정확한 버전과 SRI 해시를 그대로 둡니다):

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
  render: (s) => vf.html`<button type="button" data-action="inc">${s.count}번 클릭</button>`,
  delegates: [{ selector: '[data-action="inc"]', eventType: 'click',
                onEvent: (e) => { e.sender.count++; } }]
});
counter.mount('#counter');
```

npm(ES 모듈, 브라우저에서도 번들러 없이 씁니다):

```bash
npm install vfunc
```

```js
import vf from 'vfunc';
```

| 파일 | 용도 |
|---|---|
| `dist/vfunc.min.js` | 운영용, 전역 `vf` |
| `dist/vfunc.js` | 개발용, 경고 포함 |
| `dist/vfunc.esm.min.js`, `dist/vfunc.esm.js` | ES 모듈 |
| `dist/vfunc.legacy.min.js` | IE11과 Edge IE 모드(ES5, 같은 API) |
| `css/vfunc.tokens.css` | 선택 사항인 중립 디자인 토큰(`--vf-*`) |
| `ai/` | `llms.txt`, `llms-full.txt`, `AGENTS.md` 템플릿, 프롬프트, 디자인 템플릿 |

나머지 계층은 이 파일 뒤에 불러오는 선택 파일입니다:

| 파일 | 용도 |
|---|---|
| `dist/vfunc-ui.min.js`, `dist/vfunc-ui.css` | layer2: 컴포넌트 |
| `dist/vfunc-ui-data.min.js` | layer2: 그리드, 차트, 트리, 전송 목록 |
| `dist/vfunc-all.min.js` | layer1과 layer2를 한 파일로 |
| `dist/vfunc-ui.esm.min.js`, `dist/vfunc-ui-data.esm.min.js` | layer2의 ES 모듈(`.min`을 뺀 개발용도 있음). 같은 폴더의 `vfunc.esm.js`(min이면 `vfunc.esm.min.js`)를 가져오므로 엔진과 같은 폴더에 둡니다 |

layer3는 버전이 따로인 패키지입니다(`npm install vfunc vfunc-class`). 파일은 `vfunc`의 파일 뒤에 불러옵니다([안내](layer3/README.md)).

| `vfunc-class`의 파일 | 용도 |
|---|---|
| `dist/vfunc-class.min.js`, `css/vfunc-class.css` | layer3: `VClass`, `V*` 컨트롤, 레이아웃 템플릿, 라우트와 메뉴가 있는 앱 쉘 |
| `dist/vfunc-class-data.min.js` | layer3: `VGrid`, `VChart`, `VTree`, `VTransfer`와 검색줄 + 그리드 폼 |
| `dist/vfunc-class-thirdparty.min.js` | layer3: AG Grid, Tabulator, Chart.js, ECharts, SunEditor, SheetJS 래퍼(벤더 라이브러리는 들어 있지 않음) |
| `dist/vfunc-full.min.js` | layer1~3을 한 파일로 |

## 배우기

- [웹사이트](https://vidkid-indy.github.io/vfunc/ko/) — 시작하기, 가이드, API 레퍼런스, AI 프롬프트.
- [예제](https://vidkid-indy.github.io/vfunc/layer1/examples/) — 빌드 없이 실행하는 샘플 21종([소스](layer1/examples/)). [layer2](https://vidkid-indy.github.io/vfunc/layer2/examples/)(컴포넌트 갤러리 등)와 [layer3](https://vidkid-indy.github.io/vfunc/layer3/examples/)(관리자 앱, 모든 클래스의 갤러리, 플레이그라운드) 예제도 있습니다.
- [SimpleFrontend01](projects/SimpleFrontend01/) — layer3로 만든 완성형 관리자 사이트(로그인, 사용자, 역할, 메뉴, HTML 에디터가 있는 게시물, 설정, 로그, 엑셀)로 페이지 안에 모의 서버가 있습니다. 빌드도 네트워크도 없이 저장소에서 바로 실행됩니다.
- [SimpleBackend01](projects/SimpleBackend01/) — 그 사이트의 백엔드(Java, Spring Boot, MyBatis, 내장 H2 또는 MySQL): 호출 67개 전부, 쿠키 세션, 호출표 기본 거부, CSRF 방어, 서버 쪽 HTML 정화. 프런트의 브라우저 시험 49개가 모의 서버와 이 서버 양쪽에서 통과합니다. JDK 17이 필요하고 Gradle로 빌드하며, 저장소의 다른 곳은 빌드가 필요 없습니다.
- [스타터](layer1/starter/) — 라우터, 스토어, 다국어, 테마, 버전 폴더 배포가 들어 있는 프로젝트 뼈대.
- [AI 킷](layer1/ai/) — `llms.txt`와 `AGENTS.template.md`를 AI 어시스턴트에게 주세요.
- [확장](EXTENDING.md) — vfunc를 고치지 않고 `vf.use`로 플러그인을 붙이는 방법.

## 지원 브라우저

| 빌드 | 브라우저 |
|---|---|
| `vfunc.min.js`, ESM | Chrome, Edge, Firefox, Safari 최신 버전(데스크톱·모바일). 변경할 때마다 Chromium, Firefox, WebKit에서 테스트합니다 |
| `vfunc.legacy.min.js` | Internet Explorer 11과 Edge IE 모드. 앱 코드도 ES5로 써야 합니다 |

## 레이어

| 레이어 | 내용 | 패키지 | 처음 버전 |
|---|---|---|---|
| layer1 | 엔진 `vf.vfunc`와 헬퍼(`attach`, `html`, `router`, `store`, `i18n`, `fmt`) | `vfunc` | 1.0 |
| layer2 | 클래스 없는 컴포넌트(`vs*`는 마크업, `vf*`는 인스턴스 반환), 그리드, 차트, 트리, 서드파티 어댑터(`vfunc/ui`, `vfunc/ui/data`, `vfunc/adapters/*`) | `vfunc` | 1.0 |
| layer3 | 클래스 계층: `VClass`, `V*` 컨트롤, 레이아웃 템플릿, 앱 쉘, 그리드·차트·트리 폼, 서드파티 라이브러리 래퍼(`vfunc-class`, `vfunc-class/data`, `vfunc-class/thirdparty`). 편집 도구는 나중에 | `vfunc-class` | 0.8 |

필요한 만큼만 얹습니다. 자유롭게 짜고 싶으면 layer1, 화면을 일관되게 만들고 싶으면 정해진 컴포넌트로 선택지를 좁히는 layer2, 화면이 많은 업무 앱이면 layer3입니다.

## 누구를 위한 라이브러리인가

- **잘 맞는 곳:** 혼자 만드는 작은 도구, 사내 업무 화면, AI로 빠르게 만드는 작은 앱, 빌드 없이 돌리는 데모와 교육용 예제.
- **다른 도구가 나을 수 있는 곳:** 큰 팀이 큰 생태계를 전제로 만드는 앱, 수천 행을 자주 바꾸는 화면, 이미 React·Vue로 잘 돌아가는 프로젝트.

큰 프레임워크를 대신하려는 것이 아닙니다. 지금까지 과하게 무거웠던 작은 화면을 가볍게 만들려는 것입니다.

## 기여와 보안

- [CONTRIBUTING.md](CONTRIBUTING.md) — 기여는 DCO(`Signed-off-by`) 방식으로 받습니다.
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md) — 취약점은 공개 이슈가 아니라 비공개로 제보해 주세요.

## 라이선스

[Apache License 2.0](LICENSE). vfunc.js는 보증 없이 있는 그대로(AS IS) 제공합니다. 특히 중요·금융·의료·안전 시스템에서는 직접 검증한 뒤 사용하세요. 정확한 조건은 [LICENSE](LICENSE) 7·8조를 따릅니다.

vfunc.js를 재배포할 때는 배포 파일의 헤더 주석과 [NOTICE](NOTICE) 파일을 유지해 주세요.
