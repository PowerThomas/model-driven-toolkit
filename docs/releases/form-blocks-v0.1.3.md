A fix for the Stepper in a side pane.

- **Stepper** could show the steps of another record, when a form opened in a side pane next to a record of the same table. It now only uses the form of its own record. In a side pane it stays empty, because the app does not give a block access to a form there.
- The example `Step 1`, `Step 2`, `Step 3` is gone. The form designer shows the real steps.

## Install

Import `ModelDrivenToolkitFormBlocks_managed.zip` over the older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-blocks.md).
