# 바니 길잡이 (vani guide) — 바니랑 vfunc 배우기 캐릭터 스펙

**한국어** | [English](#english-summary)

바니 패밀리의 한 식구인 **바니랑 vfunc 배우기**(Learn vfunc with Vani)의 마스코트 스펙입니다. 원형 바니(vfunc 사이트의 바니, 바니메모)의 체형·색·선을 그대로 두고, 이 앱에만 있는 소품을 더합니다. 바니 패밀리의 규칙은 "원형은 같게, 식구마다 대표 소품 하나"입니다(결정 D-064).

| 식구 | 대표 소품 | 정체성 |
| :--- | :--- | :--- |
| vfunc 사이트의 바니 | `< />` 태그 블록, 바닐라 꽃, 작은 방패 | HTML에 동작을 톡 붙이는 웹 안내자 |
| 바니메모 | 노란 연필, 스프링 메모장, 바니의 재생 배지 | 보고 들은 것을 꼼꼼히 적는 메모 단짝 |
| **바니랑 vfunc 배우기** | **배움 책(책에서 자라는 세 색 나무)**, 캐러멜 스카프, 길잡이 깃발 | **배우기 귀찮은 새 라이브러리를 한 칸씩 같이 가 주는 단짝** |

---

## 1. 프로필

- **이름**: 바니 길잡이 (vani guide). 화면에서는 그냥 "바니"라고 부릅니다.
- **정체성**: *"공부가 귀찮은 날에도 책을 펼쳐 다음 한 칸만 같이 가 주는 단짝"*. 선생님이 아니라 옆에서 같이 걷는 친구입니다.
- **성격**: 서두르지 않음(한 번에 노드 하나), 칭찬을 아끼지 않음(완료마다 반응), 길을 막지 않음(모든 노드는 열려 있고 바니는 추천만 함).
- **말투**: 짧고 사실만. 화면 문구는 사이트 규칙(D-048)대로 기호·이모지 없이 씁니다.

## 2. 소품

| 소품 | 모양 | 뜻 |
| :--- | :--- | :--- |
| **배움 책** (대표) | 캐러멜 표지의 펼친 책, 크림색 책장에 연한 줄. 오른쪽 책장에서 나무가 자라고 가지 끝에 노드 세 개: core `#7A4A1F`, ui `#B0463F`, class `#2D5F8F` | 배움과 스킬 트리를 한 그림에. 아이콘과 첫 화면에 둡니다 |
| 캐러멜 스카프 | 목에 두른 `#7A4A1F` 띠, 한쪽 끝이 내려옴, 바닐라 꽃 핀(크림 꽃잎 4장 + `#E9C27A` 꽃술) | 바닐라 JS 탐험가. 전신 포즈에 둡니다 |
| 길잡이 깃발 | 캐러멜 삼각 깃발, 가운데 바닐라 꽃 | 다음 추천 노드 |
| 마크 메달 | `#E9C27A` 원형 메달에 크림색 별, 캐러멜 끈 | 레이어 보스를 깨고 받은 vfunc 마크 |

## 3. 색 (원형과 같음 + 에디션 색)

| 구분 | 부위 | HEX |
| :--- | :--- | :--- |
| 메인 | 털 | `#FDF6E2` |
| 배, 책장 | 배 안쪽, 책장 | `#FFFDF7` |
| 포인트 | 귀 안, 볼 | `#FFB7B2` |
| 얼굴 | 눈, 입 | `#2C2C2C` |
| 외곽선 | 전체 선 (5~6px 기준, 둥근 이음) | `#3E3A35` |
| 에디션 | 책 표지, 스카프, 깃발, 나무, core 노드 | `#7A4A1F` |
| 에디션 | 꽃술, 메달, 반짝임 | `#E9C27A` |
| 레이어 | ui 노드 / class 노드 | `#B0463F` / `#2D5F8F` |
| 책장 줄 | 책장의 글줄 | `#D2C09D` |

## 4. 포즈와 앱 안의 자리

| 파일 (`assets/vani/`) | 포즈 | 자리 |
| :--- | :--- | :--- |
| `vani-icon.svg` | 펼친 책 너머로 바니가 보고, 책장에서 세 색 나무가 자람 | 상단 로고, 파비콘, 바닥글, 바니 패밀리 카드 |
| `vani-hello.svg` | 한 손을 흔들고, 다른 손으로 나무가 자라는 책을 펼쳐 든 모습 | 첫 화면 소개 |
| `vani-guide.svg` | 길잡이 깃발을 들고 밝게 웃는 모습 | 트리의 다음 추천 노드 옆 (작게) |
| `vani-cheer.svg` | 두 팔 만세, 눈을 감고 웃음, 가슴에 마크 메달, 주변 반짝임 | 보스를 깬 카드 |

앞으로 더할 포즈(일러스트 제작 대상):

| 파일 | 포즈 | 자리 |
| :--- | :--- | :--- |
| `vani-lost.webp` | 책을 거꾸로 들고 고개를 갸웃, 땀방울 | 찾는 노드가 없을 때, 오류 |
| `vani-rest.webp` | 덮은 책을 베고 바닐라 라떼를 든 휴식 | 경로를 모두 끝냈을 때 |
| `vani-banner.webp` | 펼친 책에서 캐러멜·로즈·블루 세 갈래 길이 자라 나가는 가로 배너 | 바니 패밀리 목록, 사이트 소개 |

## 5. 규칙

### 지킬 것
- 원형 바니의 2.5등신, 둥근 머리, 끝이 둥근 긴 귀, `'ㅅ'`/`'3'` 입, 가로로 둥근 볼터치를 그대로 둡니다.
- 배움 책은 아이콘과 첫 화면에 꼭 둡니다. 32px에서도 책과 나무가 보이게 단순하게 그립니다.
- 웹 화면에서는 라이트·다크 어느 테마에서도 크림색 카드(`--app-vani-frame`) 안에 둡니다.
- 레이어 색은 나무의 노드와 마크 메달에만 씁니다. 바니의 몸에는 쓰지 않습니다.

### 하지 않을 것
- 다른 서비스의 로고(유튜브 재생 버튼 등)를 넣지 않습니다.
- 책장과 지도 안에 글자를 쓰지 않습니다(깨진 글자 방지). 줄과 점만 그립니다.
- 학사모처럼 흔한 졸업 기호를 대표 소품으로 쓰지 않습니다(결정 D-064에서 거절).
- 팔다리를 늘이거나 날씬하게 바꾸지 않습니다. 형광·차가운 원색을 몸에 쓰지 않습니다.

## 6. 일러스트 생성 프롬프트

SVG는 앱 안의 작은 그림입니다. 갤러리·배너용 래스터 그림은 원형 캐릭터 시트를 참조 이미지로 함께 주고 아래 문장으로 만듭니다.

공통 머리말 (영어로 줍니다):

```text
2D hand-drawn chibi mascot "vani", a cream bunny (#FDF6E2) with long rounded ears, baby pink inner ears and round cheeks (#FFB7B2), tiny dark charcoal eyes with a white highlight, a small 'ω' smile, a soft white belly, thick warm dark-brown outlines (#3E3A35), about 2.5 heads tall, short round arms and legs with no fingers. Edition props: an open book with a caramel cover (#7A4A1F) and cream pages, a small tree growing from the right page with three round fruits in caramel, rose (#B0463F) and blue (#2D5F8F); a caramel explorer scarf with a small cream vanilla-blossom pin. Flat pastel colors, clean white background, no text, no letters, no logos. Keep the exact proportions of the reference sheet.
```

| 파일 | 덧붙이는 문장 |
| :--- | :--- |
| `vani-hello.webp` | `Waving with one paw, holding the open book in the other; the little tree grows from the page.` |
| `vani-guide.webp` | `Holding up a small caramel triangular flag with a cream vanilla blossom in the middle, smiling brightly.` |
| `vani-cheer.webp` | `Both arms up in a cheer, eyes closed with joy, rosier cheeks, a golden medal (#E9C27A) with a cream star on a caramel ribbon, small golden sparkles around.` |
| `vani-lost.webp` | `Holding the book upside down, head tilted, one small sweat drop, puzzled but cute.` |
| `vani-rest.webp` | `Resting with the head on the closed book, eyes closed, holding a warm vanilla latte mug with whipped cream.` |
| `vani-banner.webp` | `Wide banner, 3:1. Vani sits on the left with the open book; from its pages three paths in caramel, rose and blue grow across soft cream hills. Calm, lots of empty cream space.` |

---

## English summary

**vani guide** is the mascot of **Learn vfunc with Vani**, a member of the vani family (decision D-064). It keeps the original vani exactly (2.5-head chibi bunny, cream fur `#FDF6E2`, pink cheeks and inner ears `#FFB7B2`, charcoal face `#2C2C2C`, thick warm brown outline `#3E3A35`). Its signature prop is **the learning book**: an open caramel-covered book with a small tree growing from the right page, its three nodes in the layer colors (core `#7A4A1F`, ui `#B0463F`, class `#2D5F8F`); the app icon is vani peeking over that book. It also wears a **caramel explorer scarf**, raises a **guide flag** beside the next recommended node, and earns a golden **mark medal** when a layer's boss is beaten. Family rule: the same original vani, one signature prop per member, and no other service's logo. The poses, their places in the app and the image prompts are in the tables above.
