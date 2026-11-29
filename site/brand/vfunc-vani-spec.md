# '바니 (vani)' vfunc.js 캐릭터 가이드라인 (vfunc Mascot Spec)

순수 Vanilla JS UI 라이브러리 **vfunc.js**의 공식 마스코트 **'바니(vani)'** 캐릭터 스펙 및 활용 가이드입니다. 기본 원형 캐릭터인 바닐라 바니(vani)의 아담하고 따뜻한 정체성을 그대로 계승하면서, vfunc.js의 핵심 가치(**빌드 없는 순수 바닐라 JS**, **있는 HTML에 그대로 붙는 유연함**, **위치별 자동 이스케이프 보안**, **3계층 구조와 AI 협업**)를 담아 재기획했습니다.

---

## 1. 기본 프로필 (Profile)

- **이름**: 바니 (vani)
- **정체성**: *"HTML은 그대로 두고, 필요한 곳에만 마법처럼 동작을 톡 붙여 주는 바닐라 웹 안내자"*
- **성별**: 미지정 (누구에게나 다정한 개발 단짝)
- **성격**:
  - **담백함 & 실용성**: 무거운 번들러나 복잡한 설정 대신 가볍고 단순한 해결책을 좋아함.
  - **꼼꼼함**: `vf.html`처럼 들어가는 자리마다 안전을 확인하고 나서야 안심하는 세심함.
  - **친근한 조력자**: 퍼블리셔, 백엔드 개발자, AI 코딩 도구 누구와도 편하게 어울려 화면을 완성함.
- **취미**: 바닐라 빈 껍질 까듯 불필요한 보일러플레이트 걷어내기, `< />` 태그 블록 조립하기, AI에게 깔끔한 규칙서 건네주기.
- **공식 음료**: 바닐라 라떼 (부드러운 크림 거품과 캐러멜 드리즐이 올라간 따뜻한 라떼).
- **시그니처 소품**:
  - **바닐라 꽃 / 크림 배지**: 순수 Vanilla JS 정체성 상징
  - **둥근 `< />` 코드 태그 블록**: "HTML은 그대로, 필요한 곳만 제어" 상징
  - **파스텔 UI 퍼즐 조각** (버튼·토글·토스트): 컴포넌트 합성 상징
  - **황금빛 작은 방패**: `vf.html` 기본 XSS 방어 상징

---

## 2. 비주얼 사양 & 컬러 팔레트 (Visual Specifications)

바닐라 바니 원형의 2D 손그림 일러스트 규격을 그대로 유지합니다.

### 컬러 가이드 (Color Palette)

| 구분 | 적용 부위 | HEX Code | 비고 |
| :--- | :--- | :--- | :--- |
| **메인 (Main)** | 털 (바닐라 크림) | `#FDF6E2` | 따뜻하고 부드러운 바닐라 크림 |
| **포인트 (Point)** | 귀 내부, 볼터치 (베이비 핑크) | `#FFB7B2` | 발그레한 핑크 (감정 강조 외 상시 유지) |
| **눈 & 입 (Facial)** | 눈동자, 입 (다크 차콜) | `#2C2C2C` | 흰색 하이라이트가 담긴 초롱초롱한 눈 |
| **외곽선 (Stroke)** | 전체 외곽선 (다크 웜 브라운) | `#3E3A35` | 일정 두께의 도톰하고 부드러운 손그림 선 |
| **웹 강조 (Web Accent)** | 스티커·배지·포인터 (캐러멜 브라운) | `#7A4A1F` | 홈페이지 `--vf-color-primary`와 조화 |

### 체형 & 스타일 가이드 (Morphology)

- **비율**: 머리와 몸통이 거의 `1:1`에 가까운 약 `2.5등신`의 아담하고 둥근 체형.
- **머리**: 옆으로 살짝 통통한 둥근 머리, 정수리 위 끝이 둥글고 길쭉한 귀 2개.
- **이목구비**: 작은 동그란 눈에 아주 작은 흰색 하이라이트, 코와 입이 이어진 아기자기한 `'ㅅ'` 또는 `'3'` 모양 미소, 가로로 둥근 핑크 볼터치.
- **몸통 & 팔다리**: 목이 보이지 않는 타원형 몸통과 손가락/발가락 묘사 없이 동글동글하게 마감한 짧은 팔다리.

---

## 3. 디자인 규칙 & 금기 사항 (Rules & Don'ts)

