# vfunc-class 클래스 — LLM용 레퍼런스

> build/classes.mjs가 layer3/catalog.json과 layer2/catalog.json에서 생성합니다. 직접 고치지 마세요.

vfunc.js의 3단계: 엔진과 layer2 위의 PascalCase 클래스입니다. `VClass`는 `vf.vfunc` 위의 얇은 클래스이고, `V*` 컨트롤은 layer2 컴포넌트마다 하나씩 같은 모양으로 감쌉니다. 컨테이너, 탭, 레이아웃 템플릿, 앱 쉘이 이를 모아 화면을 만듭니다.

- **불러오기:** `vfunc.js` → `vfunc-ui.js`(그리드·차트는 `vfunc-ui-data.js`) → `vfunc-class.js`(→ 로그인 화면 `VLoginForm`은 `vfunc-class-auth.js`)(`VGrid`·`VChart`·`VTree`·`VTransfer`와 그리드·차트·트리 폼은 `vfunc-class-data.js`) (→ 벤더 라이브러리, 그 layer2 어댑터 파일, `VGridAg`·`VChartEcharts`·`VEditorSun`·`VExcelSheetjs` 등은 `vfunc-class-thirdparty.js`) (→ `vfunc-class.locale.ko.js`), CSS는 `vfunc.tokens.css` + `vfunc-ui.css` + `vfunc-class.css`. 세 레이어를 한 파일로: `vfunc-full.js`. ES 모듈: `import 'vfunc-class'`(버전이 따로인 npm 패키지).
- **상속:** `class Orders extends vf.VSearchBodyForm { … }`, class 키워드 없이는 `vf.VSearchBodyForm.extend({ … }, { meta })`. 훅 순서: `onInit` → 첫 그리기(`template`) → `makeControls` → `makeLayout` → `refreshControls` → `ready`. 훅은 Promise를 돌려줄 수 있습니다(템플릿의 자리 훅은 제외).
- **자식:** `this.add(child, 자리)`는 소유(부모와 함께 destroy), `this.add(child, 자리, { keep: true })`는 빌림(화면에서만 뺌). `template()` 안의 `this.slot('이름')`이 자리를 만듭니다.
- **이벤트와 props:** 컨트롤에는 `on(event, fn)`(핸들러는 `{ sender, event, data }`를 받음), `setProps`, `getProp`, `getValue` / `setValue`(`setValue`는 이벤트를 내지 않음)가 있습니다. 위임: `delegates() { return { 'click save': 'onSave' }; }`는 `[data-action="save"]`에 걸립니다.
- **훅**(클래스마다 적혀 있음)은 덮어쓰는 메서드입니다. `(event)` 표시는 `on()`의 이벤트 이름이 아니며 시그니처대로 값을 차례로 받습니다. 자리 훅 `(render)`는 자식 하나를 돌려줍니다. 정적 함수: `VModal.open(클래스, props, { title })`, `VToast.notify(글, variant)`.
- **등록부:** `vf.VClass.register(Class)`(이름은 덮어쓰지 않음), `get(name)`, `list({ category })`, `create(name, props)`; `instance.toJSON()`은 `{ name, props, regions }`. `layer3/dist/vfunc-class.meta.json`에 이 페이지 전체가 JSON으로 있습니다.
- **규칙:** 마크업은 `vf.html`로, 훅은 `data-action` / `data-ref` / `id`에, CSS는 `--vf-*` 토큰으로. 쉘은 로그인을 저장하지 않습니다(`canEnter`는 화면 편의일 뿐, 권한은 서버에서).

## 기반 클래스

### `VClass`

layer3의 바탕: vf.vfunc 위의 얇은 클래스. 생명주기 훅, `ready`, 소유·빌린 자식, 클래스 등록부를 가집니다.

- 상속: 없음
- 메서드: `add(child, ref?, options?: { keep?: boolean }): child`, `remove(child): boolean`, `children(): child[]`, `setState(patch): void`, `refresh(): void`, `listen(target, type, fn, options?): () => void`, `mount(parent): Promise<this>`, `destroy(): void`, `toJSON(): { name, props, regions }`
- 훅: `onInit(props: Record<string, any>): void | Partial<S> | Promise<Partial<S>>` (lifecycle), `template` (render), `delegates(): { [key: string]: string | ((e: VDelegateEvent<this>) => void) }` (data), `rootTag` (render), `rootAttrs` (render), `place` (render), `makeControls(): void | Promise<void>` (lifecycle), `makeLayout(): void | Promise<void>` (lifecycle), `refreshControls(): void | Promise<void>` (data), `onMount(): void` (lifecycle), `onUpdate(): void` (lifecycle), `onDestroy(): void` (lifecycle), `onError(err: unknown): void` (lifecycle)

### `VControl`

읽고 바꿀 수 있는 props, 이벤트(on/off), disabled·readonly 상태를 가진 VClass. 모든 V* 컨트롤의 바탕입니다.

