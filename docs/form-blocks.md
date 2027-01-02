# Form Blocks

Form Blocks are ready-made blocks for a model-driven form, such as a message bar, a stepper or tabs. You choose a block and fill in one parameter. You do not make or maintain a web resource, and a block does not need a column.

![A message bar, a stepper and an empty state on a form](images/form-blocks.png)

An update never changes how your existing blocks work. Do you miss something? Tell us in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues).

| Block           | What it does                                                               |
| --------------- | -------------------------------------------------------------------------- |
| **Message Bar** | Shows a message or an explanation                                          |
| **Empty State** | Shows an icon with a text, in the place of something that is not there yet |
| **Stepper**     | Shows the options of a choice column as steps, and marks the current one   |
| **Accordion**   | The title of a section, which opens and closes it                         |
| **Tab List**    | Tabs that show one part of the form at a time                              |
| **Progress Bar** | A bar for one or more number columns |
| **Key Figures** | The values of columns in large text |
| **Divider** | A line between parts of a section, with or without a text |

The design, the icons and the names come from [Fluent 2](https://fluent2.microsoft.design/), the design of model-driven apps. Fluent has no stepper, so that one is made with its icons and colors.

## Install

1. Download `ModelDrivenToolkitFormBlocks_managed.zip` from the newest **Form Blocks** release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
2. Import it in Power Apps under **Solutions**. It adds eight web resources and nothing else.

You can use the blocks on a main form. Power Apps does not allow HTML web resources on a **quick create form**, so a block cannot be there.

## Add a block

1. Open the form in the form designer.
2. Choose **Component** > **HTML web resource**, and search for `mdt_`.
3. Choose a block, such as **Form Block: Message Bar**.
4. On the right, select **Hide label**.
5. Select the name of the web resource. A panel opens. Fill in **Custom parameter data** and choose **Done**.
6. Set **Component height** to 1 row for a Message Bar with one line a Stepper, an Accordion or a Tab List, and to 2 or 3 rows for an Empty State.
   A line on a computer can be two lines on a phone. In 1 row, two lines still fit. Give a longer message 2 rows.
7. Save and publish.

![The panel with Custom parameter data](images/form-blocks-parameter.png)

The form designer shows the result right away.

## Message Bar

```text
intent | title | body
```

| Intent    | Use it for                 |
| --------- | -------------------------- |
| `info`    | An explanation             |
| `success` | Something that is done     |
| `warning` | Something to check         |
| `error`   | Something that is wrong    |

### Show it until the record is saved

A user has to save an order before adding order lines. On a new record the subgrid is not there, and the form does not say why. Put this message in the same section:

```text
info | Save the order first. | Then you can add order lines. | until saved
```

After saving, the message and its empty space are gone.

### Add a link

```text
warning | Check the amount. | Read [the rules](https://contoso.com/rules).
```

Only links with `https` work. HTML is shown as plain text.

### Use more than one language

Add the other languages at the end, each with its [language number](https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-lcid/) in square brackets:

```text
info | Save first. | Then add lines. [1043] Sla eerst op. | Voeg dan regels toe.
```

Users with another language see the first text. A number of four or five digits in square brackets always starts a new language, so do not write `[2027]` in your text. Do you also use `until saved`? Put it before the first language number, and it counts for all languages:

```text
info | Save first. | Then add lines. | until saved [1043] Sla eerst op. | Voeg dan regels toe.
```

## Empty State

An Empty State has no intent. It fits in the place of a subgrid:

```text
No order lines yet | Save the order first. | until saved
```

Links and other languages work the same as in a Message Bar.

## Stepper

Fill in the logical name of a choice, status or status reason column. All options become a step:

```text
contoso_phase
```

The column must be on the form. It may be hidden. Is not every option a step? Add the numbers of the steps:

```text
contoso_phase | 100000000, 100000001, 100000002 // Draft, In review, Approved
```

When the value is not one of the steps, such as Rejected, it is shown at the end in another color.

The names and the order come from the column. The block follows every change by a user, also before saving. Does a script change the column? Then it must also call [`fireOnChange`](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/attributes/fireonchange). It only shows the process and does not stop a user from choosing a later step. Do you need rules per step? Use a [business process flow](https://learn.microsoft.com/en-us/power-automate/business-process-flows-overview).

## Accordion

A long form is easier to read when details are closed until somebody needs them. The Accordion is the title of a section. It opens and closes everything else in that section.

1. Select the section. Check its **Label**, because that is the title. Then select **Hide label**, so the title is not there twice.
2. Add the block **Form Block: Accordion** to the first row of the section, and hide the label of the block. Does the section have more columns? Make the block as wide as the section.
3. Fill in **Custom parameter data**: how the section starts.

```text
closed
```

Fill in `open`, or nothing, for a section that starts open. A translation of the title comes from the label of the section.

**Required columns.** Power Apps does not check a required column when its field is hidden. So a section with an empty required column opens by itself, and cannot close until the column has a value.

## Tab List

The tabs of a form change the whole page. A Tab List only changes one part of it.

```text
title: columns or sections | title: columns or sections
```

**For a few columns**, keep everything in one section. Put the block in the first row, hide its label, and fill in the logical names of the columns:

```text
Address: contoso_street, contoso_city | Invoice: contoso_amount
```

A column that is not in a tab stays visible. A subgrid works too: fill in the name from its properties.

**For more columns**, give every tab its own section. Put the block in its own section above them, and fill in the **Name** of the sections, not the label:

```text
Address: section_address | Invoice: section_invoice, section_payment
```

### Choose how it looks

| At the end      | Result                                                                    |
| --------------- | ------------------------------------------------------------------------- |
| Nothing         | A line under the selected tab, like the tabs of a form                    |
| `\| pills`      | Round buttons                                                             |
| `\| vertical`   | The tabs below each other. Give the block one row for every tab           |

```text
Address: contoso_street, contoso_city | Invoice: contoso_amount | pills
```

For `vertical`, put the block on the left and the rest on the right: in a section with two columns, or in a form tab with two columns.

When not all tabs fit, the rest is in a menu behind three dots.

**Required columns.** A tab with an empty required column has a red `*`. When the user saves, the form goes to that tab and does not save yet.

### Use more than one language

Add only the titles at the end:

```text
Address: contoso_street | Invoice: contoso_amount [1043] Adres | Factuur
```

## Progress Bar

![Key figures, two progress bars and a divider on a form](images/form-blocks-figures.png)

Fill in a number column and the maximum. The maximum is a number or another column:

```text
contoso_progress | 100
```

More columns become parts of one bar. Give each part a color if you want: `brand`, `success`, `warning`, `error` or `neutral`. Without a color, a part has a shade of the color of your app.

```text
contoso_paid: success, contoso_open: neutral, contoso_late: error | contoso_total
```

Leave out the maximum, and the parts together are the whole bar:

```text
contoso_paid, contoso_open
```

Below the bar are the labels and values of the columns. The block needs 1 row. On a phone, or with more than three columns, give it 2 rows.

## Key Figures

Shows the most important values at the top of a form in large text. Write a `|` between the columns, and an explanation after a colon if you want:

```text
contoso_revenue: This year | contoso_orders | contoso_owner
```

It works with number, currency, date, choice, yes/no, lookup and text columns. The block needs 1 row, or 2 rows with an explanation. A currency column has no currency sign, so put it in the explanation.

**Every figure in its own card.** A section is already a card. Give the form tab two or three columns, and put a section with one figure in each column. The columns count for the whole form tab, so there is no section over the full width below them. Do you want that too? Then use one section with one block for all figures.

Other languages work the same as in a Tab List: add only the explanations.

## Divider

A line between parts of the same section. Leave **Custom parameter data** empty for only a line, or fill in a text:

```text
Contact details [1043] Contactgegevens
```

## Columns of Progress Bar and Key Figures

The columns must be on the form. They may be hidden. The names are the labels of the fields, so they are in the language of the user. The blocks follow every change by a user, also before saving. They only show values.

## Good to know about Accordion and Tab List

- **The form designer.** The blocks also work there, so some columns are not visible. Turn on **Show hidden** at the bottom to see and change all columns.
- **The choice of the user** is remembered for all records of the table, until the browser tab is closed.
- **Together with a rule.** A field that a rule hides stays hidden. One exception: when a rule hides a field that is already closed, the field shows when the user opens that part. Does a rule hide a whole section that a Tab List shows? Let it hide the section with the block too.
- **The empty space.** Power Apps gives every web resource a height of at least 49 pixels. A title can therefore take a little more space than the normal title of a section.

## Good to know

- **Notes.** Everything after a space and `//` is a note, on every line. It is not shown.
- **The theme of the app.** The Stepper, the Tab List, the Progress Bar and links use the color and font of your [custom theme](https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/modern-theme-overrides). The app calculates its own shades, so the color can be a little different.
- **The height is fixed.** A web resource cannot grow with its text. Give a longer text more rows, or link to a page. When it does not fit, there is a scroll bar.
- **Reading the form is supported.** A block uses `parent.Xrm.Page`. Microsoft [keeps this](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/powerapps-checker/rules/web/use-client-context) for HTML web resources on a form.
- **A side pane.** The app does not give a block access to a form in a side pane. There the Stepper, the Accordion, the Progress Bar and the Key Figures stay empty, everything under a Tab List is visible, and a message with `until saved` stays after the first save. A form in a dialog works as usual.
- **It is not security.** A message, a step or a hidden field does not protect data.

## Something does not work

| What you see                                    | What to do                                                                              |
| ----------------------------------------------- | --------------------------------------------------------------------------------------- |
| A red message that starts with **Message Bar:**, or the title **Empty State** with a text you did not write | The text tells you what to change in the parameter.                                      |
| **Stepper:** with a text                        | The column is not on the form, or a number is not an option. The text tells you which.  |
| **Accordion:**, **Tab List:**, **Progress Bar:** or **Key Figures:** with a text     | The parameter has a mistake. The text tells you what to change.                          |
| A column is not visible in the form designer    | It is under an Accordion or a Tab List. Turn on **Show hidden** at the bottom.           |
| An Accordion does not close                     | A required column in the section is empty.                                               |
| The old text is still there after publishing    | Refresh the app with Ctrl+F5. You may have to do it twice.                              |
| **Name not found** in the form designer         | Choose **Select another web resource** and select the block again. The text stays. This happens when the block was added without the form designer. |
| The Stepper is empty                            | The form is open in a side pane, see [Good to know](#good-to-know).                     |
| The text is in the old language                 | The user just changed the language. Refresh the app with Ctrl+F5, twice.                |
| A scroll bar in the block                       | Give the block more rows in **Component height**.                                       |

## Tested

Tested on 2026-12-29 in a published model-driven app, desktop browser.

| Test                                                         | Result                                      |
| ------------------------------------------------------------ | ------------------------------------------- |
| All intents, a link, and a mistake in the parameter          | Shown as described                          |
| `until saved` on a new record, and after the first save      | Shown, then gone with its empty space       |
| Stepper on a new record, after a change and after saving     | Follows the column                          |
| A form in a dialog on top of another form                    | Each block shows its own record             |
| An app with a custom theme                                   | The Stepper and links have the theme color    |

Tested on 2026-12-30 for version 0.1.2, with a copy of a form that needs six seconds to load: the Stepper then shows the steps of the record, and a message with `until saved` disappears.

The Stepper also works in the mobile app on an iPhone. On a narrow screen it only shows the name of the current step.

Tested on 2026-12-30 for version 0.1.3, with Dutch as second language: all blocks show the Dutch text. In a side pane next to another record of the same table, 0.1.2 showed the steps of that other record. That is fixed.

Tested on 2026-12-30 in the mobile app on an iPhone: the Message Bar shows on a new record and is gone after saving, and the Empty State shows as on a computer. The Message Bar lost its bottom border when the text took two lines. That is fixed in 1.0.0. With VoiceOver, the Stepper reads its steps.

Tested on 2026-12-30 for version 1.0.0, with a test package of the same code imported over the version before: the blocks on two existing forms work as before, and a message with `until saved` disappears after the first save.

Tested on 2026-12-31 for version 1.2.0, with a test package of the same code, in a published app and in the form designer:

| Test                                                                       | Result                                                          |
| -------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Accordion: open, close, and an empty required column                       | Works, and stays open until the column has a value              |
| Accordion in a section that `showSectionWhen` hides and shows              | Follows the rule, and keeps its choice                          |
| Tab List with columns, with sections, with `pills` and with `vertical`     | Shows the right part                                            |
| Tab List in a narrow window                                                | The other tabs are in the menu                                  |
| Save with an empty required column under another tab, from another form tab | Does not save, and goes to the column                           |
| Tab List with the keyboard                                                 | Arrow keys and Enter work                                       |
| Save in the form designer                                                  | No column is saved as hidden                                    |

Not tested yet for these two blocks: the mobile app and a second language.

Tested on 2027-01-01 for version 1.2.0, with a test package of the same code, in a published app on a computer:

| Test                                                                 | Result                                                |
| -------------------------------------------------------------------- | ----------------------------------------------------- |
| Progress Bar with one column, with three colors and without maximum  | Shown as described, and follows a change of a value   |
| An empty value, a wrong column and a wrong color                     | 0, and a message that tells what to change            |
| Key Figures with whole and decimal numbers, a choice and a lookup    | Shown as described                                    |
| Key Figures in three cards, and in one section                       | Next to each other                                    |
| Divider with and without a text                                      | Shown as described                                    |
| A narrow window                                                      | The figures continue on the next line                 |

Not tested yet for 1.2.0: the mobile app, a second language, and a currency column in Key Figures.

Tested on 2027-01-02 for version 1.2.1, with a test package of the same code, in a published app on a computer: Key Figures shows a date and a yes/no column. In 1.2.0, a date showed `---`.
