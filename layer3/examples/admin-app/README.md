# admin-app — an admin app on layer 3 / layer3로 만든 관리자 앱

A shell (`VApplication`) with a menu and routes, and one class per screen on the closest layout template: a dashboard, a search form, a master-detail screen and a tabbed settings screen. / 메뉴와 라우트를 가진 쉘(`VApplication`)과, 화면마다 가장 가까운 템플릿 위에 둔 클래스 하나: 대시보드, 검색 폼, 마스터-디테일, 탭 설정 화면.

- `/` `VDashboardForm`: `VStatCard` and `VCard` in the place `cards`. / 카드 격자.
- `/customers` `VSearchBodyForm`: the fields in one box returned by `getSearchFields()`, the table in `getBodyLayout()`; Search and Enter call `onSearch()`; Reset calls `onReset()` (this example clears the fields there and then calls `onSearch()`), which loads again in `refreshControls()`. / 검색 폼.
- `/browse` `VMultiBodyForm`: choose a customer in the list, the detail follows (`masterSelected`). / 마스터-디테일.
- `/settings` `VTabFrameForm`: the places are the tab ids; Save shows a `VToast`. / 탭 설정.
- `/admin` is refused by `canEnter()` and goes to `/denied`. That is only the screen: the server must refuse the data as well, and the login belongs in an HttpOnly cookie, not in `localStorage`. / `/admin`은 `canEnter()`가 거절합니다. 화면 편의일 뿐이며 서버가 데이터도 거절해야 하고, 로그인은 `localStorage`가 아니라 HttpOnly 쿠키에 둡니다.
- The data is in memory; a real app reads it in `refreshControls()`. / 데이터는 메모리에 있고, 실제 앱은 `refreshControls()`에서 서버에서 읽습니다.
- Serve the repository root (`python -m http.server 8080`) and open `layer3/examples/admin-app/`. / 저장소 루트를 서빙하고 엽니다.
