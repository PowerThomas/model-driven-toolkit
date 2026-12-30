**Record Picker** can now offer only some records.

- **`Filter`:** one condition on every line, such as `statecode = 0 // Active`. You can use `=`, `<>`, `>`, `>=`, `<`, `<=`, `contains`, `starts with`, `is empty` and `is not empty`, and dates such as `today - 30`. It works for one or more tables, with their own conditions. A mistake in a column or value gives a clear `ErrorMessage` that tells how to fix it.
- **`SearchText`:** the window opens with this text in the search box.
- **`HideRecentRecords`:** hides the records that the user opened last. A filter always hides them.

The other controls did not change. Pages that you already have keep working in the same way.

## Install

Import `ModelDrivenToolkitCustomPageControls_managed.zip`. Then open each custom page that uses the controls and choose **Update**. Change something small and save before you publish. See [Offer only some records](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md#offer-only-some-records).

## Known limits

- A record must fit every line of the filter. Use a view when you need "or" between different columns.
- Microsoft does not support calling the lookup window with a filter from a PCF control. If it is not available, the request fails and nothing opens.