- 상속: `VClass`
- Props: `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 메서드: `getProp(name): any`, `setProp(name, value): void`, `setProps(patch): void`, `on(event, fn): this`, `off(event, fn?): this`, `isDisabled(): boolean`, `setDisabled(disabled): void`, `isReadonly(): boolean`, `setReadonly(readonly): void`
- 훅: `applyProps(patch: Partial<S>): void` (lifecycle)

### `VExcelSheetjs`

SheetJS(번들하지 않음)로 행을 .xlsx 파일로 내보내고 읽어 옵니다. 화면에는 그리지 않습니다.

- 상속: 없음 · 파일: `vfunc-class-thirdparty.js`
- 메서드: `exportRows(options: { rows: object[]; columns?: { key: string; label?: string }[]; fileName?: string; sheetName?: string; safe?: boolean; lib?: unknown }): Promise<void>`, `importRows(file: Blob, options?: { headerMap?: Record<string, string>; sheet?: number | string; lib?: unknown }): Promise<object[]>`

## 컨테이너

### `VBox`

박스의 바탕: 간격, 정렬, 줄바꿈, 채움. VVBox나 VHBox를 씁니다.

- 상속: `VClass`
- Props: `gap` ('none' | 'sm' | 'md' | 'lg', 기본값 `"md"`), `align` ('stretch' | 'start' | 'center' | 'end', 기본값 `"stretch"`), `justify` ('start' | 'center' | 'end' | 'between', 기본값 `"start"`), `wrap` (boolean, 기본값 `false`), `fill` (boolean, 기본값 `false`)
- 자리: `items`

### `VVBox`

자식을 세로로 놓습니다.

- 상속: `VBox`
- Props: `gap` ('none' | 'sm' | 'md' | 'lg', 기본값 `"md"`), `align` ('stretch' | 'start' | 'center' | 'end', 기본값 `"stretch"`), `justify` ('start' | 'center' | 'end' | 'between', 기본값 `"start"`), `wrap` (boolean, 기본값 `false`), `fill` (boolean, 기본값 `false`)
- 자리: `items`

### `VHBox`

자식을 가로로 놓습니다.

- 상속: `VBox`
- Props: `gap` ('none' | 'sm' | 'md' | 'lg', 기본값 `"md"`), `align` ('stretch' | 'start' | 'center' | 'end', 기본값 `"stretch"`), `justify` ('start' | 'center' | 'end' | 'between', 기본값 `"start"`), `wrap` (boolean, 기본값 `false`), `fill` (boolean, 기본값 `false`)
- 자리: `items`

### `VFrame`

제목(선택)과 따로 스크롤되는 본문을 가진 한 영역.

- 상속: `VClass`
- Props: `title` (string, 기본값 `""`), `scroll` (boolean, 기본값 `true`)
- 자리: `body`

### `VSplitter`

끌거나 방향키로 움직이는 막대로 나뉜 두 영역.

- 상속: `VClass`
- Props: `orientation` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `ratio` (number, 기본값 `0.5`), `min` (number, 기본값 `0.1`), `label` (string, 기본값 `""`)
- 메서드: `setRatio(ratio: number): void`
- 자리: `first`, `second`

### `VContainer`

폼을 바꿔 끼우는 영역: load(Form)이 앞 폼을 없애고 새 폼을 넣습니다.

- 상속: `VClass`
- 메서드: `load(FormClass | name, props?): Promise<instance>`, `current(): instance | null`, `clear(): void`
- 자리: `main`

### `VToolbar`

시작·가운데·끝 자리가 있는 버튼 줄. 툴바나 화면 한 부분의 하위 버튼 영역.

- 상속: `VClass`
- Props: `label` (string), `items` (array)
- 메서드: `button(key: string): VButton | null`, `setDisabled(key: string, disabled?: boolean): void`, `setHidden(key: string, hidden?: boolean): void`
- 훅: `onAction(key: string, file?: File): unknown` (event)
- 자리: `start`, `center`, `end`

## 탭

### `VTabBar`

패널 없는 탭 줄(가로), vfTabs를 감쌉니다. 가로·세로 탭 줄의 바탕.

- 상속: `VControl` · 감싸는 함수: `vfTabs`
- Props: `id` (string), `tabs` (array), `active` (string), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `select(id: string): void`
- 이벤트: `change` → `{ id: string; index: number }`

### `VHTabBar`

가로 탭 줄; ←/→ 키.

- 상속: `VTabBar` · 감싸는 함수: `vfTabs`
- Props: `id` (string), `tabs` (array), `active` (string), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `select(id: string): void`
- 이벤트: `change` → `{ id: string; index: number }`

### `VVTabBar`

세로 탭 줄; ↑/↓ 키.

- 상속: `VTabBar` · 감싸는 함수: `vfTabs`
- Props: `id` (string), `tabs` (array), `active` (string), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `select(id: string): void`
- 이벤트: `change` → `{ id: string; index: number }`

### `VTab`

탭 줄 아래에 탭마다 패널 하나. 자리는 탭 id이고, 숨은 패널의 자식도 살아 있습니다.

- 상속: `VVBox`
- Props: `tabs` (array), `active` (string), `label` (string), `gap` ('none' | 'sm' | 'md' | 'lg', 기본값 `"md"`), `align` ('stretch' | 'start' | 'center' | 'end', 기본값 `"stretch"`), `justify` ('start' | 'center' | 'end' | 'between', 기본값 `"start"`), `wrap` (boolean, 기본값 `false`), `fill` (boolean, 기본값 `false`)
- 메서드: `select(id: string): void`, `getValue(): string | null`
- 훅: `onSelect(id: string, index: number): void` (event), `place` (render)
- 자리: 그리고 `tabs`의 항목마다 하나(그 `id`)

### `VSideTab`

탭 줄이 옆에 있는 VTab.

- 상속: `VTab`
- Props: `tabs` (array), `active` (string), `label` (string), `gap` ('none' | 'sm' | 'md' | 'lg', 기본값 `"md"`), `align` ('stretch' | 'start' | 'center' | 'end', 기본값 `"stretch"`), `justify` ('start' | 'center' | 'end' | 'between', 기본값 `"start"`), `wrap` (boolean, 기본값 `false`), `fill` (boolean, 기본값 `false`)
- 메서드: `select(id: string): void`, `getValue(): string | null`
- 훅: `onSelect(id: string, index: number): void` (event), `place` (render)
- 자리: 그리고 `tabs`의 항목마다 하나(그 `id`)

## 레이아웃 템플릿

### `VLayoutForm`

자리(제목, 검색, 본문, 두 번째 본문, 버튼, 푸터)로 이루어진 화면. 자리 훅이 채우고, 배치는 봉인되어 있습니다.

- 상속: `VClass`
- Props: `title` (string)
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSingleBodyForm`

제목, 본문 하나(정보 줄·버튼 포함), 전체 버튼, 푸터를 가진 폼.

