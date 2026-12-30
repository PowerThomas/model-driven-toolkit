Form Actions is ready for production. The eleven functions are the same as in the preview.

- **Your rules keep working.** From now on an update never changes the name of a function, its parameters or what it does. See [versions and support](https://github.com/PowerThomas/model-driven-toolkit#versions-and-support).
- **Changed: `showTabWhen` checks its place.** It belongs on **On Load** of the form, like all other rules. On another event it now shows a yellow message that tells you to move it. Before, it started again after every change. Rules on **On Load** do not change.

## Install or update

Import `ModelDrivenToolkitFormActions_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md).

## Known limits

- The column of the lookup table cannot be a choices column (multi-select).
- A rule that looks at a column the user may not read, works as if that column is empty.
- The rules only work on a form, not when a user edits a row in a grid or subgrid.
- Form Actions help the user on the form. They do not protect data.
