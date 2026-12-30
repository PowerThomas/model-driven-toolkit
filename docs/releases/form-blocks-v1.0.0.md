Form Blocks is ready for production. The three blocks and their parameter are the same as in the preview.

- **Your blocks keep working.** From now on an update never changes the name of a block or what its parameter means. See [versions and support](https://github.com/PowerThomas/model-driven-toolkit#versions-and-support).
- **Fixed:** on a phone, a Message Bar with two lines in 1 row lost its bottom border.
- **Better for a screen reader:** on a narrow screen the Stepper only shows the name of the current step. A screen reader now still reads the names of all steps.

## Install or update

Import `ModelDrivenToolkitFormBlocks_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-blocks.md).

## Known limits

- A block cannot be on a quick create form. Power Apps does not allow it.
- The height of a block is fixed. Give a longer text more rows.
- In a side pane the Stepper stays empty, and a message with `until saved` stays after the first save.
- A block helps the user on the form. It does not protect data.
