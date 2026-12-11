// SPDX-License-Identifier: Apache-2.0
// The single entry point for vfunc. Every module imports `vf` from here.
// Like the other samples, it uses the repository's dist/ files by relative path; the site build copies
// this folder to the same place beside layer1/ and layer2/, so the paths hold there too.
import vf from '../../../layer1/dist/vfunc.esm.js';
import '../../../layer2/dist/vfunc-ui.esm.js'; // adds the vs* / vf* components to `vf`
import '../../../layer2/dist/vfunc-ui.locale.ko.esm.js'; // Korean texts of the components themselves

// Development checks on demand: ?vfdebug=1 makes unsafe interpolation throw.
if (new URLSearchParams(location.search).get('vfdebug') === '1') vf.config({ strict: true, strictRender: true });

export default vf;
