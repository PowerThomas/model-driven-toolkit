The first preview of Command Actions: ready-made functions for buttons on a command bar. You fill in parameters and do not write code.

- **`openSideDialog`** and **`openCenterDialog`** open a custom page or generative page as a dialog. The page gets the record of the form, or the selected row of a view or subgrid.
- **Save, open, refresh.** The form is saved first. After closing, the form or view is refreshed, or the user goes to the list.
- **Clear messages.** A mistake in a parameter shows an error that tells you how to fix it. This includes a page that does not open, where Power Apps itself says nothing.

It replaces `PowerThomas.OpenPage` from PowerAppsCustomPagesLib. Two parameters are enough instead of 14. See [how to move](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/command-actions.md#move-from-powerappscustompageslib).

## Install

1. Import `ModelDrivenToolkitCommandActions_managed.zip`. It contains one script, `mdt_/commandactions.js`, and no tables.
2. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/command-actions.md).

The other modules of the toolkit are separate solutions. You do not need them for this.

## Known limits

- The page must be in the same app as the button.
- On a view or subgrid, the button needs a visibility formula. The guide explains it.
- Not tested in an app yet: subgrids, `list` after closing, and the mobile app.
- An answer from the page does not come back to the button. Save the result in Dataverse.
