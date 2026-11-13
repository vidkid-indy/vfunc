// SPDX-License-Identifier: Apache-2.0
//
// The base of the list screens that act on the rows chosen with the check boxes (VSearchGridForm):
// the hook onGridSelect() calls follow(), which a screen uses to switch its buttons, and reload()
// loads the rows again and forgets the choice.

export class SelectGridForm extends vf.VSearchGridForm {
  onGridSelect() {
    this.follow();
  }

  /** The buttons follow what is chosen; a screen overrides this. */
  follow() {}

  chosen() {
    return this.grid ? this.grid.getSelection() : [];
  }

  async reload() {
    this.grid.clearSelection();
    await this.refreshGrid();
    this.follow();
  }
}
