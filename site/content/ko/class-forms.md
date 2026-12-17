# 폼 템플릿

layer3(`vfunc-class`)의 레이아웃 템플릿, 곧 검색줄과 그리드 같은 화면 틀과 등록 폼, 툴바, 오류 화면, 로그인을 설명합니다. 컨트롤은 [V* 컨트롤과 컨테이너](class-controls.md)에 있습니다.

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
    return fetch('/api/customers?q=' + encodeURIComponent(this.name.getValue() || ''))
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

마스터에서 고른 것을 디테일에 보여 주는 일은 **자동이 아닙니다**. 클릭 훅은 비어 있으니 아래처럼 잇습니다.

```js
class Orders extends vf.VSearchGridGridForm {
  getSearchFields() {                                  // 하나만 돌려줌: 여럿은 VHBox로 묶음
    this.name = new vf.VInput({ label: 'Name' });
    this.status = new vf.VSelect({ label: 'State', value: '', options: STATES });
    const box = new vf.VHBox({ gap: 'sm' });
    box.add(this.name);
    box.add(this.status);
    return box;
  }
  getMasterGridColumns() { return ORDER_COLUMNS; }
  getMasterGridData() { return api.orders(this.name.getValue(), this.status.getValue()); }
  getDetailGridColumns() { return LINE_COLUMNS; }
  getDetailGridData() { return this.master ? api.lines(this.master.id) : []; }
  onMasterRowClick(row) { this.masterSelected(row); }   // this.master에 남음
  onMasterSelect() { return this.refreshDetailGrid(); }
  onReset() {                                          // 기본은 빈 함수: 초기화 버튼이 할 일
    this.name.setValue('');
    this.status.setValue('');
    return this.search();
  }
}
```

- 자리 훅(`getSearchFields()`, `getBodyLayout()` …)은 자식을 **하나**만 돌려줍니다. 배열을 돌려주면 `TypeError`가 납니다.
- 훅은 `on()`의 이벤트와 다릅니다. `{ sender, event, data }`가 아니라 값을 차례로 받습니다: `onMasterRowClick(row, index, event)`, `onMasterSelect(item)`, `onTabSelect(id, index)`. 시그니처는 `ai/ko/classes.md`에 있습니다.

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
