# Form Actions

Form Actions are ready-made JavaScript functions for model-driven forms. You choose a function in an event handler and fill in the parameters. You do not write code.

> [!NOTE]
> This is a preview. Try it in a development environment first, and tell us what you miss in the [roadmap](https://github.com/PowerThomas/model-driven-toolkit/issues/35).

First look at a [business rule](https://learn.microsoft.com/power-apps/maker/data-platform/data-platform-create-business-rule). Use a Form Action for what a business rule cannot do, such as showing a tab.

| Function                                                                          | What it does                                       |
| --------------------------------------------------------------------------------- | -------------------------------------------------- |
| [`showTabWhen`](../skills/model-driven-toolkit/references/form-actions.md#showtabwhen) | Shows a tab when a column has one of the values |

The [reference](../skills/model-driven-toolkit/references/form-actions.md) has every parameter with examples.

## Install

1. Download `ModelDrivenToolkitFormActions_managed.zip` from the newest **Form Actions** pre-release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
2. Import it in Power Apps under **Solutions**. It adds one script, `powtho_/modeldriventoolkit/formactions.js`.

You do not need the controls of the toolkit for this.

## Show a tab when a choice has a value

The example shows the tab Financial when the type is Corporate or Government.

1. Open the form in the form designer.
2. Select the tab and note its **Name**, for example `tab_financial`. This is not the label.
3. Check that the column is on the form. It may be hidden.
4. Select the form itself, open **Events** and add an event handler to **On Load**.
5. Choose `powtho_/modeldriventoolkit/formactions.js` as the library. If it is not in the list, select **Add library** first.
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

One event handler is enough. The rule also runs when the column changes, after saving and after a refresh.

To change the rule later, open the same event handler and change the parameters. Does the rule use another column now? Then also update **Table Column Dependencies**.

## How to write the parameters

- Put every value in straight quotes, `"` and not `“`.
- Put a comma between the values.
- For a choice, enter its number. You find it in the properties of the choice.
- For yes/no, use `"1 // Yes"` and `"0 // No"`.

### Notes

Everything after a space and `//` is a note. Notes are optional: `"100000001"` and `"100000001 // Corporate"` do exactly the same. They work in every parameter:

```text
"tab_financial // Financial", "contoso_type // Type", "100000001 // Corporate"
```

- We advise a note with the label for every choice. A number alone tells the next maker nothing.
- Write notes in one language, the base language of the environment. Users never see them.
- When you rename a choice, the rule keeps working. Update the note, so it does not confuse the next maker.

## Good to know

- **It is not security.** A hidden tab hides data on this form only. Use security roles or column security to protect data.
- **Required columns.** If a required column is only on a hidden tab, the user can save the record without it. The column stays empty.
- **One rule per tab.** Two rules for the same tab overrule each other.

## Something does not work

| What you see                                                 | What to do                                                                                                                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A yellow message that starts with **Form Actions**           | The message tells you what to change. The tab stays as you designed it.                                                                                |
| **Script Error** with "Pass execution context"               | Select **Pass execution context as first parameter** in the event handler.                                                                             |
| **Script Error** with "is not defined"                       | A value has no quotes. Fix this first: in our test it also stopped the other rules on the form. If all quotes are there, check the library and the name of the function. |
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

Not tested in an app yet: yes/no and status columns, quick create forms and the mobile app. Yes/no is covered by automated tests.
