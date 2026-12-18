# 앱 쉘과 메타데이터

layer3(`vfunc-class`)의 앱 쉘 `VApplication`과 라우트, 편집기용 메타데이터, 파일럿에서 옮기는 법, 샘플 프로젝트, 전체 클래스 목록입니다. 화면 템플릿은 [폼 템플릿](class-forms.md)에 있습니다.

## 앱 쉘과 라우트

```js
class Admin extends vf.VApplication {
  canEnter(ctx) { return ctx.path !== '/admin'; }   // 화면 편의일 뿐입니다
}
new Admin({
  title: 'Admin',
  menu: [{ id: 'home', label: 'Home', route: '/' }, { id: 'customers', label: 'Customers', route: '/customers' }],
  routes: { '/': Dashboard, '/customers': Customers, '/customers/:id': CustomerView },
  notFound: Missing,
  deniedRoute: '/denied'
}).mount('#app');
```

- 헤더, 사이드바 메뉴(`VNavTree`), 본문(`VContainer`), 푸터. 메뉴 버튼으로 사이드바를 접습니다. 화면이 좁으면(48rem 이하) 메뉴는 닫힌 채 시작하고, 열면 본문 위에 겹쳐 뜨며, 링크를 따라가면 다시 닫힙니다. 폼은 `{ params, query, path, route }`를 props로 받습니다.
- 폼을 불러오다 실패하면(`makeControls`가 거부됨, 서버의 403 등) 쉘은 반쯤 그려진 폼 대신 안내와 "다시 시도" 단추를 보여 줍니다. 다르게 하려면 `onLoadError(err, ctx, target)`를 덮어씁니다(401이면 로그인으로 보내기 등).
- 앱이 화면 전체를 쓰고 본문만 스크롤되게 하려면 `html, body, #app { block-size: 100%; }`를 주세요. 주지 않아도 레이아웃은 내용 높이로 그려집니다.
- 클래스에 `add`, `remove`, `slot`, `area`, `children`, `place`, `listen`, `mount`, `destroy`, `setState`, `refresh`, `search`, `rootTag`, `rootAttrs`라는 이름의 메서드를 정의하지 마세요. 엔진이 부르는 이름이라 클래스를 만들 때 `TypeError`로 바로 실패합니다(개발용과 운영용 파일 모두). `addPost`, `removeRow`처럼 다른 이름을 쓰세요.
- 라우터는 `vf.router`이고 기본은 해시 모드입니다. 한 페이지에 쉘은 하나만 둡니다.
- 쉘에는 템플릿 같은 자리 훅(`getHeaderLayout` 등)이 없습니다. 헤더와 푸터에 넣을 것은 `makeControls()`에서 `this.add(child, 'header')`, `this.add(child, 'footer')`로 붙입니다.
- `onDenied(ctx)`를 덮을 때는 `super.onDenied(ctx)`도 부릅니다. 부르지 않으면 `deniedRoute`로 가지 않습니다. 메뉴에 없는 화면(`/denied`)에서는 마지막으로 고른 메뉴 항목이 현재 항목으로 남습니다.
- 만들 때 한 번만 읽는 props가 있습니다: `VApplication`의 `menu`·`routes`·`notFound`·`mode`·`base`, `VToolbar`의 `items`, `VRecordForm`의 `fields`·`values`, `VLoginForm`의 `auth`, `VErrorForm`의 버튼 함수. 나중에 `setState`로 바꿔도 반영되지 않으니 다시 만들거나 메서드(`setValues()`, `setDisabled()`)를 씁니다.
- `canEnter(ctx)`는 폼을 불러오기 전에 묻습니다(`true`, `false`, 이동할 경로, 또는 그것의 Promise). **클라이언트 검사는 접근 통제가 아닙니다.** 권한은 서버에서 확인하고, 로그인은 HttpOnly 쿠키에 둡니다. 쉘은 로그인을 저장하지 않습니다.
- `VNavTree`는 네이티브 목록·링크·버튼입니다. 탭 정지는 한 곳이고 방향키로 항목 사이를 움직입니다.
- `menu` 항목은 `{ id, label, route?, disabled?, children? }`입니다. `route`는 `routes`의 경로이고, 쉘이 이것을 링크(`router.href(route)`)로 바꿔 `VNavTree`에 줍니다. `VNavTree`를 직접 쓸 때의 `href`와 다르니, 쉘의 메뉴에 `href`만 주면 링크가 아니라 버튼이 됩니다.
- `mark: true`는 제목 뒤에 vfunc 마크(layer2 `vf.vsMark('class')`)를 붙여 이 앱이 layer3로 만들어졌음을 알립니다. 제목은 그대로 이스케이프됩니다. 기본은 꺼져 있고 보일지는 앱이 정합니다.

## 편집기를 위한 메타데이터

모든 클래스는 이름, props(타입·에디터·기본값), 메서드, 이벤트, 훅, 자리를 `static meta`로 가집니다. 폼 편집기가 컴포넌트를 목록에 띄우고 속성 패널을 그릴 수 있도록 한 모양입니다.

```js
vf.VClass.list({ category: 'input' });           // 메타데이터 목록
const input = vf.VClass.create('VInput', { label: 'Name' });
input.toJSON();                                    // { name: 'VInput', props: { label: 'Name' }, regions: {} }
```

