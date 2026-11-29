# playground — class playground / 클래스 플레이그라운드

Every class of layer 3 (controls, containers, tabs, templates, the shell), one at a time: change the props, call the methods, read the events, the code that makes the instance and `toJSON()`. / layer3의 모든 클래스(컨트롤, 컨테이너, 탭, 템플릿, 쉘)를 하나씩 보여 주고, props를 바꾸고 메서드를 부르고 이벤트·만드는 코드·`toJSON()`을 봅니다.

- The list and the summaries come from `dist/vfunc-class.meta.json`; the property panel, the methods, the hooks, the places and the events come from `VClass.get(name).meta`. A form editor needs the same data, so the page shows where the metadata is not enough. / 목록과 요약은 `dist/vfunc-class.meta.json`, 속성 패널·메서드·훅·자리·이벤트는 `VClass.get(name).meta`에서 옵니다. 폼 편집기가 필요로 하는 정보와 같아서, 메타데이터가 모자란 곳이 보입니다.
- `fixtures.js` decides what goes into the places (placeholder cards, two cards in the `items` of a box, a form in `VContainer`, routes in `VApplication`); the starting props of the controls are the gallery's `samples.js`. / `fixtures.js`는 자리에 무엇을 넣을지(자리 표시 카드, 상자 `items`에 카드 2개, `VContainer`에 폼, `VApplication`에 경로) 정하고, 컨트롤의 시작 props는 갤러리의 `samples.js`입니다.
- A method that takes arguments has a field for them: JSON, for example `0.3` or `["a", 1]`. / 인자를 받는 메서드에는 입력칸이 있고 JSON으로 씁니다(예: `0.3`, `["a", 1]`).
- `?class=VSectionForm` opens that class (the website's vfunc-class page links to it this way); an unknown name opens `VButton`. / `?class=VSectionForm`처럼 주소에 클래스 이름을 주면 그 클래스가 열립니다(사이트의 vfunc-class 페이지가 이렇게 링크합니다). 없는 이름은 `VButton`을 엽니다.
- Load order: `vfunc.js`, `vfunc-ui.js`, `vfunc-ui-data.js`, `vfunc-class.js`, `vfunc-class-data.js`. Serve the repository root (`python -m http.server 8080`) and open `layer3/examples/playground/`. / 불러오는 순서는 위와 같습니다. 저장소 루트를 서빙하고 엽니다.
