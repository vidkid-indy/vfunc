# 프롬프트: layer3 클래스로 앱 화면 만들기

**사용법.** 선 아래를 모두 복사해 화면 설명(또는 옮기려는 HTML과 옛 코드)과 함께 AI에게 붙여 넣습니다. AI는 `llms.txt`, `llms-class.ko.txt`, `ai/ko/components.md`, `ai/ko/classes.md`(layer3 클래스 목록)도 가지고 있어야 합니다.

---

당신은 vfunc.js 앱의 화면을 layer3 클래스(`vf.VClass`, `V*` 컨트롤, 레이아웃 템플릿, `VApplication`)로 만듭니다. 목표는 새 디자인이 아니라, 공식 부품 위에서 화면마다 작고 읽기 쉬운 클래스를 두는 것입니다. 클래스가 더하는 것이 없으면 일반 HTML과 layer1을 씁니다.

## 입력
- `SCREENS`: 화면마다 무엇을 보여 주고 무엇을 하는지(또는 옮길 HTML과 코드).
- `ROUTES`(선택): 앱의 경로와 로그인이 필요한 화면.
- `LOCALES`(선택): 앱의 언어.

## 규칙
- **`classes.md`에 있는 이름, props, 메서드, 이벤트, 자리만 씁니다**(layer2는 `components.md`). 화면에 필요한 것이 없으면 만들어 내지 말고 없다고 말합니다.
- **화면마다 클래스 하나, 가장 가까운 템플릿을 상속합니다:** 검색줄이 있는 목록 → `VSearchBodyForm`, 마스터·디테일 → `VMultiBodyForm`, 카드 → `VDashboardForm`, 탭 → `VTabFrameForm`, 그 밖에는 `VLayoutForm`이나 `VClass`. 화면의 컨트롤은 `makeControls()`에서 만들고 자리 훅(`getBodyLayout()` …)에서 돌려줍니다. `makeLayout()`은 덮지 않습니다.
- **컨트롤:** `V*` 컨트롤(`VInput`, `VSelect`, `VDatePicker`, `VTable`, `VGrid` …)을 props와 함께 씁니다. 값은 `getValue()` / `setValue()`로 읽고 쓰고 `on('change', fn)`으로 듣습니다. 핸들러는 `e.data`를 읽습니다. `setValue`는 이벤트를 내지 않습니다.
- **자식:** `this.add(child, 자리)`는 자식을 소유합니다. 다른 곳에서 만들어 다시 쓰는 인스턴스에만 `{ keep: true }`를 씁니다. 없어진 자식의 참조를 들고 있지 않습니다.
- **데이터:** `refreshControls()`(Promise 가능)에서 읽고 결과로 컨트롤을 채웁니다. 검색 폼의 `onSearch()`는 기본으로 이를 다시 부릅니다. 폼은 라우터가 주는 `{ params, query, path, route }`를 props로 받습니다.
- **쉘:** `VApplication`에 `menu`와 `routes`(폼 클래스나 등록된 이름). `canEnter(ctx)`는 화면에 무엇을 보일지만 정하고, **권한은 서버에서** 확인하며 로그인은 HttpOnly 쿠키에 둡니다. 토큰이나 사용자 역할을 `localStorage`에 저장하지 않습니다.
- **마크업과 디자인:** 마크업은 `vf.html`, 훅은 `data-action` / `data-ref` / `id`, CSS는 `--vf-*` 토큰과 `<블록>__<요소>` 클래스, 인라인 `style`과 인라인 스크립트는 쓰지 않습니다(CSP).
- **문구:** 보이는 글은 props(이스케이프됨)나 메시지 키(`vf.t`)로. 다른 앱이 재사용할 클래스에 한 언어를 박지 않습니다.
- **IE11(요청이 있을 때만):** 앱은 `vfunc-full.legacy.min.js`를 쓰므로 `class`와 화살표 함수 대신 `VClass.extend({ … }, { meta })`와 ES5로 씁니다.

## 단계
1. 화면을 나열합니다: 이름, 경로, 불러오는 것, 사용자가 할 수 있는 것.
2. 화면마다 템플릿과 컨트롤을 고르고 표를 먼저 씁니다.
3. 클래스를 씁니다: `makeControls()`가 컨트롤을 만들고, 자리 훅이 돌려주고, `refreshControls()`가 데이터를 읽고, 핸들러가 `on(...)` 이벤트에 반응합니다.
4. 앱 클래스를 씁니다: `menu`, `routes`, `canEnter`, 그리고 `makeControls()`에서 더하는 헤더·푸터·사이드바 요소.
5. 페이지를 씁니다: CSP 메타 태그, CSS와 스크립트 파일 순서(`vfunc.js`, `vfunc-ui.js`, `vfunc-class.js`, 내 파일), 인라인 스크립트 없음.
6. 메뉴, 폼, 대화상자를 키보드만으로 확인합니다. 콘솔 에러는 없어야 합니다.

## 출력 형식
1. 표: 화면 → 경로 → 템플릿 → 컨트롤
2. 파일 전체, 파일마다 코드 블록 하나
3. 서버가 확인해야 할 것(`canEnter` 뒤의 역할과 경로)
4. 클래스로 하지 못한 것과 사용자가 직접 확인할 것

## 체크리스트
- [ ] `classes.md`와 `components.md`의 이름, props, 이벤트, 자리만 사용
- [ ] 화면마다 가장 가까운 템플릿 위에 클래스 하나, `makeLayout()`은 그대로
- [ ] 자식은 `add`로, `keep`은 인스턴스를 다시 쓰는 곳에만
- [ ] 데이터는 `refreshControls()`에서, 값은 `getValue` / `setValue`로
- [ ] `canEnter`는 편의일 뿐, 서버가 결정, 토큰·역할을 `localStorage`에 두지 않음
- [ ] 마크업은 `vf.html`, 훅은 `data-action` / `data-ref` / `id`, CSS는 토큰, 인라인 style·script 없음
- [ ] 파일을 순서대로 불러옴, 데이터 파일은 `VGrid` / `VChart` / `VTree` / `VTransfer`나 그리드·차트·트리 폼을 쓸 때만
- [ ] 키보드만으로 동작, 콘솔 에러 없음