### 필수 요소 (Always Do)
- vfunc.js 맥락에서는 기존 서비스 소품(연필, 스프링 메모장, 유튜브 로고 등) 대신 **바닐라 꽃, `< />` 태그 블록, 파스텔 UI 블록, 규칙 카드**를 사용합니다.
- 귀 내부와 볼터치의 베이비 핑크(`#FFB7B2`)와 도톰한 다크 웜 브라운 외곽선(`#3E3A35`)을 유지합니다.
- 웹 UI에서는 라이트/다크 테마를 불문하고 바니가 어색하게 뜨지 않도록 `#FDF6E2` 바닐라 크림 프레임 카드 안에 배치합니다.

### 금지 사항 (Never Do)
- 팔다리를 과도하게 늘이거나 날씬한 체형으로 변형하지 않습니다.
- 원색 형광/차가운 네온 톤을 몸에 쓰지 않습니다.
- 타사 브랜드 로고나 타 프로젝트 텍스트/아이콘을 일러스트 안에 섞지 않습니다.
- 텍스트/워터마크가 일러스트 내부에 깨진 글자로 들어가지 않도록 합니다.

---

## 4. vfunc.js 레이어별 변주 & 웹 적용 위치

| 에셋 파일 (`site/assets/img/vani/`) | 포즈 & 연출 | 적용 위치 |
| :--- | :--- | :--- |
| `vani-hero.webp` | 한 손으로 인사하며 `< />` 코드 블록과 바닐라 꽃을 들고 있는 메인 포즈 | 첫 화면 히어로(`/ko/`, `/en/`), 루트 언어 선택(`/index.html`) |
| `vani-icon.png` / `favicon.png` | 바니 얼굴 클로즈업(1:1 정사각형 크롭·아이콘) | 상단 GNB 로고 옆 마스코트, 브라우저 파비콘 |
| `vani-core.webp` | 정적 HTML 카드 프레임에 캐러멜 브라운 스티커를 붙이는 호기심 포즈 | `vfunc` (layer 1) 소개 페이지 히어로 |
| `vani-ui.webp` | 버튼·토글·토스트 파스텔 UI 블록을 쌓고 있는 즐거운 포즈 | `vfunc-ui` (layer 2) 소개 페이지 히어로 |
| `vani-class.webp` | 검색줄·그리드·사이드바 미니 앱 보드 옆에서 지휘하는 아키텍트 포즈 | `vfunc-class` (layer 3) 소개 페이지 히어로 |
| `vani-ai.webp` | 머리 위 전구와 체크리스트 규칙 카드를 든 AI 단짝 포즈 | 첫 화면 `AI 코딩 도구와 함께` 섹션 |
| `vani-error.webp` | 양손으로 머리를 감싸고 끊어진 `< / >` 조각을 보며 난감해하는 표정 | `404.html` 에러 페이지 |
| `vani-latte.webp` | 공식 음료인 바닐라 라떼(휘핑크림·캐러멜 드리즐·바닐라 꽃)를 꼭 안고 쉬는 포즈 | 바니 갤러리 (`/vani.html`) |
| `vani-rest.webp` | 원형 포즈 6: 달력과 당근 옆에서 눈을 감고 따뜻한 라떼 머그잔을 든 휴식 포즈 | 점검·야간 휴식·바니 갤러리 (`/vani.html`) |
| `vani-ui-sit.webp` / `vani-board.webp` | UI 블록 앉아서 고르기 / 대형 대시보드 브리핑 얼터너티브 포즈 | 바니 갤러리 (`/vani.html`) |
| `vani-turnaround.webp` | 공식 3면도 (Front · Side · Back) 모델 시트 | 바니 갤러리 (`/vani.html`) |

---

## 5. English Summary

**vani** is the official mascot of **vfunc.js**. Retaining the signature 2.5-head chibi proportions, warm vanilla cream fur (`#FDF6E2`), baby pink cheeks and inner ears (`#FFB7B2`), and thick dark-brown hand-drawn outlines (`#3E3A35`), the **vfunc edition** swaps note-taking props for vanilla blossoms, `< />` tag blocks, pastel UI building pieces, and a small shield emblem—representing zero-build plain Vanilla JS, progressive attachment (`vf.attach`), safe HTML escaping (`vf.html`), and clean three-layer architecture (`vfunc`, `vfunc-ui`, `vfunc-class`).
