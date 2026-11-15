/*! vfunc-app (vfunc.js layer 3) v1.3.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */

// layer3/src/_internal/vf.js
import { default as default2 } from "../../layer1/dist/vfunc.esm.js";

// layer3/src/locales/ko.js
var ko_default = {
  app: {
    toggleMenu: "메뉴 열기·닫기",
    loadError: "이 화면을 열지 못했습니다.",
    loadErrorHint: "볼 수 있는 권한이 없거나 서버가 답하지 않았습니다. 다시 시도해 주세요.",
    retry: "다시 시도"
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
