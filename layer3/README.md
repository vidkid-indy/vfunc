# layer3 — class-based framework

Stage 3, complete in the repository (version 1.3.0 is not published yet). `VClass` on top of `vf.vfunc`, the `V*` controls that wrap every layer 2 component, containers, layout templates, `VApplication`, and a class registry with the metadata a form editor reads (class name, properties, methods, events, regions).

What is here: the core (`VClass`, `VControl`, the containers `VBox`, `VVBox`, `VHBox`, `VFrame`, `VSplitter`, `VContainer`), all 51 `V*` controls that wrap a layer 2 component (`VGrid` and `VChart` in the data file `vfunc-app-data.js`) and `VFileInput` (choose or drop files), which wraps none, the tab classes, the layout templates (`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm` and the search forms of the data file), the shell `VApplication` with `VNavTree`, the registry and the Korean messages. Start with `examples/admin-app/` (a small app) or `examples/gallery/` (every class), and read the guide on the website (`site/content/en/app.md`).

What is not here (yet): a step-by-step wizard form, a month calendar, a toolbar and a record form. Write them with the parts above; `projects/SimpleFrontend01` shows how.

3단계, 저장소에서는 완료(1.3.0은 아직 게시하지 않았습니다). `vf.vfunc` 위의 `VClass`, layer2 컴포넌트를 모두 감싸는 `V*` 컨트롤, 컨테이너, 레이아웃 템플릿, `VApplication`, 그리고 폼 편집기가 읽는 메타데이터(클래스 이름, 프로퍼티, 메서드, 이벤트, 칸)를 가진 클래스 등록부.

들어 있는 것: 코어(`VClass`, `VControl`, 컨테이너 6종), layer2 컴포넌트를 감싸는 `V*` 컨트롤 51종(`VGrid`·`VChart`는 데이터 파일 `vfunc-app-data.js`)과, 아무것도 감싸지 않는 `VFileInput`(파일 선택·끌어놓기), 탭 클래스, 레이아웃 템플릿(`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`과 데이터 파일의 검색 폼), 쉘 `VApplication`과 `VNavTree`, 등록부, 한국어 메시지. 작은 앱 `examples/admin-app/`이나 모든 클래스를 보여 주는 `examples/gallery/`로 시작하고, 사이트의 안내(`site/content/ko/app.md`)를 읽으세요.

아직 없는 것: 단계별 마법사 폼, 월간 달력, 툴바, 레코드 폼. 위 부품으로 만들 수 있고, `projects/SimpleFrontend01`이 보기입니다.

See the roadmap on the website (`site/content/en/roadmap.md`).
