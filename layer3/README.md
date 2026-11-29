# vfunc-class (vfunc.js layer 3) — class-based framework

The third layer of [vfunc.js](https://github.com/vidkid-indy/vfunc): `VClass` on top of `vf.vfunc`, the `V*` controls that wrap every layer 2 component, containers, layout templates, `VApplication`, and a class registry with the metadata a form editor reads (class name, properties, methods, events, regions). It is an npm package of its own, `vfunc-class`, with its own version ([changelog](CHANGELOG.md)); it needs `vfunc` 1.3.0 or newer. Version 0.8.0 is not published yet; before 1.0.0 the API may still change in a new minor version.

```bash
npm install vfunc vfunc-class
```

ES modules: `import 'vfunc-class'` (also `vfunc-class/data`, `vfunc-class/thirdparty`, `vfunc-class/locale/ko`). Without a build, use `<script>` tags: the files of `vfunc` first, then those of `vfunc-class` (see the guide). The AI reference is `ai/llms-class.txt`.

What is here: the core (`VClass`, `VControl`, the containers `VBox`, `VVBox`, `VHBox`, `VFrame`, `VSplitter`, `VContainer`), all 51 `V*` controls that wrap a layer 2 component (`VGrid` and `VChart` in the data file `vfunc-class-data.js`) and `VFileInput` (choose or drop files), which wraps none, the tab classes, the layout templates (`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`, `VSectionForm`, `VRecordForm`, `VErrorForm` and the search forms of the data file), `VToolbar`, the sign-in screen `VLoginForm` (its own file `vfunc-class-auth.js`), the shell `VApplication` with `VNavTree`, the registry and the Korean messages. Start with `examples/admin-app/` (a small app) or `examples/gallery/` (every class), and read the guide on the website (`site/content/en/class.md` and the pages `class-controls`, `class-forms`, `class-app` after it).

What is not here (yet): a step-by-step wizard form and a month calendar. Write them with the parts above; `projects/SimpleFrontend01` shows how.

[vfunc.js](https://github.com/vidkid-indy/vfunc)의 3단계입니다. `vf.vfunc` 위의 `VClass`, layer2 컴포넌트를 모두 감싸는 `V*` 컨트롤, 컨테이너, 레이아웃 템플릿, `VApplication`, 그리고 폼 편집기가 읽는 메타데이터(클래스 이름, 프로퍼티, 메서드, 이벤트, 칸)를 가진 클래스 등록부. 버전이 따로인 npm 패키지 `vfunc-class`이며([변경 기록](CHANGELOG.md)) `vfunc` 1.3.0 이상이 필요합니다. 0.8.0은 아직 게시하지 않았습니다. 1.0.0 전에는 새 MINOR 버전에서 API가 바뀔 수 있습니다.

설치는 `npm install vfunc vfunc-class`, ES 모듈은 `import 'vfunc-class'`(`vfunc-class/data`, `vfunc-class/thirdparty`, `vfunc-class/locale/ko`)입니다. 빌드 없이는 `<script>` 태그로 `vfunc`의 파일을 먼저, `vfunc-class`의 파일을 뒤에 불러옵니다(안내 참고). AI용 레퍼런스는 `ai/llms-class.ko.txt`입니다.

들어 있는 것: 코어(`VClass`, `VControl`, 컨테이너 6종), layer2 컴포넌트를 감싸는 `V*` 컨트롤 51종(`VGrid`·`VChart`는 데이터 파일 `vfunc-class-data.js`)과, 아무것도 감싸지 않는 `VFileInput`(파일 선택·끌어놓기), 탭 클래스, 레이아웃 템플릿(`VLayoutForm`, `VSearchBodyForm`, `VMultiBodyForm`, `VDashboardForm`, `VTabFrameForm`, `VSectionForm`, `VRecordForm`, `VErrorForm`과 데이터 파일의 검색 폼), `VToolbar`, 로그인 화면 `VLoginForm`(별도 파일 `vfunc-class-auth.js`), 쉘 `VApplication`과 `VNavTree`, 등록부, 한국어 메시지. 작은 앱 `examples/admin-app/`이나 모든 클래스를 보여 주는 `examples/gallery/`로 시작하고, 사이트의 안내(`site/content/ko/class.md`와 이어지는 `class-controls`, `class-forms`, `class-app` 페이지)를 읽으세요.

아직 없는 것: 단계별 마법사 폼, 월간 달력. 위 부품으로 만들 수 있고, `projects/SimpleFrontend01`이 보기입니다.

See the roadmap on the website (`site/content/en/roadmap.md`).
