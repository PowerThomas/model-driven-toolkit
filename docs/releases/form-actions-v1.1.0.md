New: check what the user fills in, save drafts, follow the stage of a process, and fill in values from a chosen row. Your existing rules stay the same.

- **`checkFormat`:** shows an error at the field and stops saving until the text is right.
- **Ready-made formats:** `iban` and `nl-bsn` with their check digits, and `bic`, `vat`, `email`, `phone`, `url`, `digits`, `nl-postcode`, `nl-kvk`, `uk-postcode` and `us-zip`.
- **One way of saving:** an IBAN typed with spaces is saved as `NL91ABNA0417164300`. `bic`, `vat`, `nl-bsn`, `nl-postcode` and `uk-postcode` also have one way of writing.
- **Your own pattern:** `INV-####`, or `P#### or Q######`. `#` is a digit, `@` is a letter and `*` is a letter or digit.
- **Regex:** `regex: [A-F][0-9]{3,}`, for when a pattern is not enough. A mistake in it can never make the browser hang.
- **`requireYes`:** the user can only save when a yes/no column is yes.
- **`checkTotal`:** the user can only save when some number columns together are the same as the total.
- **`allowDraftWhen`:** a draft does not have to be complete. Required columns, `requireYes` and `checkTotal` wait until the record is no draft anymore.
- **`copyFromLookup`:** fills in a column with a value of the row that the user chose in a lookup, such as the number of an employee.
- **Dates from another column:** `contoso_startdate + 12 months - 1 day`.
- **`filled` and `empty`:** every rule with a condition can also look if a column is filled in. This works for every type of column.
- **`process stage`:** every rule with a condition can also follow the stage of the business process flow.
- **Your own message:** in more than one language if you want.

A wrong value that was saved before does not stop the user. The check starts when somebody changes it.

## Install or update

Import `ModelDrivenToolkitFormActions_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md#check-the-format-of-a-text).

## Known limits

- The ready-made messages are in English. Fill in your own message for another language.
- A regex can have the common signs only. The [reference](https://github.com/PowerThomas/model-driven-toolkit/blob/main/skills/model-driven-toolkit/references/form-actions.md#checkformat) lists them.
- A stage is an ID, because its name is different in every language. Fill in the name once, and a message shows the ID.
- `requireYes` and `checkTotal` do not check a column without a visible field.
- It checks how a value looks, not if the account, number or address exists.
- The rules only work on a form, not when a user edits a row in a grid or subgrid.
- Form Actions help the user on the form. They do not protect data.
