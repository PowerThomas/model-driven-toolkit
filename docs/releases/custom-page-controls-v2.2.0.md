**Page Dialog** can now create a record with columns that are already filled in, also in a quick create form.

- **Quick create form:** a new choice for `PageType`. The user makes a record in the short form, without leaving the page.
- **`DefaultValues`:** one column on every line, such as `contoso_type = 100000001 // Corporate`. It works for text, choices, yes/no, numbers, dates and lookups, in a table form and a quick create form. A mistake in a column or value gives a clear `ErrorMessage` that tells how to fix it.
- **`ParentTableName` and `ParentRecordId`:** the new record gets the lookup to this record, and the columns that are mapped in the relationship.
- **`TabName`:** a table form opens on this tab.
- **`SavedRecordIds`:** all new records, because a user can save more than one in a quick create form.

**Side Pane Manager** now changes `Title` and `PaneWidth` when it reuses a pane. Before, you needed a second request with `Operation` = Update.

The other controls work the same as before. The names of all properties are the same.

## Install

Import `ModelDrivenToolkitCustomPageControls_managed.zip`. Then open each custom page that uses the controls and choose **Update**. Change something small and save before you publish. See [Fill in a new record](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md#fill-in-a-new-record).

## Known limits

- Quick create only works for a table that allows it. The table and its quick create form must be in the app.
- Microsoft does not support calling the quick create form from a PCF control on a custom page. If it is not available, the request fails and nothing opens.
- A column in `DefaultValues` must be on the form. The form skips other columns, without a message.
- A wrong `TabName` gives no error. The form then opens on its first tab.
