# Page Templates

Page Templates are ready-made custom pages with the look of a model-driven app. You make a copy, put in your own table, and change what is different. After that the page is yours: it does not depend on the toolkit.

An update never changes a page that you made from a template: your copy is yours. Do you miss something? Tell us in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues).

| Template                                          | Use it for                                                                                 | Your copy needs                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| [**Approval**](#approval)                         | Approve or reject a record from a button. **The page saves the decision itself**            | Nothing extra                                  |
| [**Approval with answer**](#approval-with-answer) | Approve or reject from your own custom page. **Your page gets the answer** and decides what happens | [Custom Page Controls](maker-experience.md) 2.0.0 |

| [**Steps**](page-template-steps.md)               | Create a record in a few short steps, also with related records such as order lines        | Nothing extra                                  |

Not sure which approval you need? Take **Approval**.

## Get a template

### 1. Import the templates

You only do this in your development environment. The templates never go to test or production.

1. Import [Custom Page Controls](maker-experience.md#install) 2.0.0 or newer. One of the templates uses it, so Power Apps asks for it.
2. Download `ModelDrivenToolkitPageTemplates_managed.zip` from the newest **Page Templates** release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
3. Import it in Power Apps under **Solutions**.

### 2. Make your own copy

1. Open your own unmanaged solution and choose **Add existing** > **App** > **Page**.
2. Select the template, such as **Template: Approval**, and choose **Add**.
3. Select the name of the template. It opens in Power Apps Studio. Do you get a message about a missing privilege? Wait a few minutes after the import and refresh the page. A template with controls first shows **This app may contain unsafe code**, with the name of the control. Power Apps shows this for every control that is not from Microsoft. Choose **Open app**.
4. Open the menu next to the **Save** icon and choose **Save as**. Give your page a name.

   ![The menu next to the Save icon, with Save as](images/page-templates-save-as.png)

5. Go back to your solution. Your copy is there, with your own prefix. Select the template and choose **Remove** > **Remove from this solution**. Otherwise your solution depends on the toolkit.
6. Add your page to your app in the app designer, and publish.

You can delete the solution with the templates afterwards. A copy of **Approval** or **Steps** needs nothing from the toolkit. A copy of **Approval with answer** needs Custom Page Controls, also in test and production.

### Or copy the text

Every template is also in the repository as text: [Approval](../page-templates/approval), [Approval with answer](../page-templates/approval-with-answer) and [Steps](../page-templates/steps). Use them when you work with AI, or when you already have a page:

- **1-formulas.txt**: your data and your logic, for the property **Formulas** of App.
- **2-screen.yaml**: the screen, made with modern controls.

Does the template need a control? First add it to your page: **Insert** > **Get more components** > **Code** > **Dialog Result** > **Import**.

1. Open your page in Power Apps Studio. Select **App** in the tree view and choose the property **Formulas**. Paste the text of `1-formulas.txt` in the formula bar.
2. Copy the text of `2-screen.yaml`. Open the menu with the three dots next to **Screen1** and choose **Paste**.
3. Delete the empty **Screen1**. Otherwise your page opens empty.

For **Steps**, do step 2 before step 1. Its formulas read the fields on the screen, so the screen must be there first.

> [!TIP]
> Do you see errors after step 1? In languages with a decimal comma, such as Dutch, Power Apps uses `;` where these files use `,`. Set the language of your browser to English while you paste. With **Save as** you do not have this problem.

## Approval

![A dialog to reject an order, without and with a missing reason](images/template-approval.png)

What it already does:

- One page for an **Approve** and a **Reject** button. The button decides what the user sees.
- Without a choice from the button, the user gets both buttons on the page.
- A reason is required to reject, with a clear message when it is missing.
- It saves, closes the dialog, and stays open when saving fails.

The text: [1-formulas.txt](../page-templates/approval/1-formulas.txt) and [2-screen.yaml](../page-templates/approval/2-screen.yaml)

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

## Approval with answer

![A dialog to approve an order, after a click on Reject without a reason](images/template-approval-with-answer.png)

Use it when your own custom page asks for the approval. For example a page with a list of orders, where you handle the answer in your own way.

- It looks and works the same as **Approval**, but it saves nothing.
- [Dialog Result](maker-experience.md#dialog-result) sends the choice and the comment back and closes the dialog.
- The user can also choose **Cancel** or X. Your page then gets no answer.
- When the answer cannot be sent, the dialog stays open and shows why.

The text: [1-formulas.txt](../page-templates/approval-with-answer/1-formulas.txt), [2-screen.yaml](../page-templates/approval-with-answer/2-screen.yaml) and [3-open-button.yaml](../page-templates/approval-with-answer/3-open-button.yaml)

### Use your own table

Change the first part of **App** > **Formulas**, the same as for [Approval](#use-your-own-table).

### Open it from your page

1. Open your own custom page. Add **Page Dialog** with **Insert** > **Get more components** > **Code**.
2. Copy the text of [3-open-button.yaml](../page-templates/approval-with-answer/3-open-button.yaml). Open the menu with the three dots next to your screen and choose **Paste**. You get a button and a Page Dialog.
3. Change these properties of `pcfApproval`:

   | Property    | Fill in                                                                                                    |
   | ----------- | ---------------------------------------------------------------------------------------------------------- |
   | `PageName`  | The [logical name](maker-experience.md#logical-names-and-ids) of your copy, such as `"contoso_approval_ab12c"` |
   | `TableName` | The logical name of your table, such as `"contoso_order"`                                                   |
   | `RecordId`  | The ID of the record, such as `Text(galOrders.Selected.Order)`                                              |
   | `Title`     | The title of the dialog                                                                                    |

4. Save the decision in `OnCompleted` of `pcfApproval`. Replace the example:

   ```powerfx
   If(
       !IsBlank(Self.ResultText),
       With(
           { answer: ParseJSON(Self.ResultText) },
           Patch(Orders, galOrders.Selected, {
               Status: If(Text(answer.outcome) = "approve", 'Status (Orders)'.Approved, 'Status (Orders)'.Rejected),
               'Status note': Text(answer.reason)
           })
       )
   )
   ```

`outcome` is `approve` or `reject`. Keep the check on `IsBlank`: a closed dialog is not a decision. Always fill in `TableName`, because without a table or a record **Cancel** does not close the dialog.

### Send more than the choice and the comment

Add it to `AnswerFor` in the second part of **App** > **Formulas**. You read it on your page as `answer.` and the name.

```powerfx
AnswerFor(Outcome: Text, Reason: Text): Text = JSON({
    outcome: Outcome,
    reason: Reason,
    amount: CurrentRecord.Amount
});
```

> [!IMPORTANT]
> The answer is not proof of an approval. Save it in Dataverse, and check there who may approve.

## Steps

![The first and the last step of the wizard for a purchase request](images/template-steps.png)

A wizard with checks for each step, a summary, and everything saved at the end. It has a guide of its own, with what you change, what you leave and how to add fields and steps: [**Steps**](page-template-steps.md).

## Let AI do it

Give your assistant the files and tell it which table and columns to use. For the approval templates it only has to change part 1 and 2 of `1-formulas.txt`. For **Steps** it also changes the fields in `2-screen.yaml`.

## Tested

Tested on 2026-12-29 in a published model-driven app, desktop browser: **Save as** from the managed solution, pasting both texts into a page, approve and reject from a button, both choices on the page, a missing reason, saving to a real table, and an error while saving: the dialog stays open and shows it. Not tested: a side dialog, and the mobile app.

**Approval with answer**, tested on the same day: **Save as** from the managed solution, pasting all texts, both choices, a missing reason, a comment with quotes, Cancel, saving the answer to a table from the other page, and opening it without Page Dialog: the dialog shows that nobody gets the answer. Not tested: a side dialog, and the mobile app.
