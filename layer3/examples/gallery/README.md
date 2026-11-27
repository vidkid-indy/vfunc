# gallery — V* control gallery / V* 컨트롤 갤러리

Every V* control of layer 3, one at a time, with a property panel, an event log and method buttons drawn from its metadata. / layer3의 모든 V* 컨트롤을 하나씩 보여 주고, 속성 패널·이벤트 로그·메서드 버튼을 메타데이터에서 그립니다.

- The list is `VClass.list()`; the panel is `VClass.get(name).meta.props` with one editor per `editor` value; the log line at the top shows the events of `meta.events`. A form editor needs the same data. / 목록은 `VClass.list()`, 패널은 `meta.props`, 로그는 `meta.events`입니다. 폼 편집기가 필요로 하는 정보와 같습니다.
- `samples.js` holds the starting props of each control; the unit test uses the same file. / `samples.js`는 컨트롤마다 시작 props이며 단위 테스트도 같은 파일을 씁니다.
- Load order: `vfunc.js`, `vfunc-ui.js`, `vfunc-ui-data.js`, `vfunc-class.js`, `vfunc-class-data.js`. / 불러오는 순서는 위와 같습니다.
- Serve the repository root (`python -m http.server 8080`) and open `layer3/examples/gallery/`. / 저장소 루트를 서빙하고 엽니다.
