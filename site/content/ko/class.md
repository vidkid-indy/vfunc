# 클래스 앱 (layer3)

layer3(`vfunc-class`)는 엔진과 layer2 위에 얹는 클래스입니다. 화면마다 클래스 하나를 두고, 컨트롤·컨테이너·템플릿·앱 쉘을 모아 앱을 만듭니다. 쓰는 곳에만 쓰세요. 일반 HTML과 layer1·layer2로 충분한 곳은 그대로 둬도 됩니다. layer3는 버전이 따로인 npm 패키지 `vfunc-class`이며 vfunc 1.3.0 이상이 필요합니다. 아직 릴리스 전(vfunc-class 0.8.0 예정)이라 지금은 저장소에서 `layer3/dist/vfunc-class.js`를 직접 불러 씁니다.

## 불러오기

{{class-install}}

파일 전체와 순서는 다음과 같습니다. `vfunc-ui*`, `vfunc-editor-sun*`은 `vfunc` 패키지에, `vfunc-class*`은 `vfunc-class` 패키지에 있습니다.

```html
<link rel="stylesheet" href="css/vfunc.tokens.css">
<link rel="stylesheet" href="css/vfunc-ui.css">
<link rel="stylesheet" href="css/vfunc-class.css">

<script src="dist/vfunc.min.js"></script>
<script src="dist/vfunc-ui.min.js"></script>
<script src="dist/vfunc-class.min.js"></script>
<!-- VGrid, VChart, VTree, VTransfer나 그리드·차트·트리 폼이 필요하면 -->
<script src="dist/vfunc-ui-data.min.js"></script>
<script src="dist/vfunc-class-data.min.js"></script>
<!-- 써드파티 래퍼(VGridAg, VChartEcharts, VEditorSun, VExcelSheetjs …): 벤더 라이브러리, 그 layer2 어댑터, 이 파일 순서 -->
<script src="https://cdn.jsdelivr.net/npm/suneditor@2.47.12/dist/suneditor.min.js" integrity="sha384-rtrBf5yTqCNsP2AdLoRVQYBZCwqwX5VF8dfITzV98wTXGGJ9cxv7h/6Plq8dsmB+" crossorigin="anonymous"></script>
<script src="dist/vfunc-editor-sun.min.js"></script>
<script src="dist/vfunc-class-thirdparty.min.js"></script>
<!-- 로그인 화면 VLoginForm -->
<script src="dist/vfunc-class-auth.min.js"></script>
<!-- 한국어 문구 -->
<script src="dist/vfunc-class.locale.ko.js"></script>
```

- 세 레이어를 한 파일로 쓰려면 `dist/vfunc-full.min.js`(데이터 파일은 별도)입니다. ES 모듈은 `import 'vfunc-class'`(`'vfunc-class/data'`, `'vfunc-class/thirdparty'`)입니다.
- 써드파티 파일에는 벤더 라이브러리가 들어 있지 않습니다(규칙 23). 라이브러리(정확한 버전, SRI, `crossorigin`을 붙인 CDN `<script>`)와 layer2 어댑터 파일(`vfunc-grid-ag.js`, `vfunc-grid-tabulator.js`, `vfunc-chart-echarts.js`, `vfunc-chart-chartjs.js`, `vfunc-editor-sun.js`)을 불러오거나, 라이브러리를 컨트롤에 `lib`로 줍니다. SheetJS(`VExcelSheetjs`)는 어댑터가 필요 없습니다. 이 래퍼들은 `VGrid` / `VChart`와 같은 props·메서드·이벤트라서 자리에 대신 넣을 수 있습니다(폼의 `static Grid` / `Chart`).
- IE11은 `vfunc-class.legacy.min.js`와 `vfunc-class.legacy.css`, 또는 `vfunc-full.legacy.min.js`입니다. 소스에 `class` 키워드를 쓰지 않아 ES5로도 상속할 수 있습니다(`VClass.extend`).
- 앞 파일이 빠지면 무엇이 빠졌는지 알려 주는 오류가 납니다.
- 위 경로는 파일 이름만 보인 것입니다. npm에서는 `vfunc`와 `vfunc-class` 두 패키지에 나뉘어 있습니다. 저장소에서 바로 쓸 때는 `layer1/css/vfunc.tokens.css`, `layer2/dist/vfunc-ui.css`, `layer3/dist/vfunc-class.css`와 `layer1/dist/`, `layer2/dist/`, `layer3/dist/`의 JS를 가리킵니다(`projects/SimpleFrontend01/index.html`이 그 예입니다).
- 한국어 파일은 문구를 **등록**할 뿐입니다. 쓰려면 앱을 만들기 전에 `await vf.i18n.set('ko')`로 로케일을 정해야 하고, 그렇지 않으면 `Search`, `Reset` 같은 문구가 영어로 남습니다.

