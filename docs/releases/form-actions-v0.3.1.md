A small update of Form Actions.

- **Fixed:** `filterOptionsWhen` made an option visible that the maker had hidden, after the filter stopped. The option now stays hidden.
- **Tested:** a lookup to more than one table, such as Customer, a quick create form, and the mobile app on an iPhone.

## Install

Import `ModelDrivenToolkitFormActions_managed.zip`. Existing rules do not change. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md).

## Known limits

- The column of the lookup table cannot be a choices column (multi-select).
- Not tested in an app yet: editable grids.