- `vf.VClass.get('VButton').meta`에서 `props`는 `{ prop이름: 정보 }` 객체이고 `methods`, `events`, `hooks`, `regions`는 배열입니다(없는 클래스에는 키가 없음). 속성 패널은 `Object.keys(meta.props)`로 돕니다(`for…of`로 돌면 `TypeError`).
- 등록부는 `register(Class)`(이름은 덮어쓰지 않음), `get`, `list`, `create`입니다. 내 클래스는 `static meta`를 가져야 등록됩니다(이름은 `ext.`로 시작하길 권합니다).
- `dist/vfunc-class.meta.json`에 모든 클래스와 한국어·영어 설명이 있습니다. `examples/gallery`는 이 데이터만으로 속성 패널과 로그를 그립니다.
- `toJSON()`의 값은 state의 값 그대로입니다. 그 안의 함수(`VApplication`의 `routes`에 넣은 클래스 등)는 `JSON.stringify`를 거치면 빠집니다(`routes`가 `{}`가 됨). 화면을 저장할 때는 이름을 따로 보관하세요.
- 메타데이터에 없는 것: `VModal.open`, `VToast.notify`, `VClass.register` 같은 정적 함수와 상자(`VBox`, `VVBox`, `VHBox`)의 `getProp` / `setProp` / `setProps`. `VExcelSheetjs`는 등록부에 있지만 화면이 없는 도구라 `mount`나 `toJSON`이 없습니다.

## 파일럿에서 옮기기

파일럿 `VClass` 계열을 옮길 때 바뀌는 것입니다.

| 파일럿 | 지금 |
|---|---|
| `new VClass($pnodeOrId, options)` | `new VClass(props)`, 부모는 `mount(parent)`로 |
| `getTemplate()` 문자열 | `template(state)` → `vf.html` |
| `events() { 'click .sel': 'm' }` | `delegates() { 'click save': 'onSave' }` (`data-action`에 걸림) |
| `onInit` → `onRender` → `makeControls` → `makeLayout` → `refreshControls` | `onInit` → 첫 그리기 → `makeControls` → `makeLayout` → `refreshControls` |
| `initPromise` | `ready` |
| `registerChild(child)` | `add(child, 자리)`는 소유, `{ keep: true }`는 빌림 |
| `setTheme()`, `setStyle()` | 없음. 토큰과 `data-*`로 |
| `localStorage` 로그인 | 없음. `canEnter` 훅과 서버 확인 |
| `VVBox`, `VHBox` | 그대로(`VBox` 상속) |
| `VTab`, `VHTabBar`, `VVTabBar` | `VTab`, `VHTabBar`, `VVTabBar`(탭 줄은 `VTabBar` 상속), 옆 탭은 `VSideTab` |
| `VLayoutForm` 계열 15개 | 같은 이름으로 16개: 코어 6개(`VLayoutForm`, `VSingleBodyForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`)와 데이터 파일의 `VSearch{Grid,Chart,Frame}Form`, `VSearch{Grid,Chart}{Grid,Chart,Frame}Form`, `VTreeMasterForm`. 칸의 그리드·차트 클래스는 `static Grid` / `Chart` / `Tree`로 바꿉니다 |
| `VDataTable`, `VConfirmDialog`, `VToast` | `VGrid`, `VConfirm`, `VToast`(layer2 이름에서 `vs`/`vf`를 뗀 이름) |
| `VValueControl`, `VOverlayControl`, `VDataControl` | 없음. `VControl`과 layer2가 맡음 |
| 카탈로그 3개(`class-catalog.js` …) | `static meta` 하나(`catalog.json`이 원본) |

## 샘플 프로젝트

`projects/SimpleFrontend01`은 layer3로 만든 완성형 관리자 사이트이며 파일럿의 모든 화면을 새로 썼습니다. 저장소 루트에서 `python -m http.server 8080`을 띄우고 `/projects/SimpleFrontend01/`을 열면 페이지 안의 모의 서버(WebAssembly로 컴파일한 SQLite)로 네트워크 없이 실행됩니다. 서드파티 코드는 라이선스와 함께 `vendor/`에 들어 있습니다. 서버로 가는 호출은 모두 `js/api/client.js` 한 파일을 지나고 `js/api/routes.js`가 메서드와 경로를 적어 두므로, 그 경로에 답하는 백엔드가 모의 서버를 대신할 수 있습니다(`?mode=http`). 파일럿 화면과 layer3 클래스의 대응표는 프로젝트 README에 있습니다. 짝이 되는 `projects/SimpleBackend01`(Spring Boot, MyBatis, 기본은 내장 H2)이 같은 호출 67개에 모두 답하며, 프런트 파일도 같은 출처로 내보내고, README에 적힌 쿠키 세션, 호출표 기본 거부, CSRF 방어, 서버 쪽 HTML 정화를 갖췄습니다. 프런트의 브라우저 시험 49개가 모의 서버와 이 서버에서 똑같이 통과합니다.

## 클래스 목록

{{classes}}

모든 props, 메서드, 이벤트, 자리는 `ai/ko/classes.md`(AI용, 생성)와 `dist/vfunc-class.meta.json`에 있습니다. 예제는 [예제](examples.md)의 `layer3/examples`(`admin-app`, `gallery`)입니다.