## 첫 클래스

```js
class Hello extends vf.VClass {
  template(state) {
    return vf.html`<h2>Hello ${state.name}</h2><div data-ref="body" data-vf-keep="body"></div>`;
  }
  makeControls() {
    const save = new vf.VButton({ label: 'Save', variant: 'primary' });
    save.on('click', () => this.setState({ name: 'saved' }));
    this.add(save, 'body');
  }
}
new Hello({ name: 'vfunc' }).mount('#app');
```

- `props`는 상태가 됩니다(함수는 빠짐). `template(state)`는 `vf.html`로 마크업을 만듭니다.
- `this.slot('body')`는 자식을 넣는 자리(`data-ref`와 `data-vf-keep`을 가진 요소)를 만듭니다. 다시 그려도 자리와 그 안의 자식이 남습니다.
- 이벤트 위임은 `delegates() { return { 'click save': 'onSave' }; }`처럼 씁니다. `[data-action="save"]`에 걸리고, 클래스에는 걸지 않습니다.

## 생명주기와 자식

훅 순서는 `onInit` → 첫 그리기(`template`) → `makeControls` → `makeLayout` → `refreshControls` → `ready`입니다. 훅은 Promise를 돌려줄 수 있고, 던지면 `onError`로 가며 `ready`가 reject됩니다. `mount(parent)`는 `ready`를 기다립니다.

- `add(child, 자리)`는 자식을 **소유**합니다. 부모를 `destroy()`하면 함께 없어집니다.
- `add(child, 자리, { keep: true })`는 **빌립니다**. 부모가 없어져도 자식은 화면에서만 빠지고 살아 있어, 다른 곳에 다시 `mount`할 수 있습니다.
- 자식은 `VClass`, `vf.vfunc` 인스턴스, DOM 노드 어느 것이든 됩니다(노드는 늘 빌림).
- `listen(document, 'keydown', fn)`은 루트 밖 리스너로, `destroy()`가 지웁니다.
- Promise를 돌려주는 `onInit`은 첫 그리기를 막지 않습니다. `template(state)`는 지금 있는 상태로 바로 돌므로 아직 없는 데이터를 견디게 쓰세요(Promise가 끝나면 상태가 합쳐지고 루트가 다시 그려집니다).
- **내 메서드 이름으로 쓰면 안 되는 이름**: `add`, `remove`, `slot`, `area`, `children`, `place`, `listen`, `mount`, `destroy`, `setState`, `refresh`, `search`, `rootTag`, `rootAttrs`. 엔진과 템플릿이 부르는 이름이라서, 정의한 클래스는 만들 때 `TypeError`로 바로 실패합니다(운영용 `.min.js`도 같습니다). `addPost`, `removeRows`처럼 다른 이름을 쓰세요.

## V* 컨트롤

layer2 컴포넌트마다 `V*` 컨트롤이 하나씩 있습니다(`vsInput` → `VInput`, `vfTabs` → `VTabs`, `vfModal` → `VModal` …). 모두 같은 모양입니다.

