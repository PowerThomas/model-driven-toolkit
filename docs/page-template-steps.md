# Steps

Steps is a [Page Template](page-templates.md): a wizard that creates a record in a few short steps, also with related records such as order lines. You make a copy, connect your own tables and change the fields.

![The first and the last step of the wizard for a purchase request](images/template-steps.png)

Use it when a form asks for too much at once, or when a user must also add related records. Does one short form do the job? Then use a normal form or a quick create form. They need less work and keep all rules of the form.

**In this guide:** [what it does](#what-it-already-does) · [change or leave](#what-you-change-and-what-you-leave) · [step by step](#step-by-step) · [recipes](#recipes) · [errors and safety](#errors-and-safety) · [when something does not work](#when-something-does-not-work)

## What it already does

- It shows the steps on the left, or at the top when the page is narrow.
- It skips a step that is not needed. In the example, **Delivery** is only there when the user checks **Must be delivered**.
- It checks each step on **Next** and shows the problem below the field.
- It shows everything again in the last step. **Edit** goes back to the right step, and all answers stay.
- It saves everything at the end. Before that, nothing is in Dataverse.
- When saving fails, the page stays open, says why, and keeps all answers.

## What you change and what you leave

Almost everything is in two places: the property **Formulas** of App, and one container for each step.

![The tree view of the page, with the parts to change and the parts to leave](images/steps-tree.png)

### In App > Formulas

| Part                    | What to do                                                        |
| ----------------------- | ----------------------------------------------------------------- |
| **1. YOUR DATA**        | **Change it.** The steps, the answers and the options             |
| **2. YOUR LOGIC**       | **Change it.** The checks, the summary and what happens on Create |
| **3. HOW IT WORKS**     | **Leave it.** It makes the steps, the buttons and the messages work |

![The two screens with numbers for the parts that come from a formula](images/steps-parts.png)

| Number | What the user sees          | Where you change it                              | Part |
| ------ | --------------------------- | ------------------------------------------------ | ---- |
| 1      | The names of the steps      | `Title` in `WizardSteps`                         | 1    |
| 2      | The heading                 | `Heading` in `WizardSteps`                       | 1    |
| 3      | The text below the heading  | `Description` in `WizardSteps`                   | 1    |
| 4      | A field                     | On the screen, and one line in `Answers`         | 1    |
| 5      | The options of a choice     | `RequestTypes`                                   | 1    |
| –      | The message below a field   | `Checks`                                         | 2    |
| 6      | The summary                 | `SummaryDetails`                                 | 2    |
| 7      | What **Create** does        | `SaveAll`                                        | 2    |

### Names that must stay

The screen and part 3 use these names. Change what is behind them, but not the names:

- `WizardSteps`, with the columns `Step`, `Title`, `Heading`, `Description` and `Show`.
- `Checks`, with the columns `Step`, `Field` and `Problem`.
- `SummaryDetails`, with the columns `Step`, `Label` and `Value`.
- `OrderLines`, as long as your page has order lines.
- `SaveAll()`, with `true` as the last line. It tells the page that saving is done.

You can choose all names in `Answers` yourself, and the names in the column `Step`, such as `"Basics"`. Use the same name everywhere.

## Step by step

Make [your own copy](page-templates.md#2-make-your-own-copy) first. The template has no tables, so your copy opens without errors and you can try it with **Preview**. Then follow these steps in this order. Check after every step that the app checker shows no errors.

This example has two tables: **Orders**, and **Order lines** with a lookup to Orders.

### 1. Add your tables

Choose **Add data** and add both tables. From now on your page depends on them, as it should.

### 2. Name your steps

Change `WizardSteps`. Every line is one step, in the order that the user sees.

```powerfx
{ Step: "Delivery", Title: "Delivery", Heading: "Where do we deliver it?", Description: "Choose a date and an address.", Show: Answers.NeedsDelivery }
```

- `Step` is the name that the formulas and the screen use. The user does not see it.
- `Show` is `true`, or a rule. With this rule, the step is only there when the user checked **Must be delivered**.
- Keep the last step. It shows the summary.

### 3. Change the fields

Every field is one container with a label, an input and a message. Change, remove or add fields with the [recipes](#recipes). Then give every field one line in `Answers`:

```powerfx
Answers = {
    Name: Trim(inpName.Text),
    RequestType: cmbRequestType.Selected.Value,
    NeedsDelivery: chkDelivery.Checked,
    DeliveryDate: dtpDelivery.SelectedDate
};
```

All other formulas read `Answers`, and not the inputs. So when you replace an input, you only change this line.

### 4. Connect the options of a choice

Replace the example with the choice column of your table:

```powerfx
RequestTypes = Choices('Type (Orders)');
```

A choice that belongs to one table has the table in its name. A global choice only has its own name.

### 5. Write your checks

Every line of `Checks` is one rule. An empty `Problem` means that the field is correct.

```powerfx
{ Step: "Basics", Field: "Name", Problem: If(IsBlank(Answers.Name), "Enter a name.", "") }
```

- `Step` is the step where the user sees the field.
- `Field` is the name in `ProblemWith("Name")` on the screen. The two must be the same.
- Tell the user what to do, such as "Enter a name.", and not only that something is wrong.
- More than one rule for a field? Use one line with more conditions, as in the example for `DeliveryDate`.

### 6. Choose what the summary shows

Every line of `SummaryDetails` is one line in the last step. `Value` is always a text, so put `Text()` around a date, a number or a choice. The lines of a skipped step disappear by themselves.

### 7. Save to your tables

Replace the line with `Notify` in `SaveAll`. The example is already there as a comment:

```powerfx
SaveAll(): Boolean = {
    IfError(
        Set(varOrder, Patch(Orders, Defaults(Orders), {
            Name: Answers.Name,
            Supplier: Answers.Supplier,
            Type: Answers.RequestType,
            'Delivery date': If(Answers.NeedsDelivery, Answers.DeliveryDate),
            'Delivery address': If(Answers.NeedsDelivery, Answers.DeliveryAddress)
        })),
        Error(FirstError),
        // The order is saved. Does a line fail? Then the order is removed again.
        IfError(
            ForAll(OrderLines As line, Patch('Order lines', Defaults('Order lines'), {
                Product: line.Product,
                Quantity: line.Quantity,
                Order: varOrder
            })),
            Remove(Orders, varOrder);
            Error(FirstError)
        )
    );
    true
};
```

Change the names of the tables and columns. **Leave `IfError`, `Error(FirstError)` and `true` where they are.** Without them, a failed order would still get lines, or the page would close as if everything went well.

No order lines? Then remove the inner `IfError`, and the comma before it.

### 8. Test and publish

1. Try the page with **Preview**. Choose **Next** with empty fields, and go through all steps. **Create** now really saves. The page only closes in the app, not in **Preview**.
2. Publish the page, add it to your app, and publish the app.

### 9. Open it from a button

Use [Command Actions](command-actions.md) for a button on the view, with the function `ModelDrivenToolkit.CommandActions.openSideDialog`:

| Parameter     | Value                             |
| ------------- | --------------------------------- |
| Control       | SelectedControl                   |
| Page          | `contoso_neworder_ab12c // page`  |
| Title         | `New order // title`              |
| Size          | `900px // width`                  |

The view refreshes after the wizard closes.

> [!TIP]
> Do you use your own script or [Page Dialog](maker-experience.md#page-dialog)? Then also send the name of your table (`entityName` or `TableName`). Without a table or a record, `Back()` does not close the dialog, and **Cancel** and **Create** seem to do nothing.

### 10. Hide the standard New button

Otherwise users have two buttons to create a record, and one of them skips your wizard.

![The command bar designer with both standard New commands hidden](images/steps-hide-new.png)

1. Open your app in the app designer. Choose the three dots next to the view of your table, and then **Edit command bar** > **Main grid**.
2. Select **New** and choose **Hide**. Do you see **New** twice? Hide both. Power Apps decides which of the two it shows.
3. Choose **Save and Publish**.

This only changes this app. **New** is also in other places, and you hide it there in the same way: **Main form**, **Subgrid view** and **Associated view**. Users can also have **Quick create**, from the plus sign at the top of the app or from a lookup. You switch that off in the settings of the table.

> [!IMPORTANT]
> A hidden button is not security. A user can still create a record in another way, such as an import. Must a rule always apply? Put it in Dataverse.

## Recipes

### Add a field

This example adds the field **Reference** to the first step.

1. Copy a field that looks the same, such as the container `conSupplier`. Select the container of your step, such as `conStepBasics`, and paste. Power Apps makes sure that the copies belong together.
2. Change three things in the copy, and give the controls clear names:

   | Control            | Property          | Change it to                    |
   | ------------------ | ----------------- | ------------------------------- |
   | The label          | `HtmlText`        | `FieldLabel("Reference", true)` |
   | The input          | `AccessibleLabel` | `"Reference"`                   |
   | The message        | `Text`            | `ProblemWith("Reference")`      |

   `true` shows a red star. Use `false` for a field that is not required. The star is only a sign: the rule itself is in `Checks`.
3. Add a line to `Answers`: `Reference: Trim(inpReference.Text)`.
4. Is the field required? Add a line to `Checks`.
5. Add a line to `SummaryDetails`, and the column to `SaveAll`.

**Another type of input?** Remove the text input from the copy and add a combo box, date picker or number input in its place. Give it the same height (32) and a `LayoutMinWidth` of 16. Without that, a list can open over another field.

### Remove a field

Delete the container of the field. Then delete its line in `Answers`, `Checks` and `SummaryDetails`, and its column in `SaveAll`. The app checker shows what you forgot.

### Add a step

![The wizard with the extra step Budget](images/steps-extra-step.png)

1. Copy the container of a step, such as `conStepDelivery`. Select `conContent` and paste. The place in the tree does not matter, because the user sees one step at a time.
2. Change `Visible` of the copy to `CurrentStep = "Budget"`.
3. Add a line for `"Budget"` to `WizardSteps`, in the right place. The other steps do not change.
4. Change the fields in the new step, as in [Add a field](#add-a-field).

### Remove a step

Delete its line in `WizardSteps` and its lines in `Checks` and `SummaryDetails`. Then delete its container and its fields in `Answers` and `SaveAll`.

### Change the logic

| You want                                    | Change this                                                                    |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| A step only for some answers                | `Show: Answers.RequestType = 'Type (Orders)'.Contract`                         |
| A required field only for some answers      | `If(Answers.NeedsDelivery && IsBlank(Answers.DeliveryAddress), "Enter an address.", "")` in `Checks` |
| A maximum number of order lines             | Add `CountRows(OrderLines) > 10, "Add 10 products or less."` to the check on `Lines` |
| More columns in the order lines             | Add an input to `galLines`, and the column to `OrderLines` and `SaveAll`       |
| No order lines                              | Remove the step `Products`, `OrderLines`, `AddLine`, and `OnVisible` of the screen |
| Another text on a button                    | `Text` of `btnNext`, `btnBack`, `btnCreate` or `btnCancel`                     |
| Something extra after saving, such as a flow | Add it to `SaveAll`, before `true`                                            |
| The steps at the top, also on a wide page   | `IsWide = false;` in part 3                                                    |

## Errors and safety

- **Saving fails.** The page stays open and shows the message of Dataverse. The user can go back, repair it and choose **Create** again.
- **One of the lines fails.** The order is removed again, and lines that were already saved go with it when the relationship deletes them too (**Parental**, or **Cascade All** for delete). The user needs the right to delete orders for this.
- **This is not a real transaction.** When the connection drops halfway, an order can stay behind without all of its lines. Must it always be all or nothing? Use a [Custom API](https://learn.microsoft.com/en-us/power-apps/developer/data-platform/custom-api) in Dataverse and call it from `SaveAll`.
- **The checks help the user, but do not protect your data.** They only work on this page. Use required columns, business rules on table level or server logic for rules that must always apply.
- **Closing with X** closes the wizard without a question. **Cancel** asks first when the user has filled in a name.

### Why it is made this way

`WizardSteps`, `Answers`, `Checks` and `SummaryDetails` are **named formulas**. They are always up to date, so you do not have to set variables when a field changes. Actions and repeated logic are **user-defined functions**, such as `SaveAll()` and `ProblemWith("Name")`. There are no user-defined types, because no function gets a record or a table.

## When something does not work

| What you see                                                    | What to do                                                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Next** does nothing and shows no message                      | A line in `Checks` has a `Field` that no message on the screen uses. Compare it with `ProblemWith("…")` |
| A step is empty                                                 | The name in `WizardSteps` and in `Visible` of the container are not the same                            |
| "Can't create a Named formula … that name is already used"      | A page in your environment, a screen or a control has the same name. Rename your formula                |
| **Create** or **Cancel** does not close the dialog              | Send the name of the table when you open the page. See [step 9](#9-open-it-from-a-button)               |
| Many errors after pasting the text                              | Paste the screen first, and then the formulas. Use a browser in English                                 |
| The list of a combo box opens over another field                | Set `LayoutMinWidth` of the combo box to 16                                                             |

## Tested

Tested on 2026-12-30 in a published model-driven app, desktop browser, in a side dialog that opens from a view: all steps, required fields, a step that appears and disappears, adding and removing order lines, **Edit**, **Cancel**, saving an order with lines to real tables, an error in the order, an error in a line, and trying again after an error. Also tested: **Save as** from the managed solution, pasting both texts into a new page, a dialog of 400 pixels wide, adding a field and a step as in the recipes, and hiding **New**.

Tested on 2026-12-30 in the mobile app on an iPhone: all steps, with a delivery, up to a saved request, and the first step also on its side. With VoiceOver, the first step reads the steps, the heading, the fields, the choices and the checkbox. It also says "item 1", "item 2" and so on between the steps, and the name of the screen. The circles of the steps were not completely round. That is fixed in 1.0.0. Is your copy from 0.3.0? Select `conRingRail` in Studio and set **Border radius** to 16, and do the same for `conRingTop`.
