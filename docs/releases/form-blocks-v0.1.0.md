The first preview of Form Blocks: ready-made blocks for a model-driven form. You fill in one parameter. No JavaScript, no column, and no web resource to maintain.

- **Message Bar.** Info, success, warning or error, with a title, a body and links.
- **Empty State.** An icon with a text, in the place of something that is not there yet.
- **Stepper.** Shows the options of a choice column as steps and marks the current one. It follows every change.

Add `until saved` to a Message Bar or Empty State, and it is gone as soon as the record is saved. Handy above a subgrid that is not there yet. Both can have more than one language.

The blocks have the design, icons and names of Fluent 2, and the color and font of your custom theme.

## Install

1. Import `ModelDrivenToolkitFormBlocks_managed.zip`. It contains three HTML web resources and no tables.
2. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-blocks.md).

The other modules of the toolkit are separate solutions. You do not need them for this.

## Known limits

- The height of a block is fixed. A long text needs more rows.
- The shade of the theme color can be a little different from the app.
- Not tested in an app yet: a second language, quick create forms and the mobile app.
