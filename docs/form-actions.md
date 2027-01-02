# Form Actions

Form Actions are ready-made JavaScript functions for model-driven forms. You choose a function in an event handler and fill in the parameters. You do not write code.

An update never changes what your existing rules do. Do you miss something? Tell us in the [roadmap](https://github.com/PowerThomas/model-driven-toolkit/issues/35).

There are two kinds.

**Rules that are always right.** You put them on **On Load** of the form. They follow every change by themselves.

| Function | What it does |
| --- | --- |
| [`showTabWhen`](../skills/model-driven-toolkit/references/form-actions.md#showtabwhen) | Shows a tab when a column has one of the values |
| [`showSectionWhen`](../skills/model-driven-toolkit/references/form-actions.md#showsectionwhen) | Shows a section when a column has one of the values |
| [`lockFieldWhen`](../skills/model-driven-toolkit/references/form-actions.md#lockfieldwhen) | Makes a field read-only when a column has one of the values |
| [`lockSectionWhen`](../skills/model-driven-toolkit/references/form-actions.md#locksectionwhen) | Makes all fields of a section read-only when a column has one of the values |
| [`filterOptionsWhen`](../skills/model-driven-toolkit/references/form-actions.md#filteroptionswhen) | Offers only some options of a choice when another column has one of the values |
| [`filterLookupBy`](../skills/model-driven-toolkit/references/form-actions.md#filterlookupby) | Offers only rows in a lookup with the same value as a column on the form |
| [`filterLookupWhen`](../skills/model-driven-toolkit/references/form-actions.md#filterlookupwhen) | Offers only rows with some values in a lookup when a column has one of the values |
| [`checkFormat`](../skills/model-driven-toolkit/references/form-actions.md#checkformat) | Shows an error and stops saving when a text does not have the right format, such as an IBAN |
| [`requireYes`](../skills/model-driven-toolkit/references/form-actions.md#requireyes) | Stops saving until a yes/no column is yes |
| [`checkTotal`](../skills/model-driven-toolkit/references/form-actions.md#checktotal) | Stops saving until some number columns together are the same as the total |
| [`allowDraftWhen`](../skills/model-driven-toolkit/references/form-actions.md#allowdraftwhen) | Lets the user save a record that is not complete, when a column has one of the values |

**Actions at one moment.** You choose the trigger: **On Change** of a column, **On Save**, or **On Load** for a new record.

| Function | What it does |
| --- | --- |
| [`setValue`](../skills/model-driven-toolkit/references/form-actions.md#setvalue) | Fills in a column |
| [`setValueWhen`](../skills/model-driven-toolkit/references/form-actions.md#setvaluewhen) | Fills in a column, only when another column has one of the values |
| [`copyFromLookup`](../skills/model-driven-toolkit/references/form-actions.md#copyfromlookup) | Fills in a column with a value of the row that the user chose in a lookup |
| [`clearValue`](../skills/model-driven-toolkit/references/form-actions.md#clearvalue) | Empties one or more columns |
| [`clearValueWhen`](../skills/model-driven-toolkit/references/form-actions.md#clearvaluewhen) | Empties a column, only when another column has one of the values |

The [reference](../skills/model-driven-toolkit/references/form-actions.md) has every parameter with examples.

## Business rule, Form Action or something else?

First decide **where** the logic must apply.

| It must apply | Use |
| --- | --- |
| Always, also for an import, a flow or another app | Logic on the server: a [business rule](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-create-business-rule) with the scope **Entity**, a real-time workflow, a plug-in or, when it may happen a moment later, a Power Automate flow |
| Only for the user on the form | A business rule or a Form Action, see below |

A Form Action runs in the browser of the user. It helps the user, but it does not protect your data.

For logic on the form:

| You want to | Business rule | Form Action |
| --- | --- | --- |
| Show, hide or lock a column, or make it required, based on its current values | **Yes** | Not needed, and there is no Form Action to make a column required |
| Use several conditions together, or a formula | **Yes** | No, one condition per rule |
| Show an error and stop saving, based on a comparison | **Yes** | No |
| Check the format of a text, such as an IBAN or a project code | No | **Yes** |
| Save only when a yes/no column is yes, or when numbers add up, with a message in the language of the user | Yes, but the error is already there while the user fills in the form | **Yes**, the error comes when saving |
| Make all required columns optional for a draft | No, one action per column | **Yes** |
| Follow the stage of the business process flow | No | **Yes** |
| Show or hide a tab or a section | No | **Yes** |
| Lock a whole section in one rule | No, one action per column | **Yes** |
| Lock one field, when the same column is on the form more than once | No | **Yes** |
| Use a choices column (multi-select) in the condition | No | **Yes** |
| Offer fewer options of a choice, or fewer rows in a lookup | No | **Yes** |
| Do something only when the user changes a column | No, it also runs when the form opens | **Yes**, On Change |
| Do something when the user saves | No | **Yes**, On Save |
| Fill in today, now or the current user | No | **Yes** |
| Fill in a date, such as 12 months after the start date | Only with a number of days | **Yes** |
| Fill in a value of the row that the user chose in a lookup | No | **Yes** |

A business rule has no trigger. It runs when the form opens and after a change, so you have to put every exception in the condition. Does your rule need more and more conditions to stop it from running? Then use a Form Action with the right event.

Do you want to do several things at the same moment? Add several event handlers below each other. Each one does one thing, and you can read, change and switch it off on its own.

## Install

1. Download `ModelDrivenToolkitFormActions_managed.zip` from the newest **Form Actions** release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
2. Import it in Power Apps under **Solutions**. It adds one script, `mdt_/formactions.js`.

You do not need the controls of the toolkit for this.

## Show a tab when a choice has a value

The example shows the tab Financial when the type is Corporate or Government.

1. Open the form in the form designer.
2. Select the tab and note its **Name**, for example `tab_financial`. This is not the label.
3. Check that the column is on the form. It may be hidden.
4. Select the form itself, open **Events** and add an event handler to **On Load**.
5. Choose `mdt_/formactions.js` as the library. If it is not in the list, select **Add library** first.
6. Enter the function: `ModelDrivenToolkit.FormActions.showTabWhen`
7. Select **Pass execution context as first parameter**.
8. Enter the parameters:

   ```text
   "tab_financial", "contoso_type", "100000001 // Corporate", "100000002 // Government"
   ```

9. Select **Done**.
10. Under **On Load**, open **Table Column Dependencies** and check the column of the rule, here **Type**. This locks the column, so nobody removes it from the form by accident.
11. Select **Save and publish**.

![The event handler in the form designer](images/form-actions-event-handler.png)

One event handler is enough. The rule also runs when the column changes, after saving and after a refresh. The other rules for **On Load** work in the same way.

To change the rule later, open the same event handler and change the parameters. Does the rule use another column now? Then also update **Table Column Dependencies**.

## Do something when a column changes

The example fills in the end date when the user chooses the phase Completed.

1. Open the form in the form designer and select the column that must start the action, here **Phase**.
2. Open **Events** and add an event handler to **On Change**.
3. Choose `mdt_/formactions.js` as the library.
4. Enter the function: `ModelDrivenToolkit.FormActions.setValueWhen`
5. Select **Pass execution context as first parameter**.
6. Enter the parameters: the column to fill in, the value, and the condition.

   ```text
   "contoso_enddate", "today", "contoso_phase", "100000003 // Completed"
   ```

7. Select **Done**, then **Save and publish**.

Must it happen when the user saves? Add the same event handler to **On Save** of the form.

Must it happen when a user starts a new record? Add it to **On Load** of the form. On Load does nothing on an existing record. Otherwise only opening a record would already change it.

## Fill in a value of the chosen row

The user chooses an employee, and the employee number is filled in. First decide what you need:

| You want to | Use |
| --- | --- |
| Only show the value, always the newest one | A quick view form, or a [formula column](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/formula-columns) |
| Keep the value of that moment, or let the user change it | `copyFromLookup` |

Add the event handler to **On Change** of the lookup. Fill in the lookup, the column in the table of the lookup, and the column on the form to fill in:

```text
"contoso_employee", "contoso_number", "contoso_employeenumber"
```

- Both columns must have the same type. A choice must have the same numbers in both tables.
- When the user empties the lookup, the column becomes empty too.
- Is a new record opened from an employee? Then the lookup is already filled in. Add the same event handler to **On Load**.
- The value comes from the server, so it is there a moment later. It does not work on **On Save**.

## Calculate a date

With `setValue`, a date can start at another date column of the form. This sets the end date of a contract of 12 months. Add it to **On Change** of the start date:

```text
"contoso_enddate", "contoso_startdate + 12 months - 1 day"
```

Use `days`, `weeks`, `months` and `years`. They also work with `today` and `now`. One month after 31 January is the last day of February.

- An empty start date fills in nothing. Must the end date become empty too? Add `clearValueWhen` with `"contoso_enddate", "contoso_startdate", "empty"`.
- The user can change the end date. Must it always be right? Then use a [formula column](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/formula-columns).

## Filter a choice or a lookup

First look at what the form designer can do. In the [properties of a lookup](https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/form-designer-add-configure-lookup) you choose the view, and you can filter by a related row, such as contacts of the chosen account. Use a Form Action for the rest. All of these go on **On Load** of the form.

**Fewer options.** Offer only Laptop and Phone when the category is Hardware, with `filterOptionsWhen`. Add one event handler for every category:

```text
"contoso_subtype", "100000000, 100000001 // Laptop, Phone", "contoso_category", "100000000 // Hardware"
```

**The same value.** Offer only contacts with the same role as on the form, with `filterLookupBy`. The second value is a column of the contact, the third one is a column on the form:

```text
"contoso_contact", "contoso_role", "contoso_role"
```

**Other values.** Offer only lawyers and notaries when the type is Contract, with `filterLookupWhen`:

```text
"contoso_contact", "contoso_role", "100000001, 100000002 // Lawyer, Notary", "contoso_type", "100000001 // Contract"
```

A filter never changes a value. A choice that does not fit anymore stays visible, so the user sees what is saved. Must the field become empty when the user chooses another category? Add `clearValue` to **On Change** of the category.

## Check the format of a text

The user types an IBAN with a mistake. With `checkFormat`, the field shows an error and the record does not save until it is right. Put it on **On Load** of the form. It follows changes by itself.

**A ready-made format.** Fill in the column and the format:

```text
"contoso_iban", "iban"
```

| Format | Accepts |
| --- | --- |
| `iban` | An IBAN with the right check digits, with or without spaces |
| `bic` | 8 or 11 letters and digits |
| `vat` | The letters of a country and 2 to 12 letters or digits |
| `email` | One email address |
| `phone` | 7 to 15 digits, with `+`, spaces, brackets, points or dashes |
| `url` | An address that starts with `http://` or `https://` |
| `digits` | Only digits |
| `nl-postcode`, `uk-postcode`, `us-zip` | A postal code of that country |
| `nl-kvk` | 8 digits |
| `nl-bsn` | A Dutch citizen service number with the right check digit |

**One way of saving.** The user may type `nl91 abna 0417 1643 00`. When it is right, the field changes it to `NL91ABNA0417164300`, and that is saved. So every IBAN looks the same for searching, finding duplicates and payment files.

| Format | Typed | Saved |
| --- | --- | --- |
| `iban` | `nl91 abna 0417 1643 00` | `NL91ABNA0417164300` |
| `bic` | `abna nl 2a` | `ABNANL2A` |
| `vat` | `BE 0123.456.789` | `BE0123456789` |
| `nl-bsn` | `111 222 333` | `111222333` |
| `nl-postcode` | `1234ab` | `1234 AB` |
| `uk-postcode` | `sw1a1aa` | `SW1A 1AA` |

Other formats, your own pattern and a regex never change the text. Values that were saved before stay as they are until somebody changes them. An import or a flow does not use the form, so it must deliver the right way of writing itself.

**Your own pattern.** `#` is a digit, `@` is a letter, `*` is a letter or digit. Every other sign is itself. Write ` or ` between two patterns:

```text
"contoso_projectcode", "P#### or Q######"
```

**A regex.** Only when a pattern is not enough. Start with `regex:`, and write `[0-9]` for a digit. The whole text must fit:

```text
"contoso_reference", "regex: [A-F][0-9]{3,}", "Use a reference such as A123"
```

The toolkit reads the regex itself, with the common signs only. So a mistake in the regex can never make the browser hang. The [reference](../skills/model-driven-toolkit/references/form-actions.md#checkformat) tells which signs you can use. An AI assistant can write one for you.

**Your own message.** Without a third value, the user gets a message in English. Fill in your own text, with other languages at the end:

```text
"contoso_projectcode", "P####", "Use a code such as P1234 [1043] Gebruik een code zoals P1234"
```

![An error below a field with a wrong IBAN](images/form-actions-check-format.png)

- An empty field is fine. Make the column required when it must have a value.
- A wrong value that was saved before does not stop the user. The check starts when somebody changes it.
- Is it about an email address or a website? First look at the **Format** of the column in Dataverse. It also makes the value a link.
- It checks how the value looks, not if the account or address exists. It also does not check an import, a flow or another app.

## Check a record when the user saves

These rules show an error at the field when the user saves, and not before. Put them on **On Load** of the form.

**It must be yes.** Power Apps sees No as an answer, so a required yes/no column never stops the user. `requireYes` does:

```text
"contoso_agreed", "Agree to the terms first [1043] Ga eerst akkoord met de voorwaarden"
```

**Numbers must add up.** Fill in the column with the total, and the columns that must be the same together:

```text
"contoso_hours", "contoso_monday, contoso_tuesday, contoso_wednesday", "There is a difference of {difference} hours"
```

Do you only want to show the sum? Then use a [formula column](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/formula-columns).

**Not complete yet.** With `allowDraftWhen`, the user can save a draft without the required columns. `requireYes` and `checkTotal` also wait. With another value, everything is required again:

```text
"contoso_phase", "100000000 // Draft"
```

![Errors at a yes/no column and at a total](images/form-actions-save-checks.png)

- The form goes to the first error, also when the field is on another tab.
- A column without a visible field is not checked. Otherwise the user could not solve the error. Power Apps does the same with a required column.
- Autosave waits while something is wrong, and shows no error.
- Moving to another stage of the process also saves the record, so these rules also check then.
- They only work on the form. Must it always be right, also for an import or a flow? Then also check it on the server.

## Look at a column that is filled in or empty

Every rule with a condition can also look if a column is filled in. This works for every type of column. This example shows a section when the user has chosen a contract:

```text
"sec_contract", "contoso_contract", "filled"
```

Use `"empty"` for the opposite. For a yes/no column, No is also an answer, so it is then filled in.

## Use the stage of the process

In every rule with a condition, you can write `process stage` in the place of the column. This example locks the amount in the stage Approve:

```text
"contoso_amount", "process stage", "6f1c2d3e-0000-4000-8000-000000000001 // Approve"
```

The value is the **ID** of the stage. A stage has no logical name, and its name is different in every language. So only the ID counts, and the name is a note.

How to find the ID:

1. Fill in the name of the stage first: `"contoso_amount", "process stage", "Approve"`. Use the language that you see in the app.
2. Save, publish, and open a record where the process has started.
3. A yellow message shows the ID, with the name as a note. Copy it to the event handler.

![A yellow message with the ID of the stage](images/form-actions-stage-id.png)

- The rule follows the process when the user moves to another stage, or back.
- A record without a process is in no stage. The rule then works as if the column is empty.
- The ID stays the same when you move the process to another environment with a solution.
- Is there more than one process? Put the stages of all processes in the same rule.

## Lock one of several fields

A column can be on the form more than once, for example in two sections and in the header. The value is always the same everywhere, but you can lock one of the fields:

| Parameter | What it locks |
| --- | --- |
| `"contoso_address"` | All fields of the column |
| `"sec_delivery/contoso_address"` | Only the field in the section `sec_delivery` |
| `"header/contoso_address"` | Only the field in the header |

## How to write the parameters

- Put every value in straight quotes, `"` and not `“`.
- Put a comma between the values.
- For a choice, enter its number. You find it in the properties of the choice.
- For yes/no, use `"1 // Yes"` and `"0 // No"`.
- For a date, use `"today"`, `"today + 14"`, `"now"`, a date such as `"2027-01-31"`, or another date column: `"contoso_startdate + 12 months"`.
- For a column that is not a choice, use `"filled"` or `"empty"` in a condition.
- For the current user, use `"me"`.

The [list of values](../skills/model-driven-toolkit/references/form-actions.md#values) has every type of column.

### Notes

Everything after a space and `//` is a note. Notes are optional: `"100000001"` and `"100000001 // Corporate"` do exactly the same. They work in every parameter:

```text
"tab_financial // Financial", "contoso_type // Type", "100000001 // Corporate"
```

- We advise a note with the label for every choice. A number alone tells the next maker nothing.
- Write notes in one language, the base language of the environment. Users never see them.
- When you rename a choice, the rule keeps working. Update the note, so it does not confuse the next maker.

## Good to know

- **Only on the form.** A grid or subgrid that users edit in the row does not use the rules of the form.
- **It is not security.** A hidden tab or a locked field only works on this form. Use security roles or column security to protect data.
- **Column security.** Does a rule fill in or empty a column that the user may not change? Then it skips that column and shows a yellow message, so the user can still save the record. Give the Update or Create permission in the column security profile, or fill in the column on the server. A rule that looks at a column the user may not read, works as if that column is empty.
- **Required columns.** If a required column is only on a hidden tab or section, the user can save the record without it. The column stays empty.
- **One rule per tab or section.** Two rules that show the same tab overrule each other. Two rules may lock the same field: it opens again when no rule locks it.
- **Locked fields.** A rule can fill in a locked field, and the value is saved. A field that you made read-only in the form designer stays read-only. A deactivated record stays closed and is not changed.
- **Rules start each other.** When a rule fills in a column, the other rules on that column run too. Rules cannot keep starting each other: a column that is already being changed is skipped.
- **On Change after saving.** Power Apps also runs On Change when the server changed the column during saving.

## Something does not work

A mistake in the parameters gives a yellow message on the form. It names the function and tells you what to change. A lookup filter also checks the column and the values in the table of the lookup:

![Two messages about a wrong column and a wrong value](images/form-actions-messages.png)

| What you see                                                 | What to do                                                                                                                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A yellow message that starts with **Form Actions**           | The message tells you what to change. The form stays as you designed it.                                                                               |
| **Script Error** with "Pass execution context"               | Select **Pass execution context as first parameter** in the event handler.                                                                             |
| **Script Error** with "is not defined"                       | A value has no quotes. Fix this first: in our test it also stopped the other rules on the form. If all quotes are there, check the library and the name of the function. |
| An action on **On Load** does nothing                       | It only runs for a new record. Use **On Change** or **On Save** for an existing record. |
| The old rule still runs after publishing                     | Refresh the app with Ctrl+F5. You may have to do it twice.                                                                                             |

## Tested

Tested on 2026-12-29 in a published model-driven app, on a main form with two tabs.

| Test                                                                   | Result                                                        |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| Choice column: matching value, other value, empty                      | Tab shows, hides, hides                                       |
| Choices column with several values                                     | One match shows the tab                                       |
| The tab is open when the rule hides it                                 | The form moves to the first tab                               |
| Save, refresh, and the first save of a new record                      | The tab stays correct                                         |
| Values with a note, without a note, and with a label without `//` | Same result, same result, clear message |
| Six mistakes in the parameters                                         | Six clear messages, the form keeps working                    |
| No execution context                                                   | Script error that names the setting                           |
| Value without quotes                                                   | Script error from the platform, a second rule stopped as well |
| Empty column that a script made required, only on the hidden tab       | The record is saved, the column stays empty                   |
| Rule changed and published in the form designer                        | The new rule runs                                             |
| Column checked under **Table Column Dependencies** | The designer locks the column and offers no **Delete** for it, the rule keeps working |

Tested on 2026-12-29 for version 0.2.0, on a form with a supplier column in three sections and in the header.

| Test | Result |
| --- | --- |
| Open an existing record | The rules apply, nothing is changed and nothing has to be saved |
| Section with a yes/no column | Shows with yes, hides with no value |
| Lock one of four fields of the same column, in a section and in the header | Only that field is locked |
| Two values that lock a section | All fields in it are locked, and open again with another value |
| A user chooses another phase with the keyboard | The date is emptied, the section is locked |
| Fill in a date in a locked field, then save | The date is saved |
| On Save fills in the date and time | It is saved in the same save |
| New record: fill in the current user | Filled in and saved |
| Deactivated record | All fields stay closed, and a changed value does not start an action |

Tested on 2026-12-29 for version 0.3.0:

| Test | Result |
| --- | --- |
| Filter the options of a standard field and of Choice Buttons | Only the allowed options, in the same order. All options come back |
| The current choice does not fit | It stays until the user chooses another option |
| A record that opens with a filter | The filter works, nothing has to be saved |
| Lookup filtered by a lookup on the form | Only the contacts of that account. No filter when the account is empty |
| Lookup filtered by three last names, only for a contract | Three contacts, and no filter for another type |
| A choice with an option that the maker has hidden (version 0.3.1) | The option stays hidden when the filter stops |
| A customer lookup, with a filter on the contacts only (version 0.3.1) | Contacts are filtered, accounts are not |
| Column security: a rule fills in a column that the user may not change, on an existing and a new record (version 0.3.1) | The column is skipped with a message, and the record is saved |
| Column security: a rule looks at a column that the user may not read | The rule works as if the column is empty |
| A quick create form: filter options and a lookup, show a section, fill in the user and save | Same as on a main form |
| The mobile app on an iPhone: tab, section, locked fields, filters, messages and On Save | Same as on a computer |
| Two filters on the same lookup | Only the contact that fits both |
| A column that does not exist, a value that is not a choice, or two columns of a different type | A yellow message tells what to change, and the lookup works without the filter |

The other types of columns and the messages for mistakes are covered by automated tests.

Tested on 2026-12-30 for version 1.0.0, with a test package of the same code imported over 0.3.1: two existing forms work as before, with rules for a tab, a section, locked fields and filters. The new message of `showTabWhen` on another event is covered by an automated test.

Tested on 2027-01-01 for version 1.1.0, with a test package of the same code, in a published app on a computer:

| Test | Result |
| --- | --- |
| A wrong IBAN and a code that does not fit the pattern | An error at the field, and the record does not save |
| The right value, an empty value and the saved value again | The error goes away, and the record saves |
| A wrong value that was saved before | No error until somebody changes it |
| The field is in a closed Accordion | The record does not save, and the message at the top names the field |
| Refresh without saving | The error goes away |
| Type an IBAN with spaces in small letters, and select **Save** at once | Saved in capitals without spaces |
| Open a record with an IBAN that was saved with spaces | Nothing changes, and nothing has to be saved |
| A regex: a wrong text and a right text | An error at the field, and no error |
| The name of a stage in place of the ID | A yellow message shows the ID to copy |
| Move to the next stage, back, and again | The field of the rule locks, opens and locks |
| Save with No in a yes/no column and a wrong total, from another tab | The record does not save, the form opens the tab and goes to the first error |
| Choose the draft value while the errors show | The errors go away, and the record saves |
| A draft with an empty required column | The record saves, and moves to the next stage |
| Choose a person in a lookup, and empty it again | The email address is filled in, and becomes empty |
| A tab that shows when that lookup is `filled` | Shows and hides |
| An end date 12 months after the start date, less one day | Right for 1 January, 31 January and 29 February, and saved |
| Empty the start date, with `clearValueWhen` and `empty` | The end date becomes empty |
| The section with the yes/no column is hidden | It is not checked. Visible again, it is |

Not tested yet for 1.1.0: the mobile app, autosave, and a message in a second language. Automated tests cover autosave, all formats, the signs of a regex and the choice of the language.
