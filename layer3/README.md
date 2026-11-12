# layer3 — class-based framework

Stage 3, in progress (not released yet). `VClass` on top of `vf.vfunc`, `V*` controls that wrap the layer 2 components, containers, layout templates, `VApplication`, and a class registry with the metadata a form editor reads (class name, properties, methods, events, regions).

Today (Phase 0) this folder holds the foundation: the build (`dist/vfunc-app.*`), the metadata format (`catalog.json`, `types/vfunc-app.d.ts`) and the class registry. The classes come in the next phases.

3단계, 진행 중(아직 공개하지 않았습니다). `vf.vfunc` 위의 `VClass`, layer2 컴포넌트를 감싸는 `V*` 컨트롤, 컨테이너, 레이아웃 템플릿, `VApplication`, 그리고 폼 편집기가 읽는 메타데이터(클래스 이름, 프로퍼티, 메서드, 이벤트, 칸)를 가진 클래스 등록부.

지금(Phase 0)은 기반만 있습니다: 빌드(`dist/vfunc-app.*`), 메타데이터 형식(`catalog.json`, `types/vfunc-app.d.ts`), 클래스 등록부. 클래스는 다음 단계에서 들어옵니다.

See the roadmap on the website (`site/content/en/roadmap.md`).
