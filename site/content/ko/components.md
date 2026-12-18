# 컴포넌트

layer 2(`vfunc-ui`)는 엔진 위에 만든 클래스 없는 컴포넌트입니다. 수고를 덜어 주는 곳에만 쓰고, 나머지는 HTML 그대로 두면 됩니다. 1.0.0부터 `vfunc` 패키지에 함께 들어 있습니다.

## 불러오기

```html
<link rel="stylesheet" href="css/vfunc.tokens.css">
<link rel="stylesheet" href="css/vfunc-ui.css">

<script src="dist/vfunc.min.js"></script>
<script src="dist/vfunc-ui.min.js"></script>
<!-- 그리드·차트가 필요할 때 -->
<script src="dist/vfunc-ui-data.min.js"></script>
<!-- 한국어 기본 문구 -->
<script src="dist/vfunc-ui.locale.ko.js"></script>
```

- ES 모듈은 `import vf from 'vfunc'` 다음에 `import 'vfunc/ui'`(그리드·차트는 `import 'vfunc/ui/data'`)를 쓰면 `vf`에 멤버가 붙습니다.
- IE11은 `vfunc-ui.legacy.min.js`·`vfunc-ui-data.legacy.min.js`·`vfunc-ui.legacy.css`를 씁니다. 엔진·코어·데이터를 한 파일로 묶은 `vfunc-all.legacy.min.js`도 있습니다.

## 쓰는 법

- `vf.vs*(props)`는 마크업(SafeHtml)을 돌려줍니다. `vf.html`이나 `render`에 그대로 넣으면 되고 두 번 이스케이프되지 않습니다.
- `vf.vf*(props)`는 인스턴스를 돌려줍니다. `.mount(el)`로 붙이거나 부모 컴포넌트의 `childs`에 넣습니다. 콜백은 `{ sender, event, data }`를 받습니다. `data`는 값 자체가 아니라 항상 객체입니다: 입력은 `{ value }`(`vfDateRangePicker`는 `{ start, end }`), `vfGrid`의 `onRowClick`은 `{ row, key, index }`, `onSelect`는 `{ keys, rows }`.
- 모든 `vs*`는 `id`, `ref`(`data-ref`), `action`(`data-action`), `className`, `describedBy`를 받습니다. 폼 컨트롤에 `label`·`hint`·`error`를 주면 연결된 필드로 감쌉니다.
- 문자열 props는 모두 이스케이프합니다. 마크업은 `vf.html`로 넘깁니다.
- `vs*`의 슬롯(vsCard `body` 등)은 마크업만 받습니다. 그 안에 동작하는 컴포넌트가 필요하면 `id`를 가진 빈 요소를 두고 내 컴포넌트의 `childs`에 `{ targetId, component }`로 넣습니다. vfTabs·vfAccordion·vfCarousel·vfPopover·vfModal·vfDrawer의 content는 인스턴스를 그대로 받아 다시 그려도 살려 둡니다.
- 키보드: `vfGrid`에 `onRowClick`을 주면 행이 Tab으로 이동할 수 있고 Enter·Space가 클릭과 같습니다. `vfTree`는 펼치거나 접어도 포커스가 남습니다.
- 콜백: `setValue`와 `set…` 메서드는 조용히 바꿉니다. 사용자도 할 수 있는 동작을 하는 메서드(`select`, `open`, `toggle`, `expand`, `next`, `clearSelection`, `moveAll` …)는 무언가 바뀌면 사용자 조작과 같은 콜백을 `event: null`로 부릅니다.
- 이벤트는 `data-action`에 위임하고, `vf-*` 클래스는 디자인에만 씁니다.
- 다시 그리기: 부모가 다시 그리면 `childs`의 인스턴스는 옮겨지기만 하고 상태와 요소가 남습니다. 컴포넌트 **자신이** 다시 그리면(값이나 props가 바뀜) 루트 요소가 새것이 됩니다. `inst.$node`를 변수에 보관하지 말고 필요할 때 읽으세요.
- `vsButton`의 `aria`는 `aria-*` 이름만 받습니다. 훅은 `action`, `ref`, `id`로 답니다.
- 기본 문구는 메시지 키입니다. props나 `vf.i18n.add`로 바꿉니다.
- 한국어 문구: `locale.ko` 파일은 문구를 더할 뿐이고 언어를 바꾸지 않습니다. 컴포넌트를 만들기 전에 `await vf.i18n.setup({ locales: ['ko', 'en'], locale: 'ko', fallback: 'en' })`를 부르세요. `<html lang="ko">`만으로는 영어로 나옵니다. 한 파일 묶음(`vfunc-all.min.js`, `vfunc-all.legacy.min.js`)에도 한국어 문구는 없으니 그 뒤에 `vfunc-ui.locale.ko.js`를 불러오세요.
- 내가 넘긴 문구: `vf*` 입력의 `label`, `hint`, `placeholder`, 선택지 라벨은 만들 때의 문자열로 남고 `refresh()`로는 번역되지 않습니다. 로케일이 바뀌면 `vf.i18n.subscribe` 등에서 새 문구로 `setState`하세요.
- `vf.vsMark('core' | 'ui' | 'class')`는 앱이 쓰는 가장 높은 layer(1, 2, 3)를 알리는 vfunc 마크입니다. 제목 옆에 두는 선택 사항이며, 글자는 제품 이름이라 번역하지 않고 툴팁만 메시지 `mark.builtWith`입니다. 두 번째 인자 `{ href, title, className }`로 바꿀 수 있습니다.

```js
const save = vf.vfunc({
  render: () => vf.html`
    ${vf.vsInput({ name: 'email', type: 'email', label: '이메일', required: true })}
    ${vf.vsButton({ label: '저장', variant: 'primary', action: 'save' })}`,
  delegates: [{ selector: '[data-action="save"]', eventType: 'click', onEvent: async () => {
    if (await confirmSave.open()) toast.show({ message: '저장했습니다', variant: 'success' });
  } }]
});
const confirmSave = vf.vfConfirm({ title: '저장할까요?' });
const toast = vf.vfToast();
save.mount('#app');
```

## 목록

Tier는 S(`vs*`만), P(`vs*` + `vf*`, `vf*`가 `vs*`로 그림), F(`vf*`만)입니다.

{{components}}

## 갤러리

모든 컴포넌트를 한 페이지에서 조작해 볼 수 있습니다: [컴포넌트 갤러리](../layer2/examples/gallery/index.html). 한국어·영어를 바꿔 볼 수 있고, 다크 테마는 OS 설정을 따릅니다.

## AI용 목록

props와 메서드까지 담은 전체 목록은 [ai/ko/components.md](../ai/ko/components.md)입니다. catalog와 타입 선언에서 빌드가 생성하므로 항상 코드와 같습니다. AI 도구에 이 파일과 llms.txt를 함께 주세요.

## 다른 라이브러리

AG Grid·Tabulator·Chart.js·ECharts는 공식 어댑터가 있습니다. 목록에 없는 라이브러리는 [서드파티 통합](third-party.md)의 절차대로 가져옵니다.
