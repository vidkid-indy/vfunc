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

다음은 [V* 컨트롤과 컨테이너](class-controls.md), [폼 템플릿](class-forms.md), [앱 쉘과 메타데이터](class-app.md)입니다.
