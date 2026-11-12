# layer3 — class-based framework

Stage 3, in progress (not released yet). `VClass` on top of `vf.vfunc`, the `V*` controls that wrap every layer 2 component, containers, layout templates, `VApplication`, and a class registry with the metadata a form editor reads (class name, properties, methods, events, regions).

Today: the core (`VClass`, `VControl`, the containers `VBox`, `VVBox`, `VHBox`, `VFrame`, `VSplitter`, `VContainer`), all 51 `V*` controls (`VGrid` and `VChart` in the data file `vfunc-app-data.js`), and the registry. The tab classes (`VTab`, `VSideTab`, the bars), the layout templates (`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`) and the Korean messages are in too. The shell is in too: `VApplication` (header, menu, main area, router, `canEnter`) and `VNavTree`. An example app and the docs follow. Try `examples/gallery/`.

3단계, 진행 중(아직 공개하지 않았습니다). `vf.vfunc` 위의 `VClass`, layer2 컴포넌트를 모두 감싸는 `V*` 컨트롤, 컨테이너, 레이아웃 템플릿, `VApplication`, 그리고 폼 편집기가 읽는 메타데이터(클래스 이름, 프로퍼티, 메서드, 이벤트, 칸)를 가진 클래스 등록부.

지금은 코어(`VClass`, `VControl`, 컨테이너 6종), `V*` 컨트롤 51종(`VGrid`·`VChart`는 데이터 파일 `vfunc-app-data.js`), 등록부가 있습니다. 탭 클래스(`VTab`, `VSideTab`, 탭 줄)와 레이아웃 템플릿(`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`), 한국어 메시지도 있습니다. 쉘도 있습니다: `VApplication`(헤더, 메뉴, 본문, 라우터, `canEnter`)과 `VNavTree`. 예제 앱과 문서는 다음 단계입니다. `examples/gallery/`로 써 볼 수 있습니다.

See the roadmap on the website (`site/content/en/roadmap.md`).