```js
const date = new vf.VDatePicker({ label: 'Due', value: '2026-11-12' });
date.on('change', (e) => console.log(e.data.value));   // 핸들러는 { sender, event, data }
date.setProps({ min: '2026-01-01' });                  // 다시 그림
date.setValue('2026-12-01');                           // 이벤트를 내지 않음
```

- 컨트롤이 아닌 `VFrame`과 상자(`VBox`, `VVBox`, `VHBox`)도 `getProp` / `setProp` / `setProps`로 prop을 바꿀 수 있습니다. 내 클래스(`VClass`)는 `setState`를 씁니다.
- **파일 선택:** `VFileInput`(layer2에 짝이 없는 유일한 컨트롤)은 버튼으로 파일 창을 열고, 주변 영역에 끌어다 놓은 파일도 받습니다. `accept`(`".xlsx,image/*"`), `maxSize`(바이트), `maxFiles`, `multiple`로 거르고, 걸러진 파일은 `reject` 이벤트와 오류 문구로 알립니다. `getValue()`는 `File` 배열이며, 읽거나 서버로 보내는 일은 앱이 합니다: `file.on('change', (e) => upload(e.data.files))`.
- `getProp` / `setProp` / `setProps`, `on` / `off`, `getValue` / `setValue`, 컴포넌트의 메서드(`open()`, `next()` …).
- 값이 없는 곳에 모르는 prop이나 이벤트를 쓰면 개발 빌드가 경고합니다.
- 오버레이(`VModal`, `VDrawer`, `VConfirm`, `VToast`)는 열 때 `document.body`에 붙습니다. `ready` 전에 부르면 Promise를 돌려줍니다.
- 대화상자에 내 클래스를 넣으려면 `VModal.open(내클래스, props, { title, size })`입니다. 클래스는 props로 받은 `finish(값)`을 불러 닫고, Promise는 그 값(그냥 닫으면 `undefined`)으로 끝납니다. 짧은 알림은 `VToast.notify('저장했습니다', 'success')`로 앱 전체에 알림 영역 하나를 씁니다(일반 텍스트).
- 내 layer2형 함수를 같은 틀로 감싸려면 `vf.VControl.define({ meta, tier })`입니다.

## 컨테이너와 탭

- `VVBox` / `VHBox`(`VBox` 상속)는 세로·가로 배치(`gap`, `align`, `justify`, `wrap`, `fill`)입니다. `VFrame`은 제목이 있는 영역, `VSplitter`는 끌거나 방향키로 움직이는 두 영역입니다.
- `VContainer`의 `load(Form 또는 이름, props)`는 앞 폼을 없애고 새 폼을 넣습니다.
- 탭이 여럿이라 헷갈리기 쉽습니다. `VTabBar`(`VHTabBar`/`VVTabBar`)는 **탭 줄만** 있어 패널은 직접 바꿉니다. `VTab`은 탭 줄과 **패널**을 함께 가지고, `VSideTab`은 줄이 옆에 있는 `VTab`입니다. `VTabs`는 layer2 `vfTabs`를 감싼 컨트롤이고, `VTabFrameForm`은 탭이 있는 화면 템플릿입니다(`static Tab`에 `VSideTab`을 줄 수 있습니다).
- `VTab`은 탭 줄 아래에 탭마다 패널을 둡니다. 자리는 탭 id라서 `tab.add(child, 'profile')`입니다. 숨은 탭의 자식도 살아 있습니다. 탭 줄이 옆에 있으면 `VSideTab`입니다.

## 레이아웃 템플릿

템플릿은 자리(제목, 검색, 본문, 두 번째 본문, 버튼, 푸터)로 이루어진 화면입니다. 서브클래스는 `makeControls()`에서 컨트롤을 만들고 자리 훅(`getBodyLayout()` …)에서 돌려줍니다. 배치(`makeLayout()`)는 봉인되어 있어 덮으면 개발 경고가 납니다.

