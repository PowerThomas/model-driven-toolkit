Form Actions now let you choose the moment. A business rule has no trigger, so you have to put every exception in its condition. An action runs only at the event you choose: when a column changes, when the user saves, or on a new record.

**New actions, for On Change, On Save or On Load**

- **`setValue`** and **`setValueWhen`** fill in a column, also with today, now or the current user.
- **`clearValue`** and **`clearValueWhen`** empty a column.

**New rules, for On Load**

- **`showSectionWhen`** shows a section when a column has one of the values.
- **`lockFieldWhen`** makes a field read-only. Is the column on the form more than once? You can lock only one of the fields.
- **`lockSectionWhen`** makes all fields of a section read-only.

**Skill for AI assistants.** The skill now helps to choose between a business rule, a Form Action and logic on the server.

## Install

Import `ModelDrivenToolkitFormActions_managed.zip` and follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md). Upgrading from 0.1.0? Your rules with `showTabWhen` do not change.

## Good to know

- Form Actions run in the browser of the user. They do not run for an import, a flow or another app.
- On Load only fills in or empties a column on a new record. Otherwise opening an existing record would change it.
- Not tested in an app yet: quick create forms, editable grids and the mobile app.
