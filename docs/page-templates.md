# Page Templates

Page Templates are ready-made custom pages with the look of a model-driven app. You copy a template into your own page, put in your own table, and change what is different. After that the page is yours: it does not depend on the toolkit.

> [!NOTE]
> This is a preview with one template. Try it in a development environment first, and tell us what you miss in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues).

| Template                  | Use it for                                                     | Needs          |
| ------------------------- | -------------------------------------------------------------- | -------------- |
| [**Approval**](#approval) | Approve or reject a record in a dialog, with a comment         | Nothing extra  |

Every template has two files:

- **1-formulas.txt**: your data and your logic. This is the only file that you have to change.
- **2-screen.yaml**: the screen, made with modern controls.

## Add a template to your page

1. Open your app in the app designer and choose **Add page** > **Custom page**. Give it a name.
2. In Power Apps Studio, select **App** in the tree view and choose the property **Formulas**. Copy the text of `1-formulas.txt` and paste it in the formula bar.
3. Copy the text of `2-screen.yaml`. Open the menu with the three dots next to **Screen1** and choose **Paste**. A new screen appears, with the name of the template.
4. Delete the empty **Screen1**. Otherwise your page opens empty.
5. Save and publish. The page works now, with example data.

> [!TIP]
> Do you see errors after step 2? In languages with a decimal comma, such as Dutch, Power Apps uses `;` where these files use `,`. Set the language of your browser to English while you paste. Power Apps translates the formulas afterwards.

## Approval

![A dialog to reject an order, without and with a missing reason](images/template-approval.png)

What it already does:

- One page for an **Approve** and a **Reject** button. The button decides what the user sees.
- Without a choice from the button, the user gets both buttons on the page.
- A reason is required to reject, with a clear message when it is missing.
- It saves, closes the dialog, and stays open when saving fails.

Files: [1-formulas.txt](../page-templates/approval/1-formulas.txt) and [2-screen.yaml](../page-templates/approval/2-screen.yaml)

### Use your own table

Add your table to the page with **Add data**. Then change the first two parts of **App** > **Formulas**. This example has a table Orders with the columns Status and Status note.

1. **The record.** Replace the example:

   ```powerfx
   CurrentRecord = LookUp(Orders, Order = RecordId);
   ```

2. **What the user sees.** Change the subtitle and the lines. The title of the dialog comes from the button, so do not repeat it on the page.

   ```powerfx
   Subtitle = CurrentRecord.Name;
   RecordDetails = Table(
       { Label: "Supplier", Value: CurrentRecord.Supplier.'Account Name' },
       { Label: "Amount", Value: Text(CurrentRecord.Amount, "€ #,##0.00") }
   );
   ```

3. **What happens after the click.** Replace the example:

   ```powerfx
   SaveDecision(Outcome: Text, Reason: Text): Boolean = {
       Patch(Orders, CurrentRecord, {
           Status: If(Outcome = "approve", 'Status (Orders)'.Approved, 'Status (Orders)'.Rejected),
           'Status note': Reason
       });
       true
   };
   ```

   Keep `true` at the end. It tells the page that saving is done.

### Change the logic

| You want                                 | Change this                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------ |
| A reason for both choices                | `ReasonIsRequired(Outcome: Text): Boolean = true;`                             |
| Never a required reason                  | `ReasonIsRequired(Outcome: Text): Boolean = false;`                            |
| A required reason above an amount        | `ReasonIsRequired(Outcome: Text): Boolean = Outcome = "reject" Or CurrentRecord.Amount > 10000;` |
| Another text on a button                 | `Text` of `btnApprove` or `btnReject`                                          |
| Something extra after saving, such as a flow | Add it to `SaveDecision`, before `true`                                    |

### Open it from a button

Use [Command Actions](command-actions.md#one-page-for-several-buttons). Make two buttons on the form, with the function `ModelDrivenToolkit.CommandActions.openCenterDialog`:

| Parameter     | Approve                              | Reject                               |
| ------------- | ------------------------------------ | ------------------------------------ |
| Control       | PrimaryControl                       | PrimaryControl                       |
| Page          | `contoso_approval_ab12c // page`     | `contoso_approval_ab12c // page`     |
| Title         | `Approve order // title`             | `Reject order // title`              |
| Size          | `560px x 420px // size`              | `560px x 420px // size`              |
| After closing | `refresh // after closing`           | `refresh // after closing`           |
| Extra input   | `approve // extra input`             | `reject // extra input`              |

Do you use your own script? Then send `<record ID>,approve` as `recordId`.

> [!IMPORTANT]
> The page does not decide who may approve. Check that in Dataverse, with security roles or server logic.

## Let AI do it

Give your assistant the two files and tell it which table and columns to use. It only has to change part 1 and 2 of `1-formulas.txt`.

## Tested

Tested on 2026-12-29 in a published model-driven app, desktop browser: pasting both files into a page, approve and reject from a button, both choices on the page, a missing reason, and saving to a real table. Not tested: an error while saving, a side dialog, and the mobile app.
