# V* 컨트롤과 컨테이너

layer3(`vfunc-class`)의 `V*` 컨트롤(layer2 컴포넌트를 감싼 것)과 컨테이너, 탭을 설명합니다. 불러오는 법과 클래스의 기본은 [클래스 앱](class.md)에 있습니다.

## V* 컨트롤

layer2 컴포넌트마다 `V*` 컨트롤이 하나씩 있습니다. 단 vfunc 마크 `vsMark`는 쉘의 `mark` 속성이 대신해서 컨트롤이 없습니다(`vsInput` → `VInput`, `vfTabs` → `VTabs`, `vfModal` → `VModal` …). 모두 같은 모양입니다.

```js
const date = new vf.VDatePicker({ label: 'Due', value: '2026-11-12' });
date.on('change', (e) => console.log(e.data.value));   // 핸들러는 { sender, event, data }
date.setProps({ min: '2026-01-01' });                  // 다시 그림
date.setValue('2026-12-01');                           // 이벤트를 내지 않음. VTabs의 select(id)는 change를 냄
```

- 컨트롤이 아닌 `VFrame`과 상자(`VBox`, `VVBox`, `VHBox`)도 `getProp` / `setProp` / `setProps`로 prop을 바꿀 수 있습니다. 내 클래스(`VClass`)는 `setState`를 씁니다.
- **파일 선택:** `VFileInput`(layer2에 짝이 없는 유일한 컨트롤)은 버튼으로 파일 창을 열고, 주변 영역에 끌어다 놓은 파일도 받습니다. `accept`(`".xlsx,image/*"`), `maxSize`(바이트), `maxFiles`, `multiple`로 거르고, 걸러진 파일은 `reject` 이벤트와 오류 문구로 알립니다. `getValue()`는 `File` 배열이며, 읽거나 서버로 보내는 일은 앱이 합니다: `file.on('change', (e) => upload(e.data.files))`.
- `getProp` / `setProp` / `setProps`, `on` / `off`, `getValue` / `setValue`, 컴포넌트의 메서드(`open()`, `next()` …).
- `setProps`와 `setValue`는 화면을 다음 틱에 그립니다. 바로 뒤에서 값을 읽을 때는 DOM이 아니라 `getValue()`를 씁니다.
- 생성자나 `setProp` / `setProps`에 모르는 prop을, `on`에 모르는 이벤트를 주면 개발 빌드가 경고합니다. 앱이 상속해 만든 클래스(자기 `meta`가 없는 클래스)의 생성자는 검사하지 않습니다.
- prop 이름이 감싼 layer2 함수와 다를 수 있습니다. `VTable`은 행을 `vsTable`의 `rows`가 아니라 `VGrid`처럼 `data`로 받습니다: `new vf.VTable({ columns, data })`. `rows`를 주면 빈 표가 되고 개발용 파일이 경고합니다. 정확한 이름은 `ai/ko/classes.md`에 있습니다.
- 이벤트는 prop으로 주지 않습니다. layer2처럼 `new vf.VGrid({ onRowClick })`이라고 쓰면 무시되고 개발용 파일이 경고합니다. `grid.on('rowClick', fn)`을 쓰세요.
- 오버레이(`VModal`, `VDrawer`, `VConfirm`, `VToast`)는 열 때 `document.body`에 붙습니다. `ready` 전에 부르면 Promise를 돌려줍니다.
- 대화상자에 내 클래스를 넣으려면 `VModal.open(내클래스, props, { title, size })`입니다. 클래스는 props로 받은 `finish(값)`을 불러 닫고, Promise는 그 값(그냥 닫으면 `undefined`)으로 끝납니다. 짧은 알림은 `VToast.notify('저장했습니다', 'success')`로 앱 전체에 알림 영역 하나를 씁니다(일반 텍스트).
- 내 layer2형 함수를 같은 틀로 감싸려면 `vf.VControl.define({ meta, tier })`입니다.

## 컨테이너와 탭

- `VVBox` / `VHBox`(`VBox` 상속)는 세로·가로 배치(`gap`, `align`, `justify`, `wrap`, `fill`)입니다. `VFrame`은 제목이 있는 영역, `VSplitter`는 끌거나 방향키로 움직이는 두 영역입니다.
- `VContainer`의 `load(Form 또는 이름, props)`는 앞 폼을 없애고 새 폼을 넣습니다.
- 탭이 여럿이라 헷갈리기 쉽습니다. `VTabBar`(`VHTabBar`/`VVTabBar`)는 **탭 줄만** 있어 패널은 직접 바꿉니다. `VTab`은 탭 줄과 **패널**을 함께 가지고, `VSideTab`은 줄이 옆에 있는 `VTab`입니다. `VTabs`는 layer2 `vfTabs`를 감싼 컨트롤이고, `VTabFrameForm`은 탭이 있는 화면 템플릿입니다(`static Tab`에 `VSideTab`을 줄 수 있습니다).
- `VTab`은 탭 줄 아래에 탭마다 패널을 둡니다. 자리는 탭 id라서 `tab.add(child, 'profile')`입니다. 숨은 탭의 자식도 살아 있습니다. 탭 줄이 옆에 있으면 `VSideTab`입니다.
