// SPDX-License-Identifier: Apache-2.0
//
// Built-in English messages of layer 3: `<class>.<key>`. Every key here must exist in ko.js too
// (layer3/test/messages.test.js).

export default {
  app: {
    toggleMenu: 'Toggle menu',
    loadError: 'This screen could not be opened.',
    loadErrorHint: 'You may not be allowed to see it, or the server did not answer. Try again.',
    retry: 'Try again'
  },
  fileInput: {
    choose: 'Choose a file',
    chooseMany: 'Choose files',
    empty: 'No file chosen. You can drop one here.',
    remove: 'Remove {name}',
    type: '{name} is not a kind of file that is allowed here.',
    size: '{name} is too big (at most {max}).',
    count: 'You can choose {max} at most.'
  },
  nav: {
    label: 'Main menu'
  },
  layoutForm: {
    search: 'Search',
    reset: 'Reset'
  },
  sectionForm: {
    loading: 'Loading',
    error: 'This section could not be loaded.',
    retry: 'Try again'
  },
  toolbar: {
    add: 'Add',
    remove: 'Delete',
    save: 'Save',
    refresh: 'Refresh',
    excelDownload: 'Download Excel',
    excelUpload: 'Upload Excel',
    confirm: 'Do you want to go on?'
  },
  record: {
    save: 'Save',
    cancel: 'Cancel',
    required: '{label} is required.',
    failed: 'It could not be saved. Try again.'
  },
  errorForm: {
    title403: 'You may not open this screen.',
    message403: 'Ask an administrator if you need it.',
    title404: 'The screen was not found.',
    message404: 'Check the address, or go to the first screen.',
    title500: 'Something went wrong on the server.',
    message500: 'Try again in a moment.',
    title503: 'The service is not available now.',
    message503: 'It may be under maintenance. Try again later.',
    titleNetwork: 'The server could not be reached.',
    messageNetwork: 'Check your network and try again.',
    reference: 'Reference: {id}',
    home: 'First screen',
    back: 'Back',
    signIn: 'Sign in again'
  },
  splitter: {
    label: 'Resize'
  }
};
