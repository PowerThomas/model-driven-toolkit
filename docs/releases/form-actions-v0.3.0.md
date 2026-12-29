Form Actions can now filter choices and lookups. A business rule cannot do this.

**New rules, for On Load**

- **`filterOptionsWhen`** offers only some options of a choice when another column has one of the values, such as the subtypes of the chosen type.
- **`filterLookupBy`** offers only rows in a lookup with the same value as a column on the form.
- **`filterLookupWhen`** offers only rows with some values in a lookup, when a column on the form has one of the values.

A wrong column or value gives a message on the form that tells you what to change, and the lookup then works without the filter. A filter never changes a value. A choice that does not fit anymore stays visible until the user chooses another one.

**Skill for AI assistants.** The skill knows the new functions, and first looks at what the form designer can do.

## Install

Import `ModelDrivenToolkitFormActions_managed.zip` and follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md). Existing rules do not change.

Do you use Choice Buttons on the filtered column? Then also install Form Controls 0.1.1, so the options keep their color.

## Known limits

- The column of the lookup table cannot be a choices column (multi-select).
- Not tested in an app yet: lookups to more than one table, quick create forms, editable grids and the mobile app.
