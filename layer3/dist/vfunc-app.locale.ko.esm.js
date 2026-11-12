/*! vfunc-app (vfunc.js layer 3) v1.2.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */

// layer3/src/_internal/vf.js
import { default as default2 } from "../../layer1/dist/vfunc.esm.js";

// layer3/src/locales/ko.js
var ko_default = {
  app: {
    toggleMenu: "메뉴 열기·닫기"
  },
  nav: {
    label: "주 메뉴"
  },
  layoutForm: {
    search: "검색",
    reset: "초기화"
  },
  splitter: {
    label: "크기 조절"
  }
};

// layer3/src/locale.ko.js
default2.i18n.add("ko", ko_default, { defaults: true });
var locale_ko_default = ko_default;
export {
  locale_ko_default as default
};
//# sourceMappingURL=vfunc-app.locale.ko.esm.js.map