- 상속: `VLayoutForm`
- Props: `title` (string)
- 훅: `getTitleLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render)
- 자리: `title`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `globalButtons`, `footer`

### `VSearchBodyForm`

검색줄(내 필드, 검색, 초기화)이 있는 폼; 검색이나 Enter가 onSearch를 부르고 기본은 데이터를 다시 읽습니다.

- 상속: `VSingleBodyForm`
- Props: `title` (string)
- 메서드: `search(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `globalButtons`, `footer`

### `VMultiBodyForm`

마스터-디테일 화면: 본문에 마스터, 두 번째 본문에 디테일; 항목을 고르면 masterSelected(item)을 부르고 onMasterSelect(item)에서 디테일을 읽습니다.

- 상속: `VSearchBodyForm`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VDashboardForm`

제목과 카드 격자(1~4열).

- 상속: `VLayoutForm`
- Props: `title` (string), `columns` (1 | 2 | 3 | 4, 기본값 `3`)
- 메서드: `refreshDashboard(): Promise<void>`
- 훅: `getTitleLayout` (render), `getKpiCards(): object[] | Promise<object[]>` (data), `getWidgets(): VWidget[] | Promise<VWidget[]>` (data), `getCardsLayout` (render), `getFooterLayout` (render)
- 자리: `title`, `kpi`, `cards`, `footer`

### `VTabFrameForm`

제목과 탭, 탭마다 패널; 자리는 탭 id입니다.

- 상속: `VLayoutForm`
- Props: `title` (string), `tabs` (array), `active` (string), `label` (string)
- 메서드: `select(id: string): void`, `refreshTab(id?: string): void`
- 훅: `getTitleLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getTabPanels(): VTabItem[]` (data), `getTabContent` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `onTabSelect(id: string, index: number): void` (event)
- 자리: `title`, `bodyInfo`, `bodyInfoButtons`, `tabs`, `globalButtons`, `footer`, 그리고 `tabs`의 항목마다 하나(그 `id`)

### `VSectionForm`

제목 아래로 섹션(제목, 버튼, 본문)을 원하는 만큼 나열하고 섹션마다 따로 불러오는 상세 화면.

- 상속: `VLayoutForm`
- Props: `title` (string)
- 메서드: `reload(id?: string): Promise<void>`, `section(id: string): any`, `addSection(spec: VSectionSpec): void`, `removeSection(id: string): boolean`, `showSection(id: string, visible?: boolean): void`, `scrollToSection(id: string): void`
- 훅: `getTitleLayout` (render), `getSections(): VSectionSpec[]` (data), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `onSectionError(id: string, err: unknown): void` (event)
- 자리: `title`, `sections`, `globalButtons`, `footer`

### `VRecordForm`

필드 목록으로 만드는 레코드 등록·수정 폼. 확인, 저장, 실패 표시.

- 상속: `VClass`
- Props: `fields` (array), `values` (object), `columns` (1 | 2, 기본값 `1`), `saveLabel` (string), `cancelLabel` (string), `cancelable` (boolean, 기본값 `true`)
- 메서드: `submit(): Promise<boolean>`, `getValues(): Record<string, unknown>`, `setValues(values: Record<string, unknown>): void`, `field(key: string): any`, `showErrors(fields?: Record<string, string>, message?: string): void`
- 훅: `getFields(): VRecordField[]` (data), `save(values: Record<string, any>): unknown` (data), `onSaved(result: unknown, values: Record<string, any>): void` (event), `onSaveError(err: unknown): void` (event), `errorMessage(err: unknown): string` (data), `onCancel(): void` (event)
- 자리: `fields`, `actions`

### `VErrorForm`

화면을 보여 줄 수 없을 때의 오류 화면: 권한 없음, 없는 화면, 서버·네트워크 실패.

- 상속: `VClass`
- Props: `status` (number), `title` (string), `message` (string), `reference` (string), `className` (string), `retry` (function), `home` (function), `back` (function), `signIn` (function)
- 훅: `textFor(status?: number): [string, string]` (data)

### `VLoginForm`

로그인 화면: 아이디·비밀번호, 선택적인 인증번호 단계, 외부 로그인. 서버 통신 함수는 앱이 줍니다.

- 상속: `VClass` · 파일: `vfunc-class-auth.js`
- Props: `title` (string), `lead` (string), `userIdLabel` (string), `auth` (object), `onSignedIn` (function)
- 메서드: `submit(): Promise<boolean>`, `reset(): void`
- 훅: `getAuth(): VAuth` (data), `onSignedIn(user: unknown): void` (event), `onFailed(err: unknown): void` (event)
- 자리: `extra`

### `VSearchGridForm`

본문이 데이터 그리드인 검색 폼: getGridColumns()와 getGridData()가 채우고, 검색하면 데이터를 다시 읽습니다.

- 상속: `VSearchBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `pageSize` (number, 기본값 `10`), `selectable` ('none' | 'single' | 'multiple'), `bodyTitle` (string)
- 메서드: `search(): Promise<void>`, `refreshGrid(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `getGridColumns(): unknown[]` (data), `getGridData(): unknown[] | Promise<unknown[]>` (data), `onGridRowClick(row: unknown, index: number, event: Event | null): void` (event), `onGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `globalButtons`, `footer`

### `VSearchChartForm`

본문이 차트인 검색 폼: getChartData()가 채웁니다.

- 상속: `VSearchBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `chartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `bodyTitle` (string)
- 메서드: `search(): Promise<void>`, `refreshChart(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `getChartData(): VChartRows | Promise<VChartRows>` (data), `onChartClick(point: VChartPoint, event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `globalButtons`, `footer`

### `VSearchFrameForm`

본문이 무엇이든 담는 프레임인 검색 폼: getFrameLayout()이 담을 것을 돌려줍니다.

- 상속: `VSearchBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `frameTitle` (string), `bodyTitle` (string)
- 메서드: `search(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `getFrameLayout` (render)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `globalButtons`, `footer`

### `VSearchGridGridForm`

검색줄 아래 마스터 그리드와 디테일 그리드; 디테일은 onMasterRowClick(row)에서 refreshDetailGrid()로 읽습니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `pageSize` (number, 기본값 `10`), `selectable` ('none' | 'single' | 'multiple'), `detailSelectable` ('none' | 'single' | 'multiple'), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterGrid(): Promise<void>`, `refreshDetailGrid(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterGridColumns(): unknown[]` (data), `getMasterGridData(): unknown[] | Promise<unknown[]>` (data), `getDetailGridColumns(): unknown[]` (data), `getDetailGridData(): unknown[] | Promise<unknown[]>` (data), `onMasterRowClick(row: unknown, index: number, event: Event | null): void` (event), `onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event), `onDetailRowClick(row: unknown, index: number, event: Event | null): void` (event), `onDetailGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSearchGridChartForm`

검색줄 아래 마스터 그리드와 디테일 차트; 디테일은 onMasterRowClick(row)에서 refreshDetailChart()로 읽습니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `pageSize` (number, 기본값 `10`), `chartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `selectable` ('none' | 'single' | 'multiple'), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterGrid(): Promise<void>`, `refreshDetailChart(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterGridColumns(): unknown[]` (data), `getMasterGridData(): unknown[] | Promise<unknown[]>` (data), `getDetailChartData(): VChartRows | Promise<VChartRows>` (data), `onMasterRowClick(row: unknown, index: number, event: Event | null): void` (event), `onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event), `onDetailChartClick(point: VChartPoint, event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSearchChartGridForm`

검색줄 아래 마스터 차트와 디테일 그리드; 디테일은 onMasterChartClick(point)에서 refreshDetailGrid()로 읽습니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `pageSize` (number, 기본값 `10`), `chartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `detailSelectable` ('none' | 'single' | 'multiple'), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterChart(): Promise<void>`, `refreshDetailGrid(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterChartData(): VChartRows | Promise<VChartRows>` (data), `getDetailGridColumns(): unknown[]` (data), `getDetailGridData(): unknown[] | Promise<unknown[]>` (data), `onMasterChartClick(point: VChartPoint, event: Event | null): void` (event), `onDetailRowClick(row: unknown, index: number, event: Event | null): void` (event), `onDetailGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSearchChartChartForm`

검색줄 아래 마스터 차트와 디테일 차트; 디테일은 onMasterChartClick(point)에서 refreshDetailChart()로 읽습니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `chartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `detailChartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterChart(): Promise<void>`, `refreshDetailChart(): Promise<void>`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterChartData(): VChartRows | Promise<VChartRows>` (data), `getDetailChartData(): VChartRows | Promise<VChartRows>` (data), `onMasterChartClick(point: VChartPoint, event: Event | null): void` (event), `onDetailChartClick(point: VChartPoint, event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSearchGridFrameForm`

검색줄 아래 마스터 그리드와 디테일 프레임; getDetailFrameLayout()이 프레임에 보일 것을 돌려줍니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `pageSize` (number, 기본값 `10`), `detailTitle` (string), `selectable` ('none' | 'single' | 'multiple'), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterGrid(): Promise<void>`, `refreshDetailFrame(): void`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterGridColumns(): unknown[]` (data), `getMasterGridData(): unknown[] | Promise<unknown[]>` (data), `getDetailFrameLayout` (render), `onMasterRowClick(row: unknown, index: number, event: Event | null): void` (event), `onMasterGridSelect(rows: unknown[], keys: string[], event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VSearchChartFrameForm`

검색줄 아래 마스터 차트와 디테일 프레임; getDetailFrameLayout()이 프레임에 보일 것을 돌려줍니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `chartType` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `detailTitle` (string), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshMasterChart(): Promise<void>`, `refreshDetailFrame(): void`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getMasterChartData(): VChartRows | Promise<VChartRows>` (data), `getDetailFrameLayout` (render), `onMasterChartClick(point: VChartPoint, event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

### `VTreeMasterForm`

한쪽에 트리, 다른 쪽에 그 상세: getTreeData()가 트리를, getDetailLayout()이 상세를 채웁니다.

- 상속: `VMultiBodyForm` · 파일: `vfunc-class-data.js`
- Props: `title` (string), `split` ('horizontal' | 'vertical', 기본값 `"horizontal"`), `expanded` (array), `bodyTitle` (string), `body2Title` (string)
- 메서드: `search(): Promise<void>`, `masterSelected(item: unknown): unknown`, `refreshTree(): Promise<void>`, `refreshDetail(): void`
- 훅: `getTitleLayout` (render), `getSearchLayout` (render), `getBodyInfoLayout` (render), `getBodyInfoButtonsLayout` (render), `getBodyLayout` (render), `getBodyButtonsLayout` (render), `getBody2InfoLayout` (render), `getBody2InfoButtonsLayout` (render), `getBody2Layout` (render), `getBody2ButtonsLayout` (render), `getGlobalButtonsLayout` (render), `getFooterLayout` (render), `getSearchFields` (render), `onSearch(): void | Promise<unknown>` (event), `onReset(): void` (event), `onMasterSelect(item: unknown): void | Promise<unknown>` (event), `getTreeData(): unknown[] | Promise<unknown[]>` (data), `getDetailLayout` (render), `onTreeNodeClick(node: unknown, event: Event | null): void` (event)
- 자리: `title`, `search`, `bodyInfo`, `bodyInfoButtons`, `body`, `bodyButtons`, `body2Info`, `body2InfoButtons`, `body2`, `body2Buttons`, `globalButtons`, `footer`

## 쉘

### `VNavTree`

메뉴를 링크 트리로: 네이티브 목록·링크·버튼, aria-expanded·aria-current, 탭 정지 한 곳과 방향키.

- 상속: `VControl`
- Props: `items` (array), `current` (string), `expanded` (array), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `expand(id: string): void`, `collapse(id: string): void`, `toggle(id: string, open?: boolean): void`
- 이벤트: `select` → `{ id: string; href: string | null }`

### `VApplication`

앱의 쉘: 헤더, 메뉴, 라우터가 있는 본문, 푸터. 폼을 불러오기 전에 canEnter(ctx)를 묻고, 로그인은 저장하지 않습니다.

- 상속: `VClass`
- Props: `title` (string), `menu` (array), `routes` (object), `notFound` (string), `mode` ('hash' | 'history', 기본값 `"hash"`), `base` (string), `deniedRoute` (string), `collapsed` (boolean, 기본값 `false`), `mark` (boolean, 기본값 `false`)
- 메서드: `go(path: string): void`, `toggleMenu(collapsed?: boolean): void`, `current(): object`, `showError(err?: unknown, options?: VErrorFormProps): VErrorForm`
- 훅: `canEnter(ctx: RouteContext): boolean | string | void | Promise<boolean | string | void>` (data), `onDenied(ctx: RouteContext): void` (event), `onLoadError(err: unknown, ctx: RouteContext, target: unknown): void | Promise<unknown>` (event), `onRoute(ctx: RouteContext, form: VClass): void | Promise<unknown>` (event), `onUnauthorized(ctx: RouteContext, err: unknown): boolean` (event)
- 자리: `header`, `sidebar`, `main`, `footer`

## 컨트롤: 입력

### `VField`

직접 만든 컨트롤을 라벨·힌트·오류로 감싸고 id와 aria-describedby를 넘겨 줍니다.

- 상속: `VControl` · 감싸는 함수: `vsField`
- Props: `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `control` (function)

### `VInput`

텍스트형 <input>. label·hint·error를 주면 연결된 필드가 됩니다.

- 상속: `VControl` · 감싸는 함수: `vsInput`
- Props: `type` ('text' | 'email' | 'tel' | 'url' | 'number' | 'search' | 'password' | 'date' | 'time' | 'datetime-local' | 'month' | 'week', 기본값 `"text"`), `value` (string), `placeholder` (string), `autocomplete` (string), `inputmode` (string), `pattern` (string), `min` (string), `max` (string), `step` (string), `minlength` (number), `maxlength` (number), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `input` → `{ value: string }`, `change` → `{ value: string }`

### `VTextarea`

vsInput과 같은 필드 props를 받는 <textarea>.

- 상속: `VControl` · 감싸는 함수: `vsTextarea`
- Props: `value` (string), `rows` (number, 기본값 `3`), `placeholder` (string), `minlength` (number), `maxlength` (number), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `input` → `{ value: string }`, `change` → `{ value: string }`

### `VSelect`

옵션 목록으로 만드는 네이티브 <select>. 그룹, placeholder, multiple 지원.

- 상속: `VControl` · 감싸는 함수: `vsSelect`
- Props: `options` (array), `value` (string), `placeholder` (string), `multiple` (boolean, 기본값 `false`), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: string | string[] }`

### `VCheckbox`

라벨이 붙은 네이티브 체크박스.

- 상속: `VControl` · 감싸는 함수: `vsCheckbox`
- Props: `checked` (boolean, 기본값 `false`), `value` (string), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ checked: boolean; value: string }`

### `VRadioGroup`

fieldset과 legend로 묶은 라디오 버튼.

- 상속: `VControl` · 감싸는 함수: `vsRadioGroup`
- Props: `options` (array), `value` (string), `direction` ('vertical' | 'horizontal', 기본값 `"vertical"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: string }`

### `VSwitch`

켜기/끄기 스위치. role="switch"인 네이티브 체크박스.

- 상속: `VControl` · 감싸는 함수: `vsSwitch`
- Props: `checked` (boolean, 기본값 `false`), `value` (string), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ checked: boolean; value: string }`

### `VSlider`

네이티브 범위 슬라이더.

- 상속: `VControl` · 감싸는 함수: `vsSlider`
- Props: `value` (number), `min` (number, 기본값 `0`), `max` (number, 기본값 `100`), `step` (number, 기본값 `1`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `input` → `{ value: number }`, `change` → `{ value: number }`

### `VProgress`

네이티브 진행 막대. value가 없으면 진행 중 표시.

- 상속: `VControl` · 감싸는 함수: `vsProgress`
- Props: `value` (number), `max` (number, 기본값 `100`), `label` (string), `hint` (string), `showValue` (boolean, 기본값 `false`)

### `VNumberInput`

감소/증가 버튼이 있는 숫자 입력. vf*는 증감, min/max 보정, step 자릿수 반올림.

- 상속: `VControl` · 감싸는 함수: `vfNumberInput`
- Props: `value` (number), `min` (number), `max` (number), `step` (number), `placeholder` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `decrementLabel` (string), `incrementLabel` (string), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: number | null }`

### `VSearchInput`

지우기 버튼이 있는 검색 상자. vf*는 onSearch 디바운스(IME 조합 중 제외), Enter로 즉시 검색.

- 상속: `VControl` · 감싸는 함수: `vfSearchInput`
- Props: `value` (string), `placeholder` (string), `ariaLabel` (string), `clearLabel` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `debounce` (number), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `clear(): void`, `focus(): void`
- 이벤트: `search` → `{ value: string }`, `clear` → `{}`

### `VPasswordInput`

보기/숨기기 버튼(aria-pressed)이 있는 비밀번호 입력.

- 상속: `VControl` · 감싸는 함수: `vfPasswordInput`
- Props: `value` (string), `visible` (boolean, 기본값 `false`), `autocomplete` (string), `placeholder` (string), `minlength` (number), `maxlength` (number), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `showLabel` (string), `hideLabel` (string), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `toggle(visible?: boolean): void`
- 이벤트: `input` → `{ value: string }`, `change` → `{ value: string }`, `toggle` → `{ visible: boolean }`

### `VChipsInput`

칩(vsTag)과 텍스트 입력. Enter·쉼표로 추가, Backspace로 삭제, 폼 전송용 hidden input.

- 상속: `VControl` · 감싸는 함수: `vfChipsInput`
- Props: `value` (array), `placeholder` (string), `max` (number), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `addChip(text: string): boolean`, `removeChip(text: string): void`
- 이벤트: `change` → `{ value: string[] }`

### `VRating`

네이티브 라디오 기반 별점(키보드 동작). readonly는 대체 텍스트가 있는 이미지.

- 상속: `VControl` · 감싸는 함수: `vfRating`
- Props: `value` (number, 기본값 `0`), `max` (number, 기본값 `5`), `readonly` (boolean, 기본값 `false`), `label` (string), `name` (string), `disabled` (boolean, 기본값 `false`), `required` (boolean, 기본값 `false`), `hint` (string), `error` (string)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: number }`

### `VFileInput`

파일을 하나 또는 여럿 고릅니다. 버튼이 파일 창을 열고 주변 영역은 끌어다 놓은 파일을 받으며, 고른 파일은 목록에 보이고 하나씩 뺄 수 있습니다. 종류(accept), 크기(maxSize), 개수(maxFiles)를 검사할 뿐 읽거나 보내지 않습니다.

- 상속: `VControl`
- Props: `value` (array), `label` (string), `hint` (string), `error` (string), `accept` (string), `multiple` (boolean, 기본값 `false`), `maxSize` (number), `maxFiles` (number), `required` (boolean, 기본값 `false`), `name` (string), `buttonLabel` (string), `emptyText` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `open(): void`, `clear(): void`, `focus(): void`
- 이벤트: `change` → `{ files: File[] }`, `remove` → `{ file: File }`, `reject` → `{ file: File, reason: 'type' | 'size' | 'count', message: string }`

### `VSelectButton`

aria-pressed 토글 버튼으로 고르는 옵션. 하나 또는 multiple로 여럿.

- 상속: `VControl` · 감싸는 함수: `vfSelectButton`
- Props: `options` (array), `value` (string), `multiple` (boolean, 기본값 `false`), `label` (string), `ariaLabel` (string), `name` (string), `disabled` (boolean, 기본값 `false`), `hint` (string), `error` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: string | string[] }`

### `VMaskedInput`

마스크로 서식하는 텍스트 입력(0 숫자, a 문자, * 둘 다). vf*는 커서를 유지하고 원래 값도 줍니다.

- 상속: `VControl` · 감싸는 함수: `vfMaskedInput`
- Props: `mask` (string), `value` (string), `placeholder` (string), `autocomplete` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `getRawValue(): string`
- 이벤트: `input` → `{ value: string; raw: string }`, `change` → `{ value: string; raw: string }`

### `VDatePicker`

'YYYY-MM-DD' 값의 네이티브 날짜 입력. vf*는 입력한 글을 정규화(IE11)하고 Date를 줍니다.

- 상속: `VControl` · 감싸는 함수: `vfDatePicker`
- Props: `value` (string), `min` (string), `max` (string), `placeholder` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `getDate(): Date | null`
- 이벤트: `change` → `{ value: string; date: Date | null }`

### `VTimePicker`

'HH:mm' 값의 네이티브 시간 입력. vf*는 입력한 글을 정규화(IE11).

- 상속: `VControl` · 감싸는 함수: `vfTimePicker`
- Props: `value` (string), `min` (string), `max` (string), `step` (number), `placeholder` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `label` (string), `hint` (string), `error` (string), `required` (boolean, 기본값 `false`), `name` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ value: string }`

### `VDateRangePicker`

두 네이티브 입력의 시작일·종료일. 종료일이 시작일보다 앞서지 않습니다.

- 상속: `VControl` · 감싸는 함수: `vfDateRangePicker`
- Props: `start` (string), `end` (string), `min` (string), `max` (string), `names` (array), `label` (string), `startLabel` (string), `endLabel` (string), `disabled` (boolean, 기본값 `false`), `readonly` (boolean, 기본값 `false`), `required` (boolean, 기본값 `false`), `hint` (string), `error` (string)
- 값: `getValue()` / `setValue(v)`
- 이벤트: `change` → `{ start: string; end: string; startDate: Date | null; endDate: Date | null }`

### `VTransfer`

체크박스 두 목록과 이동 버튼(데이터 파일): 역할·권한 배정. 두 번째 목록이 값입니다.

- 상속: `VControl` · 감싸는 함수: `vfTransfer` · 파일: `vfunc-class-data.js`
- Props: `items` (array), `value` (array), `checked` (array), `sourceTitle` (string), `targetTitle` (string), `label` (string), `allButtons` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `getChecked(): string[]`, `setItems(items: unknown[]): void`, `moveAll(to?: "target" | "source"): void`
- 이벤트: `change` → `{ value: string[]; moved: string[]; to: "target" | "source" }`

### `VEditorSun`

SunEditor(번들하지 않음) 위의 HTML 에디터: 값은 사용자가 쓴 HTML이므로 서버에서 걸러야 합니다.

- 상속: `VControl` · 감싸는 함수: `vfEditorSun` · 파일: `vfunc-class-thirdparty.js`
- Props: `value` (string), `height` (string), `readonly` (boolean, 기본값 `false`), `placeholder` (string), `label` (string), `buttons` (array), `options` (object)
- 값: `getValue()` / `setValue(v)`
- 메서드: `getText(): string`, `isEmpty(): boolean`, `focus(): void`
- 이벤트: `change` → `{ value: string }`

## 컨트롤: 표시

### `VButton`

변형·크기·로딩 상태와 data-action / data-ref 훅을 가진 버튼.

- 상속: `VControl` · 감싸는 함수: `vsButton`
- Props: `label` (string, 기본값 `""`), `variant` ('secondary' | 'primary' | 'danger' | 'ghost', 기본값 `"secondary"`), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `type` ('button' | 'submit' | 'reset', 기본값 `"button"`), `action` (string), `disabled` (boolean, 기본값 `false`), `loading` (boolean, 기본값 `false`), `loadingText` (string), `ariaLabel` (string)
- 이벤트: `click` → `{}`

### `VButtonGroup`

role="group"로 묶은 나란한 버튼.

- 상속: `VControl` · 감싸는 함수: `vsButtonGroup`
- Props: `buttons` (array), `label` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `attached` (boolean, 기본값 `false`)
- 이벤트: `click` → `{ action: string }`

### `VBadge`

작은 상태 표시나 개수.

- 상속: `VControl` · 감싸는 함수: `vsBadge`
- Props: `label` (string), `variant` ('neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'), `dot` (boolean, 기본값 `false`)

### `VTag`

라벨. 삭제 버튼(data-action, data-value)을 붙일 수 있습니다.

- 상속: `VControl` · 감싸는 함수: `vsTag`
- Props: `label` (string), `variant` ('neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'), `value` (string), `removable` (boolean, 기본값 `false`), `removeLabel` (string), `disabled` (boolean, 기본값 `false`)
- 이벤트: `remove` → `{ value: string }`

### `VAvatar`

사용자 사진, 또는 이름의 머리글자.

- 상속: `VControl` · 감싸는 함수: `vsAvatar`
- Props: `name` (string), `src` (string), `alt` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`)

### `VAlert`

정보·성공·경고·위험 메시지 상자. 닫기 버튼 선택.

- 상속: `VControl` · 감싸는 함수: `vsAlert`
- Props: `message` (string), `title` (string), `variant` ('info' | 'success' | 'warning' | 'danger'), `dismissible` (boolean, 기본값 `false`), `dismissLabel` (string)
- 이벤트: `dismiss` → `{}`

### `VCard`

머리(제목·부제·동작)·본문·바닥을 가진 카드.

- 상속: `VControl` · 감싸는 함수: `vsCard`
- Props: `title` (string), `subtitle` (string), `actions` (string), `body` (string), `footer` (string), `headingLevel` (2 | 3 | 4 | 5 | 6)

### `VDescriptions`

라벨/값 쌍을 1~4열의 <dl>로.

- 상속: `VControl` · 감싸는 함수: `vsDescriptions`
- Props: `items` (array), `columns` (1 | 2 | 3 | 4), `title` (string)

### `VStatCard`

vf.fmt로 서식한 핵심 수치와 증감(+12.5%).

- 상속: `VControl` · 감싸는 함수: `vsStatCard`
- Props: `label` (string), `value` (string), `format` (object), `delta` (number), `deltaLabel` (string), `description` (string), `icon` (string)

### `VTimeline`

시간 순서의 이벤트. 시간은 vf.fmt.date로 서식.

- 상속: `VControl` · 감싸는 함수: `vsTimeline`
- Props: `items` (array), `timeFormat` (object)

### `VEmptyState`

목록이나 검색 결과가 없을 때의 화면.

- 상속: `VControl` · 감싸는 함수: `vsEmptyState`
- Props: `title` (string), `description` (string), `icon` (string), `action` (string)

### `VSkeleton`

로딩 자리 표시(텍스트 줄·사각형·원). 스크린리더에서는 숨김.

- 상속: `VControl` · 감싸는 함수: `vsSkeleton`
- Props: `variant` ('text' | 'rect' | 'circle'), `lines` (number)

### `VSpinner`

숨은 상태 문구가 있는 로딩 표시.

- 상속: `VControl` · 감싸는 함수: `vsSpinner`
- Props: `label` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`)

### `VTooltip`

hover·focus 때 보이는 짧은 글. aria-describedby로 연결, CSS만 사용.

- 상속: `VControl` · 감싸는 함수: `vsTooltip`
- Props: `text` (string), `trigger` (function), `placement` ('top' | 'bottom' | 'start' | 'end')

### `VListView`

항목 목록. selectable이면 로빙 포커스 listbox(화살표, Space, Enter). `render`는 행의 안쪽만 돌려줍니다(`<li>`는 컴포넌트가 그림). 선택 값은 항목의 `itemKey`(기본 `id`)이고, 없으면 순서 번호 문자열(`'0'`)입니다.

- 상속: `VControl` · 감싸는 함수: `vfListView`
- Props: `items` (array), `render` (function), `itemKey` (string), `selectable` ('none' | 'single' | 'multiple'), `selected` (string), `label` (string), `emptyText` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setItems(items: unknown[]): void`
- 이벤트: `select` → `{ value: string | string[]; items: unknown[] }`

### `VCarousel`

이전/다음·점 버튼과 선택적 자동 넘김(hover·focus·reduced-motion에서 멈춤)의 슬라이드.

- 상속: `VControl` · 감싸는 함수: `vfCarousel`
- Props: `items` (array), `label` (string), `index` (number, 기본값 `0`), `loop` (boolean, 기본값 `false`), `autoplay` (number), `showDots` (boolean, 기본값 `true`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `next(): void`, `prev(): void`, `goTo(index: number): void`, `play(): void`, `pause(): void`
- 이벤트: `change` → `{ index: number }`

## 컨트롤: 내비게이션

### `VBreadcrumb`

현재 페이지까지의 경로. 마지막 항목에 aria-current="page".

- 상속: `VControl` · 감싸는 함수: `vsBreadcrumb`
- Props: `items` (array), `label` (string)

### `VPagination`

이전/다음과 생략 표시가 있는 페이지 버튼. vf*는 페이지를 바꾸고 onChange 호출.

- 상속: `VControl` · 감싸는 함수: `vfPagination`
- Props: `total` (number), `page` (number, 기본값 `1`), `pageSize` (number), `siblings` (number), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setTotal(total: number): void`
- 이벤트: `change` → `{ page: number }`

### `VTabs`

탭과 패널(WAI-ARIA). 로빙 tabindex, vf*는 화살표(RTL 반영)·Home·End.

- 상속: `VControl` · 감싸는 함수: `vfTabs`
- Props: `tabs` (array), `active` (string), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `select(id: string): void`
- 이벤트: `change` → `{ id: string; index: number }`

### `VAccordion`

제목 버튼(aria-expanded)과 region 패널의 접이식 섹션. 하나 또는 여럿 열기.

- 상속: `VControl` · 감싸는 함수: `vfAccordion`
- Props: `items` (array), `open` (array), `headingLevel` (2 | 3 | 4 | 5 | 6, 기본값 `3`), `multiple` (boolean, 기본값 `false`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `open(id: string): void`, `close(id: string): void`, `toggle(id: string): void`
- 이벤트: `toggle` → `{ id: string; open: boolean; openIds: string[] }`

### `VStepper`

진행 단계: 완료, 현재(aria-current="step"), 예정.

- 상속: `VControl` · 감싸는 함수: `vfStepper`
- Props: `steps` (array), `active` (number, 기본값 `0`), `clickable` (boolean, 기본값 `false`), `label` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `next(): void`, `prev(): void`, `goTo(index: number): void`
- 이벤트: `change` → `{ index: number }`

### `VSplitButton`

주 동작과 관련 동작 메뉴(vfDropdown 메뉴 공유).

- 상속: `VControl` · 감싸는 함수: `vfSplitButton`
- Props: `label` (string), `action` (string), `items` (array), `variant` ('secondary' | 'primary' | 'danger' | 'ghost', 기본값 `"secondary"`), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `disabled` (boolean, 기본값 `false`), `menuLabel` (string), `placement` ('bottom-start' | 'bottom-end' | 'top-start' | 'top-end')
- 메서드: `open(): void`, `close(): void`, `isOpen(): boolean`
- 이벤트: `click` → `{ action: string | undefined }`, `select` → `{ action: string | undefined; item: unknown }`

## 컨트롤: 오버레이

### `VModal`

모달 대화상자. 포커스를 안에 가두고 되돌리며, Esc는 가장 위 레이어만, 배경 스크롤 잠금. footer 동작은 onAction.

- 상속: `VControl` · 감싸는 함수: `vfModal`
- Props: `title` (string), `label` (string), `content` (string), `footer` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `dismissible` (boolean, 기본값 `true`), `initialFocus` (string), `closeLabel` (string)
- 메서드: `open(): void`, `close(reason?: string): void`, `isOpen(): boolean`
- 이벤트: `open` → `{}`, `close` → `{ reason: string }`, `action` → `{ action: string }`

### `VDrawer`

화면 끝·시작·아래에 붙는 전체 높이 패널 형태의 vfModal.

- 상속: `VControl` · 감싸는 함수: `vfDrawer`
- Props: `title` (string), `label` (string), `content` (string), `footer` (string), `size` ('md' | 'sm' | 'lg', 기본값 `"md"`), `dismissible` (boolean, 기본값 `true`), `initialFocus` (string), `closeLabel` (string), `side` ('end' | 'start' | 'bottom', 기본값 `"end"`)
- 메서드: `open(): void`, `close(reason?: string): void`, `isOpen(): boolean`
- 이벤트: `open` → `{}`, `close` → `{ reason: string }`, `action` → `{ action: string }`

### `VConfirm`

예/아니요 alertdialog. open()이 답의 Promise를 돌려주고, danger면 취소 버튼에서 시작.

- 상속: `VControl` · 감싸는 함수: `vfConfirm`
- Props: `title` (string), `message` (string), `confirmLabel` (string), `cancelLabel` (string), `variant` ('primary' | 'danger', 기본값 `"primary"`)
- 메서드: `open(): Promise<boolean>`, `close(reason?: string): void`, `isOpen(): boolean`

### `VToast`

알림 영역 하나(라이브 영역). show()로 추가하고 일정 시간 뒤 사라지며, hover·focus 중에는 유지.

- 상속: `VControl` · 감싸는 함수: `vfToast`
- Props: `position` ('bottom-end' | 'bottom-start' | 'bottom-center' | 'top-end' | 'top-start' | 'top-center'), `duration` (number), `max` (number), `label` (string)
- 메서드: `show(options: object): string`, `dismiss(id: string): void`, `clear(): void`

### `VDropdown`

동작 메뉴를 여는 버튼(WAI-ARIA 메뉴 버튼: 화살표, Home, End, 글자, Esc).

- 상속: `VControl` · 감싸는 함수: `vfDropdown`
- Props: `trigger` (object), `items` (array), `placement` ('bottom-start' | 'bottom-end' | 'top-start' | 'top-end'), `label` (string)
- 메서드: `open(): void`, `close(): void`, `isOpen(): boolean`
- 이벤트: `select` → `{ action: string | undefined; item: unknown }`

### `VPopover`

버튼 옆의 비모달 대화상자. Esc, 바깥 클릭, 포커스 이탈로 닫힘.

- 상속: `VControl` · 감싸는 함수: `vfPopover`
- Props: `trigger` (object), `content` (string), `title` (string), `label` (string), `placement` ('bottom-start' | 'bottom-end' | 'top-start' | 'top-end')
- 메서드: `open(): void`, `close(): void`, `isOpen(): boolean`
- 이벤트: `open` → `{}`, `close` → `{ reason: string }`

## 컨트롤: 데이터

### `VTable`

정렬 헤더 버튼(aria-sort, data-action="sort"), 행 키, 빈·로딩 상태를 가진 표. vfPagination과 앱 state로 목록 화면을 만듭니다.

- 상속: `VControl` · 감싸는 함수: `vsTable`
- Props: `columns` (array), `data` (array), `sort` (object), `rowKey` (string, 기본값 `"id"`), `selected` (array), `caption` (string), `emptyText` (string), `loading` (boolean, 기본값 `false`), `indexBase` (number)
- 이벤트: `sort` → `{ key: string }`, `rowClick` → `{ key: string }`

### `VSparkline`

대체 텍스트가 있는 작은 정적 SVG 추세(선·막대). 표와 통계 카드용.

- 상속: `VControl` · 감싸는 함수: `vsSparkline`
- Props: `data` (array), `type` ('line' | 'bar', 기본값 `"line"`), `label` (string), `format` (object)

### `VGrid`

데이터 그리드(데이터 파일): 정렬, 페이징, 필터, 행 선택, 서버 모드, 고정 헤더. G-1 그리드 계약.

- 상속: `VControl` · 감싸는 함수: `vfGrid` · 파일: `vfunc-class-data.js`
- Props: `columns` (array), `data` (array), `pageSize` (number), `selectable` ('none' | 'single' | 'multiple'), `height` (string), `rowKey` (string, 기본값 `"id"`), `mode` ('client' | 'server', 기본값 `"client"`), `total` (number), `query` (string), `sort` (object), `loading` (boolean, 기본값 `false`), `caption` (string), `emptyText` (string)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: unknown[]): void`, `getData(): unknown[]`, `setColumns(columns: unknown[]): void`, `getSelection(): unknown[]`, `clearSelection(): void`, `setPage(page: number): void`, `setQuery(query: string): void`, `setLoading(loading: boolean): void`, `setTotal(total: number): void`
- 이벤트: `rowClick` → `{ row: unknown; key: string; index: number }`, `select` → `{ keys: string[]; rows: unknown[] }`, `sort` → `{ key: string; dir: "asc" | "desc" }`, `page` → `{ page: number }`

### `VChart`

SVG 차트(데이터 파일): 막대·선·영역·원·도넛·스파크라인, 색은 --vf-chart-* 토큰. vfChart는 툴팁, 범례 토글, 폭 추적.

- 상속: `VControl` · 감싸는 함수: `vfChart` · 파일: `vfunc-class-data.js`
- Props: `type` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `data` (object), `label` (string), `height` (number), `width` (number), `valueFormat` (object), `legend` (boolean), `dataTable` (boolean)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: object): void`, `setType(type: string): void`, `resize(): void`
- 이벤트: `click` → `{ series: string | null; index: number; label: string | number; value: number | null }`

### `VTree`

트리(데이터 파일): WAI-ARIA 트리. 열기·닫기, 선택, 하나만 tabindex 0, 방향키.

- 상속: `VControl` · 감싸는 함수: `vfTree` · 파일: `vfunc-class-data.js`
- Props: `items` (array), `expanded` (array), `selected` (string), `active` (string), `label` (string), `checkable` (boolean, 기본값 `false`), `checked` (array), `cascade` (boolean, 기본값 `true`)
- 값: `getValue()` / `setValue(v)`
- 메서드: `expand(id: string): void`, `collapse(id: string): void`, `toggle(id: string): void`, `expandAll(): void`, `collapseAll(): void`, `setItems(items: unknown[]): void`, `getChecked(): string[]`, `setChecked(ids: string[]): void`, `checkAll(): void`, `uncheckAll(): void`
- 이벤트: `select` → `{ id: string; item: unknown }`, `toggle` → `{ id: string; open: boolean; expanded: string[] }`, `check` → `{ id: string; checked: boolean; value: string[] }`

### `VGridAg`

AG Grid(번들하지 않음) 위의 데이터 그리드: VGrid와 같은 props·메서드·이벤트, AG Grid용 options.

- 상속: `VControl` · 감싸는 함수: `vfGridAg` · 파일: `vfunc-class-thirdparty.js`
- Props: `columns` (array), `data` (array), `pageSize` (number), `selectable` ('none' | 'single' | 'multiple'), `height` (string), `rowKey` (string, 기본값 `"id"`), `mode` ('client' | 'server', 기본값 `"client"`), `total` (number), `query` (string), `sort` (object), `loading` (boolean, 기본값 `false`), `caption` (string), `emptyText` (string), `options` (object)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: unknown[]): void`, `getData(): unknown[]`, `setColumns(columns: unknown[]): void`, `getSelection(): unknown[]`, `clearSelection(): void`, `setPage(page: number): void`
- 이벤트: `rowClick` → `{ row: unknown; key: string; index: number }`, `select` → `{ keys: string[]; rows: unknown[] }`, `sort` → `{ key: string; dir: "asc" | "desc" }`, `page` → `{ page: number }`

### `VGridTabulator`

Tabulator(번들하지 않음) 위의 데이터 그리드: VGrid와 같은 props·메서드·이벤트, Tabulator용 options.

- 상속: `VControl` · 감싸는 함수: `vfGridTabulator` · 파일: `vfunc-class-thirdparty.js`
- Props: `columns` (array), `data` (array), `pageSize` (number), `selectable` ('none' | 'single' | 'multiple'), `height` (string), `rowKey` (string, 기본값 `"id"`), `mode` ('client' | 'server', 기본값 `"client"`), `total` (number), `query` (string), `sort` (object), `loading` (boolean, 기본값 `false`), `caption` (string), `emptyText` (string), `options` (object)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: unknown[]): void`, `getData(): unknown[]`, `setColumns(columns: unknown[]): void`, `getSelection(): unknown[]`, `clearSelection(): void`, `setPage(page: number): void`
- 이벤트: `rowClick` → `{ row: unknown; key: string; index: number }`, `select` → `{ keys: string[]; rows: unknown[] }`, `sort` → `{ key: string; dir: "asc" | "desc" }`, `page` → `{ page: number }`

### `VChartEcharts`

ECharts(번들하지 않음) 위의 차트: VChart와 같은 props·메서드·이벤트, ECharts용 options.

- 상속: `VControl` · 감싸는 함수: `vfChartEcharts` · 파일: `vfunc-class-thirdparty.js`
- Props: `type` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `data` (object), `label` (string), `height` (number), `width` (number), `valueFormat` (object), `legend` (boolean), `dataTable` (boolean), `options` (object)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: object): void`, `setType(type: string): void`, `resize(): void`
- 이벤트: `click` → `{ series: string | null; index: number; label: string | number; value: number | null }`

### `VChartChartjs`

Chart.js(번들하지 않음) 위의 차트: VChart와 같은 props·메서드·이벤트, Chart.js용 options.

- 상속: `VControl` · 감싸는 함수: `vfChartChartjs` · 파일: `vfunc-class-thirdparty.js`
- Props: `type` ('bar' | 'line' | 'area' | 'pie' | 'donut' | 'sparkline', 기본값 `"bar"`), `data` (object), `label` (string), `height` (number), `width` (number), `valueFormat` (object), `legend` (boolean), `dataTable` (boolean), `options` (object)
- 값: `getValue()` / `setValue(v)`
- 메서드: `setData(data: object): void`, `setType(type: string): void`, `resize(): void`
- 이벤트: `click` → `{ series: string | null; index: number; label: string | number; value: number | null }`
