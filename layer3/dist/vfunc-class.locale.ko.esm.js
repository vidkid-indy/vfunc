/*! vfunc-class (vfunc.js layer 3) v0.8.0 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */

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
  fileInput: {
    choose: "파일 선택",
    chooseMany: "파일 선택",
    empty: "선택한 파일이 없습니다. 여기에 끌어다 놓을 수도 있습니다.",
    remove: "{name} 빼기",
    type: "{name}은(는) 여기서 쓸 수 없는 종류의 파일입니다.",
    size: "{name}이(가) 너무 큽니다(최대 {max}).",
    count: "최대 {max}개까지 고를 수 있습니다."
  },
  nav: {
    label: "주 메뉴"
  },
  layoutForm: {
    search: "검색",
    reset: "초기화"
  },
  sectionForm: {
    loading: "불러오는 중",
    error: "이 부분을 불러오지 못했습니다.",
    retry: "다시 시도"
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
//# sourceMappingURL=vfunc-class.locale.ko.esm.js.map
