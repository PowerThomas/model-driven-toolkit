New: check the format of a text, without a script or regex. Your existing rules stay the same.

- **`checkFormat`:** shows an error at the field and stops saving until the text is right.
- **Ready-made formats:** `iban` and `nl-bsn` with their check digits, and `bic`, `vat`, `email`, `phone`, `url`, `digits`, `nl-postcode`, `nl-kvk`, `uk-postcode` and `us-zip`.
- **Your own pattern:** `INV-####`, or `P#### or Q######`. `#` is a digit, `@` is a letter and `*` is a letter or digit.
- **Your own message:** in more than one language if you want.

A wrong value that was saved before does not stop the user. The check starts when somebody changes it.

## Install or update

Import `ModelDrivenToolkitFormActions_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md#check-the-format-of-a-text).

## Known limits

- The ready-made messages are in English. Fill in your own message for another language.
- It checks how a value looks, not if the account, number or address exists.
- The rules only work on a form, not when a user edits a row in a grid or subgrid.
- Form Actions help the user on the form. They do not protect data.
