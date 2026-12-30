A small update of Form Actions.

- **Fixed:** `filterOptionsWhen` made an option visible that the maker had hidden, after the filter stopped. The option now stays hidden.
- **Fixed:** an action filled in a column that the user may not change because of column security. The user could then not save the record. The action now skips the column and shows a message.
- **Tested:** column security, a lookup to more than one table, such as Customer, a quick create form, and the mobile app on an iPhone.

## Install

Import `ModelDrivenToolkitFormActions_managed.zip`. Existing rules do not change. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md).

## Known limits

- The column of the lookup table cannot be a choices column (multi-select).
- A rule that looks at a column the user may not read, works as if that column is empty.
- The rules only work on a form, not when a user edits a row in a grid or subgrid.