```js
class Customers extends vf.VSearchBodyForm {
  makeControls() {
    this.name = new vf.VInput({ label: 'Name' });
    this.table = new vf.VTable({ columns: [{ key: 'name', label: 'Name' }], data: [] });
  }
  getSearchFields() { return this.name; }
  getBodyLayout() { return this.table; }
  refreshControls() {                       // 처음과 검색 버튼·Enter마다
    return fetch('/api/customers?q=' + encodeURIComponent(this.name.getValue()))
      .then((r) => r.json()).then((rows) => this.table.setProps({ data: rows }));
  }
}
```

- `VSingleBodyForm`(본문 하나), `VSearchBodyForm`(검색줄 + 검색·초기화 버튼, `onSearch()`), `VMultiBodyForm`(마스터-디테일, `masterSelected(item)`), `VDashboardForm`(카드 격자), `VTabFrameForm`(탭마다 패널), `VSectionForm`(섹션을 아래로 나열, 아래 절).
- `VTabFrameForm`은 탭 위에 `bodyInfo`·`bodyInfoButtons`, 아래에 전역 버튼 자리가 있고, `getTabContent(id)`는 탭을 처음 열 때 부릅니다(`refreshTab(id)`로 다시). `VDashboardForm`은 `getKpiCards()`(`VStatCard`의 props)와 `getWidgets()`(`{ title, body, span }`)로 채울 수 있습니다(`refreshDashboard()`). `VTreeMasterForm`은 검색 항목이 없으면 검색줄이 없습니다.
- 템플릿의 자리 훅은 Promise를 쓰지 않습니다. 비동기 준비는 `makeControls()` 안에서 합니다.
- 데이터 파일의 폼(`VSearchGridForm` 등)에는 `bodyTitle`, `body2Title`(본문 위의 작은 이름표)이 있고, 체크박스·라디오(`selectable`)로 행을 고르면 불리는 훅이 있습니다: `onGridSelect(rows, keys, event)`, `onMasterGridSelect`, `onDetailGridSelect`. 그리드 열은 `format: 'number' | 'date' | 'datetime'`으로 값을 로케일에 맞게 보여 줄 수 있습니다.
- 데이터 폼의 이름은 `VSearch<마스터><디테일>Form` 꼴입니다. 앞이 **마스터**(검색줄 아래 첫 본문), 뒤가 **디테일**(마스터에서 고른 것을 보여 주는 두 번째 본문)입니다. 마스터-디테일 화면을 찾는다면 이 표나 `VMultiBodyForm`(본문 두 개를 직접 채움)입니다.

  | 본문 | 마스터 → 디테일 | 클래스 |
  |---|---|---|
  | 하나 | 그리드 / 차트 / 프레임 | `VSearchGridForm` / `VSearchChartForm` / `VSearchFrameForm` |
  | 둘 | 그리드 → 그리드 | `VSearchGridGridForm` |
  | 둘 | 그리드 → 차트 | `VSearchGridChartForm` |
  | 둘 | 차트 → 그리드 | `VSearchChartGridForm` |
  | 둘 | 차트 → 차트 | `VSearchChartChartForm` |
  | 둘 | 그리드 → 프레임 | `VSearchGridFrameForm` |
  | 둘 | 차트 → 프레임 | `VSearchChartFrameForm` |
  | 트리 + 상세 | 트리 → 상세 | `VTreeMasterForm` |

### 섹션이 이어지는 상세 화면

회원 상세처럼 "제목 + 본문(표, 그리드, 차트)"을 아래로 계속 이어 붙이는 화면은 `VSectionForm`입니다. `getSections()`가 섹션 목록을 돌려줍니다.

