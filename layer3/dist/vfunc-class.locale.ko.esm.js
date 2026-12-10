/*! vfunc-class (vfunc.js layer 3) v0.8.1 | Apache-2.0 | (c) 2026 vidkid | https://github.com/vidkid-indy/vfunc */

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
  toolbar: {
    add: "추가",
    remove: "삭제",
    save: "저장",
    refresh: "새로 고침",
    excelDownload: "엑셀 내려받기",
    excelUpload: "엑셀 올리기",
    confirm: "계속할까요?"
  },
  record: {
    save: "저장",
    cancel: "취소",
    required: "{label}은(는) 필수입니다.",
    failed: "저장하지 못했습니다. 다시 시도하세요."
  },
  errorForm: {
    title403: "이 화면을 열 권한이 없습니다.",
    message403: "필요하면 관리자에게 요청하세요.",
    title404: "화면을 찾을 수 없습니다.",
    message404: "주소를 확인하거나 처음 화면으로 가세요.",
    title500: "서버에서 오류가 났습니다.",
    message500: "잠시 뒤 다시 시도하세요.",
    title503: "지금은 서비스를 쓸 수 없습니다.",
    message503: "점검 중일 수 있습니다. 나중에 다시 시도하세요.",
    titleNetwork: "서버에 연결할 수 없습니다.",
    messageNetwork: "네트워크를 확인하고 다시 시도하세요.",
    reference: "추적 번호: {id}",
    home: "처음 화면",
    back: "이전",
    signIn: "다시 로그인"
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
