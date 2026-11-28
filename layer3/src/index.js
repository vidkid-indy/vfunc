// SPDX-License-Identifier: Apache-2.0
//
// vfunc-class — layer 3 of vfunc.js: PascalCase classes on top of the engine and layer 2 (rule 17).
// Importing this module adds every class to the engine's `vf` object, read-only and without
// replacing existing members, so `vf.VClass` works in <script> pages and in ES modules alike
// (D-049). The list follows layer3/catalog.json; VGrid and VChart are in the data file (data.js).

import vf from './_internal/ui.js';
import { oldEngine } from './_internal/dev.js';
import en from './locales/en.js';
import { VClass } from './VClass.js';
import { VControl } from './VControl.js';
import { defineControl } from './defineControl.js';
import { VBox, VVBox, VHBox } from './containers/VBox.js';
import { VFrame } from './containers/VFrame.js';
import { VSplitter } from './containers/VSplitter.js';
import { VContainer } from './containers/VContainer.js';
import { VToolbar } from './containers/VToolbar.js';
import { VButton } from './controls/VButton.js';
import { VRating } from './controls/VRating.js';
import { VFileInput } from './controls/VFileInput.js';
import {
  VField, VInput, VTextarea, VSelect, VCheckbox, VRadioGroup, VSwitch, VSlider, VProgress,
  VNumberInput, VSearchInput, VPasswordInput, VChipsInput, VSelectButton, VMaskedInput,
  VDatePicker, VTimePicker, VDateRangePicker
} from './controls/input.js';
import {
  VButtonGroup, VBadge, VTag, VAvatar, VAlert, VCard, VDescriptions, VStatCard, VTimeline,
  VEmptyState, VSkeleton, VSpinner, VTooltip, VListView, VCarousel, VTable, VSparkline
} from './controls/display.js';
import { VBreadcrumb, VPagination, VTabs, VAccordion, VStepper, VSplitButton } from './controls/navigation.js';
import { VModal, VDrawer, VConfirm, VToast, VDropdown, VPopover } from './controls/overlay.js';
import { VTabBar, VHTabBar, VVTabBar } from './tabs/VTabBar.js';
import { VTab, VSideTab } from './tabs/VTab.js';
import { VLayoutForm, VSingleBodyForm } from './templates/VLayoutForm.js';
import { VSearchBodyForm, VMultiBodyForm } from './templates/VSearchBodyForm.js';
import { VDashboardForm } from './templates/VDashboardForm.js';
import { VTabFrameForm } from './templates/VTabFrameForm.js';
import { VSectionForm } from './templates/VSectionForm.js';
import { VRecordForm } from './templates/VRecordForm.js';
import { VErrorForm } from './templates/VErrorForm.js';
import { VNavTree } from './shell/VNavTree.js';
import { VApplication } from './shell/VApplication.js';

// The English messages are defaults of the engine's i18n, below the app's own (D-028).
vf.i18n.add('en', en, { defaults: true });

// The version of vfunc-class, apart from vf.version (the vfunc package, D-055). The build writes both
// constants; straight from the source there is no version to check.
/* global __VFUNC_CLASS_VERSION__, __VFUNC_CLASS_NEEDS__ */
Object.defineProperty(VClass, 'version', {
  value: typeof __VFUNC_CLASS_VERSION__ === 'string' ? __VFUNC_CLASS_VERSION__ : '0.0.0-dev',
  enumerable: false, writable: true, configurable: true // writable: a subclass may have its own
});
oldEngine(vf.version, typeof __VFUNC_CLASS_NEEDS__ === 'string' ? __VFUNC_CLASS_NEEDS__ : '');

// VControl.define: a wrapper of your own around a layer 2 function (data files use it too).
VControl.define = defineControl;

const members = {
  VClass, VControl, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer,
  VTabBar, VHTabBar, VVTabBar, VTab, VSideTab,
  VLayoutForm, VSingleBodyForm, VSearchBodyForm, VMultiBodyForm, VDashboardForm, VTabFrameForm, VSectionForm, VRecordForm, VErrorForm, VToolbar,
  VNavTree, VApplication,
  VButton, VRating, VFileInput,
  VField, VInput, VTextarea, VSelect, VCheckbox, VRadioGroup, VSwitch, VSlider, VProgress,
  VNumberInput, VSearchInput, VPasswordInput, VChipsInput, VSelectButton, VMaskedInput,
  VDatePicker, VTimePicker, VDateRangePicker,
  VButtonGroup, VBadge, VTag, VAvatar, VAlert, VCard, VDescriptions, VStatCard, VTimeline,
  VEmptyState, VSkeleton, VSpinner, VTooltip, VListView, VCarousel, VTable, VSparkline,
  VBreadcrumb, VPagination, VTabs, VAccordion, VStepper, VSplitButton,
  VModal, VDrawer, VConfirm, VToast, VDropdown, VPopover
};

const hasOwn = Object.prototype.hasOwnProperty;
for (const key in members) {
  if (!hasOwn.call(members, key) || hasOwn.call(vf, key)) continue; // an existing member is kept
  Object.defineProperty(vf, key, { value: members[key], enumerable: true, writable: false, configurable: false });
}

export {
  VClass, VControl, VBox, VVBox, VHBox, VFrame, VSplitter, VContainer,
  VTabBar, VHTabBar, VVTabBar, VTab, VSideTab,
  VLayoutForm, VSingleBodyForm, VSearchBodyForm, VMultiBodyForm, VDashboardForm, VTabFrameForm, VSectionForm, VRecordForm, VErrorForm, VToolbar,
  VNavTree, VApplication,
  VButton, VRating, VFileInput,
  VField, VInput, VTextarea, VSelect, VCheckbox, VRadioGroup, VSwitch, VSlider, VProgress,
  VNumberInput, VSearchInput, VPasswordInput, VChipsInput, VSelectButton, VMaskedInput,
  VDatePicker, VTimePicker, VDateRangePicker,
  VButtonGroup, VBadge, VTag, VAvatar, VAlert, VCard, VDescriptions, VStatCard, VTimeline,
  VEmptyState, VSkeleton, VSpinner, VTooltip, VListView, VCarousel, VTable, VSparkline,
  VBreadcrumb, VPagination, VTabs, VAccordion, VStepper, VSplitButton,
  VModal, VDrawer, VConfirm, VToast, VDropdown, VPopover
};
export default members;