```js
class MemberDetail extends vf.VSectionForm {
  getSections() {
    return [
      { id: 'basic', title: '기본 정보', body: new vf.VDescriptions({ columns: 2 }),
        load: () => api.member(this.state.memberId),
        show: (view, member) => view.setProps({ items: toItems(member) }) },
      { id: 'career', title: '경력', buttons: new vf.VButton({ label: '추가' }),
        body: new vf.VGrid({ columns: CAREER, height: 240 }),      // vfunc-class-data.js
        load: () => api.careers(this.state.memberId),
        show: (grid, rows) => grid.setData(rows) },
      { id: 'memo', title: '메모', body: new vf.VTextarea({ label: '메모' }) }
    ];
  }
}
const detail = new MemberDetail({ title: '회원 상세', memberId: 7 });
detail.mount('#app');
// 다른 회원을 고르면: detail.setState({ memberId: 8 }); detail.reload();
```

- 섹션은 `{ id, title, body, buttons, load, show, visible }`입니다. `id`와 `body` 말고는 필요할 때만 씁니다. `id`는 영문자로 시작하고 영문자·숫자·`_`·`-`를 씁니다.
- 섹션마다 따로 불러옵니다. 불러오는 동안 표시가 뜨고, 실패하면 그 섹션에만 안내와 다시 시도 버튼이 나옵니다. `ready`는 불러오기를 기다리지 않아 화면은 바로 나옵니다.
- `show(body, data)`는 그 섹션의 **가장 최근** 불러오기 결과만 받습니다. 대상을 빨리 바꿔도 늦게 온 이전 응답이 덮어쓰지 않습니다. `load` 안에서 직접 본문을 바꾸면 이 보호가 없습니다.
- 메서드: `reload(id?)`, `section(id)`(본문), `addSection(spec)`, `removeSection(id)`, `showSection(id, 보임)`, `scrollToSection(id)`. 실패는 `onSectionError(id, err)`로도 옵니다.
- 페이지와 함께 스크롤합니다. 높이가 정해진 칸(예: `VMultiBodyForm`의 두 번째 본문)에 넣으면 그 안에서 스크롤합니다.
- `refreshControls()`를 덮으면 `reload()`를 직접 부르세요.

### 등록·수정 폼, 툴바, 오류 화면, 로그인

**`VRecordForm`** — 필드 목록으로 만드는 등록·수정 폼입니다.

```js
class MemberEdit extends vf.VRecordForm {
  getFields() {
    return [
      { key: 'name', label: '이름', required: true },
      { key: 'age', label: '나이', type: 'number' },
      { key: 'role', label: '역할', type: 'select', options: ROLES }
    ];
  }
  save(values) { return api.saveMember(values); }
}
const result = await vf.VModal.open(MemberEdit, { values: member }, { title: '회원 수정' });
```

- 타입: `text`, `email`, `number`, `tel`, `url`, `date`, `password`, `textarea`, `select`, `radio`, `checkbox`, `switch`. 그 밖(에디터, 트리, 전송 목록)은 `control`에 `getValue`/`setValue`가 있는 인스턴스를 줍니다. `validate(value, values)`는 문제가 있으면 문장을 돌려줍니다.
- `save`가 실패하면 폼에 남습니다. 오류의 `fields`({ 키: 문장 })는 각 칸에, `userMessage`는 위에 보입니다. 서버가 보낸 다른 글은 보이지 않습니다. 화면의 확인은 편의일 뿐이니 서버에서 다시 검사하세요.
- 메서드: `submit()`, `getValues()`, `setValues()`, `field(key)`, `showErrors()`. 두 열은 `columns: 2`와 필드의 `span: 2`입니다.

**`VToolbar`** — 시작·가운데·끝 자리가 있는 버튼 줄입니다. 어디에나 놓으며 그리드와 연결되지 않습니다.

```js
this.bar = new vf.VToolbar({ items: [
  { key: 'add', preset: 'add', onClick: () => this.addRow() },
  { key: 'del', preset: 'remove', confirm: true, disabled: true, onClick: () => this.removeRows() },
  { key: 'down', preset: 'excelDownload', align: 'end', onClick: () => this.download() },
  { key: 'up', preset: 'excelUpload', align: 'end', onClick: (file) => this.upload(file) }
] });
this.bar.setDisabled('del', chosen.length === 0);
```

