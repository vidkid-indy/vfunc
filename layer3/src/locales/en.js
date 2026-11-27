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
  splitter: {
    label: 'Resize'
  }
};
