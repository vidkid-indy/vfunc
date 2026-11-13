// SPDX-License-Identifier: Apache-2.0
//
// vfEditorSun — the G-3 editor contract on SunEditor (MIT; D-051). The vendor is not bundled (rule
// 23): load suneditor 2.47.x (dist/suneditor.min.js → global SUNEDITOR, dist/css/suneditor.min.css)
// or pass the library as `lib`. The value is HTML written by the user: never put it in a page
// without cleaning it on the server (rule 20). No IE11 (SunEditor 2 does not support it).
// Spec reference: pilot thirdparty/VSunEditor.js (rewritten: no script loading from the component,
// the vendor DOM stays in a data-vf-keep host, setValue from code fires no event).

import vf from '../../src/_internal/vf.js';
import { stateOf, instance } from '../../src/_internal/instance.js';
import { emit } from '../../src/_internal/common.js';
import { vendorLib, hostMarkup, hostOf, register } from '../../src/_internal/adapter.js';

/** The toolbar of the pilot (a list of groups, as SunEditor takes it); `buttons` replaces it. */
const BUTTONS = [
  ['undo', 'redo'],
  ['fontSize', 'formatBlock'],
  ['paragraphStyle', 'blockquote'],
  ['bold', 'underline', 'italic', 'strike', 'subscript', 'superscript'],
  ['fontColor', 'hiliteColor', 'textStyle'],
  ['removeFormat'],
  ['outdent', 'indent'],
  ['align', 'horizontalRule', 'list', 'lineHeight'],
  ['table', 'link', 'image'],
  ['fullScreen', 'showBlocks', 'codeView']
];

function px(height) {
  return typeof height === 'number' ? height + 'px' : (height || '300px');
}

/**
 * An HTML editor on SunEditor.
 * `options` is merged over the adapter's SunEditor options as is (it can change the toolbar).
 */
export function vfEditorSun(props) {
  const p = props || {};
  let editor = null;
  let quiet = false; // true while the value is set from code: that is not a change
  const state = stateOf(p, 'editor-sun', { value: p.value == null ? '' : String(p.value), readonly: !!p.readonly, instance: null });
  delete state.lib;
  delete state.options;
  delete state.buttons;

  function silently(fn) {
    quiet = true;
    try { fn(); } finally { quiet = false; }
  }

  return instance({
    state: state,
    render: function (s) { return hostMarkup(s, 'vf-editor-sun'); },
    methods: {
      getValue: function () { return editor ? editor.getContents() : this.state.value; },
      // The text without the tags, and whether anything is written: a picture, a table or a rule counts as written.
      getText: function () { return editor && typeof editor.getText === 'function' ? editor.getText() : String(this.state.value).replace(/<[^>]*>/g, ''); },
      isEmpty: function () { return this.getText().replace(/\s+/g, '') === '' && !/<(img|table|hr|iframe|video)\b/i.test(this.getValue()); },
      setValue: function (html) {
        this.state.value = html == null ? '' : String(html);
        if (editor) silently(function () { editor.setContents(state.value); });
      },
      focus: function () { if (editor && editor.core && typeof editor.core.focus === 'function') editor.core.focus(); },
      setReadonly: function (readonly) {
        this.state.readonly = !!readonly;
        if (editor) editor.readOnly(!!readonly);
      }
    },
    onMount: function (self) {
      const Lib = vendorLib(p, 'SUNEDITOR', 'vfEditorSun');
      const host = hostOf(self);
      host.setAttribute('role', 'group');
      host.setAttribute('aria-label', self.state.label || vf.t('editor.label'));
      const area = document.createElement('textarea');
      host.appendChild(area);
      const options = {
        value: self.state.value,
        width: '100%',
        height: px(self.state.height),
        placeholder: self.state.placeholder,
        buttonList: p.buttons || BUTTONS
      };
      const given = p.options || {};
      for (const key in given) if (Object.prototype.hasOwnProperty.call(given, key)) options[key] = given[key];
      editor = Lib.create(area, options);
      self.state.instance = editor;
      if (self.state.readonly) editor.readOnly(true);
      editor.onChange = function (contents) {
        if (quiet) return;
        self.state.value = contents;
        emit(p.onChange, self, null, { value: contents });
      };
    },
    onDestroy: function (self) {
      if (editor) editor.destroy();
      editor = null;
      self.state.instance = null;
    }
  });
}

register({ vfEditorSun: vfEditorSun });

export default vfEditorSun;
