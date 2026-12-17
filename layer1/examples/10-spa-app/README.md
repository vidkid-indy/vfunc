# 10 spa-app — the standard SPA structure / SPA 표준 구조

The standard SPA layout: app.js (layout, router, page switch), store.js, api.js, components/, pages/ and tokens-only CSS. / 표준 SPA 구조: app.js(레이아웃·라우터·페이지 전환), store.js, api.js, components/, pages/, 토큰만 쓰는 CSS.

```
index.html          <div id="app"> + <script type="module" src="app.js">
app.js              layout + router + page switching / 레이아웃·라우터·페이지 전환
store.js            vf.store and the functions that change it / 공용 상태와 변경 함수
api.js              data access / 데이터 접근
components/header.js
pages/home.js  products.js  product.js  cart.js  not-found.js
styles/app.css      tokens only / 토큰만
data/products.json
```

- A page is a function `(ctx, router) => component`. `show()` destroys the previous page (listeners, subscriptions) and mounts the next, so `onMount` runs and loads data. / 페이지는 함수이고, 이전 페이지를 정리한 뒤 새 페이지를 mount합니다.
- Shared state lives in `store.js` and changes only through its functions (`addToCart`, `removeFromCart`). Components subscribe in `onMount` and unsubscribe in `onDestroy`. / 공용 상태는 store 함수로만 바꾸고, 구독은 onMount·onDestroy에서.
- The header needs the router, and the router needs the layout on the page, so the header is made last and mounted directly. Instances in `childs` get `onMount` too. / 헤더는 라우터가, 라우터는 페이지에 있는 레이아웃이 필요해서 헤더를 마지막에 만들어 직접 mount합니다. `childs`의 인스턴스도 `onMount`를 받습니다.
- The starter template (coming with the AI prompt kit) uses this structure. / 스타터 템플릿이 이 구조를 따릅니다.
- ⚠️ Keep secrets out of the store; use HttpOnly cookies for sessions. Client routes are not access control. / 비밀값은 store에 두지 말고, 권한은 서버에서 검사하세요.