- 미리 정의(`add`, `remove`, `save`, `refresh`, `excelDownload`, `excelUpload`)는 이름표와 모양만 줍니다. 올리기 버튼은 파일 창을 열고 파일을 `onClick`에 넘길 뿐이라, 읽기는 앱이 합니다.
- `onClick`이 Promise를 돌려주면 끝날 때까지 버튼이 잠깁니다. 대화상자를 여는 버튼처럼 처리 중 표시가 필요 없으면 항목에 `busy: false`를 둡니다(두 번 실행되지 않는 것은 같습니다). `confirm`(true 또는 문장)이면 먼저 묻습니다.

**`VErrorForm`** — 화면 자체를 보여 줄 수 없을 때(권한 없음, 없는 화면, 서버·네트워크 실패) 씁니다.

- `VApplication`은 폼을 불러오지 못하면 `static ErrorForm`(기본 `VErrorForm`)을 보여 줍니다. 서브클래스에 `static ErrorForm`을 두면 앱 전체가 바뀝니다. 직접 부를 때는 `app.showError(err, { retry })`이며 주소는 바뀌지 않습니다.
- 401은 `onUnauthorized(ctx, err)`에서 로그인으로 보내고 `true`를 돌려주세요.
- 저장 실패나 화면 한 부분의 실패에는 쓰지 않습니다. 입력한 내용이 사라집니다.

**`VLoginForm`** (`vfunc-class-auth.js`, ES 모듈 `vfunc-class/auth`) — 로그인 화면입니다. 서버 통신은 앱이 줍니다.

```js
new vf.VLoginForm({
  auth: {
    login: ({ userId, password }) => api.login(userId, password),   // 사용자, 또는 { next: 'code' }
    verifyCode: ({ userId, code }) => api.verify(userId, code),
    forgotPassword: () => showForgot()
  },
  onSignedIn: (user) => start(user)
}).mount('#app');
```

- 선택: `register`, `sendCode`, `providers`와 `providerLogin`, 자리 `extra`(약관 링크 등).
- 비밀번호를 저장하지 않고 실패하면 지웁니다. 기본 실패 문구는 아이디가 있는지 알려 주지 않습니다. 세션은 HttpOnly 쿠키에, 잠금과 시도 제한은 서버에 두세요.
- 가입·비밀번호 재설정 화면은 `VRecordForm`으로 만듭니다.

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
- `canEnter(ctx)`는 폼을 불러오기 전에 묻습니다(`true`, `false`, 이동할 경로, 또는 그것의 Promise). **클라이언트 검사는 접근 통제가 아닙니다.** 권한은 서버에서 확인하고, 로그인은 HttpOnly 쿠키에 둡니다. 쉘은 로그인을 저장하지 않습니다.
- `VNavTree`는 네이티브 목록·링크·버튼입니다. 탭 정지는 한 곳이고 방향키로 항목 사이를 움직입니다.

## 편집기를 위한 메타데이터

모든 클래스는 이름, props(타입·에디터·기본값), 메서드, 이벤트, 훅, 자리를 `static meta`로 가집니다. 폼 편집기가 컴포넌트를 목록에 띄우고 속성 패널을 그릴 수 있도록 한 모양입니다.

```js
vf.VClass.list({ category: 'input' });           // 메타데이터 목록
const input = vf.VClass.create('VInput', { label: 'Name' });
input.toJSON();                                    // { name: 'VInput', props: { label: 'Name' }, regions: {} }
```

- 등록부는 `register(Class)`(이름은 덮어쓰지 않음), `get`, `list`, `create`입니다. 내 클래스는 `static meta`를 가져야 등록됩니다(이름은 `ext.`로 시작하길 권합니다).
- `dist/vfunc-class.meta.json`에 모든 클래스와 한국어·영어 설명이 있습니다. `examples/gallery`는 이 데이터만으로 속성 패널과 로그를 그립니다.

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
