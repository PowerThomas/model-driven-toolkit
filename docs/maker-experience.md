# Maker guide: Custom Page Controls

Everything you need to use the eight controls in a custom page. You only set properties and write Power Fx.

- [Install](#install)
- [Move from 1.x](#move-from-1x)
- [Your first control in five minutes](#your-first-control-in-five-minutes)
- [The pattern behind every control](#the-pattern-behind-every-control)
- [Record Picker](#record-picker)
- [Side Pane Manager](#side-pane-manager)
- [Page Dialog](#page-dialog)
- [Dialog Result](#dialog-result)
- [Message Dialog](#message-dialog)
- [App Notification](#app-notification)
- [Busy Overlay](#busy-overlay)
- [File Saver](#file-saver)
- [Complete example: schedule a service visit](#complete-example-schedule-a-service-visit)
- [Something does not work](#something-does-not-work)

## Install

1. In the [Power Platform admin center](https://admin.powerplatform.microsoft.com), open your environment and go to **Settings** > **Product** > **Features**. Turn on **Power Apps component framework for canvas apps**. An administrator does this once per environment.
2. Download `ModelDrivenToolkitCustomPageControls_managed.zip` from the [latest release](https://github.com/PowerThomas/model-driven-toolkit/releases/latest).
3. In [Power Apps](https://make.powerapps.com), go to **Solutions** > **Import solution** and select the file.

**Upgrading?** Import the new version. Then open each custom page that uses the controls and choose **Update**. Change something small and save before you publish, because Studio does not save the update by itself.

## Move from 1.x

Version 2.0.0 has new names for the solution and the controls, so your pages do not switch by themselves. The properties, outputs and events are the same. Pages with the old controls keep working until you remove the old solution.

1. Import the new solution. Keep the old one for now.
2. Open a custom page. Select **Add (+)** > **Get more components** > **Code** and import the new controls that the page needs, one at a time. Old and new have the same names in this list. The newest are at the top.
3. In the tree view, select all old controls with Ctrl and choose **Copy**.
4. Paste the text in a text editor and replace, in this order:
   - every `powtho_PowerThomas.` with `mdt_ModelDrivenToolkit.`
   - every `PowerThomas.` with `ModelDrivenToolkit.`

   Then copy the result.
5. Delete the old controls. The page shows errors now, that is normal.
6. Select the screen and paste with Ctrl+V. The controls keep their names and settings, so the errors disappear. Does Studio say that something is wrong with the pasted code? Then a new control is not imported yet, see step 2.
7. Is there still an error? Look for `'PowerThomas.` in the other formulas on the page and change it the same way.
8. Save, publish and test the page in the app.
9. When no page uses the old controls anymore, delete the old solution **Model-Driven Toolkit**.

## Your first control in five minutes

You build a button that opens the lookup window for accounts.

1. Open your custom page in Studio. Select **Add (+)** > **Get more components** > **Code**, choose **Record Picker** and import it.
2. Select **Add (+)** > **Code components** > **Record Picker**. Put it directly on the screen, not in a container that holds your layout. Name it `pcfCustomerPicker`.
3. Set two properties of the control:

   | Property    | Value       |
   | ----------- | ----------- |
   | `Tables`    | `"account"` |
   | `RequestId` | `ctxPick`   |

4. Add a button and set its `OnSelect`:

   ```powerfx
   UpdateContext({ ctxPick: Text(GUID()) })
   ```

5. Add a text control and set its `Text`:

   ```powerfx
   pcfCustomerPicker.SelectedName
   ```

6. Save and publish the page. Then publish the model-driven app and open the page **in that app**. Select the button and choose an account. Its name appears on the page.

If you still see the old page, refresh the browser once more.

## The pattern behind every control

Record Picker, Side Pane Manager, Page Dialog, Dialog Result, Message Dialog, App Notification and File Saver all work like this:

1. **Set the properties.** Changing them never starts anything.
2. **Start it** by giving `RequestId` a new value. Each new value runs the operation once.
3. **Use the result**, either directly from the outputs or in `OnCompleted` and `OnFailed`.

The value that `RequestId` has when the page opens is ignored, so nothing opens by itself. Use a separate variable for each control. Busy Overlay is the exception: it follows `IsBusy`.

### Where to put the control

The controls show nothing on the page themselves. Put them directly on the screen in an empty spot and make them small. Their own `Width` and `Height` do not affect the dialog or pane. Do **not** set `Visible` to false: a hidden control may not run.

### Handle errors

Set `OnFailed` on every control, so a problem is never silent:

```powerfx
Notify(pcfCustomerPicker.ErrorMessage, NotificationType.Error)
```

| `ErrorCode`              | What it means                                             | What to do                                        |
| ------------------------ | --------------------------------------------------------- | ------------------------------------------------- |
| `INVALID_REQUEST`        | A property is missing or wrong                            | Read `ErrorMessage`; it names the property        |
| `CAPABILITY_UNAVAILABLE` | This app does not offer the operation                     | Open the page in the model-driven app, not Studio |
| `BUSY`                   | The previous operation of this control is still running   | Wait until it is finished                         |
| `PANE_NOT_FOUND`         | No open pane has this `PaneId`                            | Open the pane first, or correct the ID            |
| `HOST_ERROR`             | The app refused the operation                             | Read `ErrorMessage`                               |

### Outputs of every control with a `RequestId`

| Output               | Meaning                                                    |
| -------------------- | ---------------------------------------------------------- |
| `IsAvailable`        | The app offers this operation. Only reliable in the app itself, because Studio can report true without a working app around it |
| `Status`             | `Idle`, `Completed` or `Failed`                            |
| `CompletedRequestId` | The request that the result belongs to                     |
| `ErrorCode`          | See the table above                                        |
| `ErrorMessage`       | Explanation, with the name of a wrong property             |

### Logical names and IDs

Tables, pages and web resources need their **logical name**, not the name you see on screen: `account` and not `Accounts`.

- **Table:** open the table in your solution and look under **Properties** > **Advanced options**.
- **Custom page:** the **Name** in the app designer or in your solution, for example `contoso_orderdetails_1a2b3`. See [Open a custom page](#open-a-custom-page).
- **Record:** `RecordId` is text, so use `Text(ThisItem.Account)` or an ID from another control.

### Open a custom page

Page Dialog and Side Pane Manager can only open a custom page that is part of your model-driven app.

**1. Add the page to the app.** This applies to **every** custom page that you want to open in a dialog or side pane:

1. Open the model-driven app in the app designer.
2. Select **Add page** > **Custom page**, choose the page and select **Add**. If users only open it through a control, clear **Show in navigation** first. The page then appears under **All other pages** and works just as well.
3. Select **Save and publish**.

Publish the **custom page** in Studio after every change to that page. Publish the **app** after you add a page to it.

**2. Copy the logical name for `PageName`.**

1. In the app designer, select the page under **All other pages**.
2. The pane on the right shows the logical name under **Name**. Is the pane collapsed? Select the arrow at the top right to expand it.
3. Select the name, copy it and paste it between quotes: `"contoso_orderdetails_1a2b3"`.

![The app designer with a page selected under All other pages and its logical name in the pane on the right](images/page-logical-name.webp)

**Is the page in the navigation?** Then the pane shows the settings of the menu item instead. The **ID** you see there, such as `subarea_0707425c`, is **not** the logical name. In that case, open your solution and copy the **Name** of the page there.

## Record Picker

Opens the app's own lookup window, for one or more tables.

![The Lookup Records window opened from a custom page](images/record-picker.webp)

| Property        | Fill in                                                                      |
| --------------- | ---------------------------------------------------------------------------- |
| `RequestId`     | A variable, for example `ctxPick`                                            |
| `Tables`        | Required. One or more logical names: `"account"` or `"account;contact"`      |
| `DefaultTable`  | Optional. The table shown first                                              |
| `DefaultViewId` | Optional. GUID of the view shown first, see [below](#use-a-view)              |
| `ViewIds`       | Optional. GUIDs of the views that the user can choose, separated by semicolons |
| `AllowMultiple` | `true` to select several records. Default: `false`                           |
| `Filter`        | Optional. Offer only some records, see [below](#offer-only-some-records)     |
| `SearchText`    | Optional. The window opens with this text in the search box                  |
| `HideRecentRecords` | `true` to hide the records that the user opened last. A filter always hides them |

| Output                                          | Contains                                                   |
| ----------------------------------------------- | ---------------------------------------------------------- |
| `SelectedCount`                                 | Number of selected records, 0 when the user cancels        |
| `SelectedId`, `SelectedName`, `SelectedTable`   | The first selected record                                  |
| `SelectedIds`, `SelectedTables`                 | All selected records in the same order, with semicolons    |

**Get the whole record.** Set `OnCompleted`:

```powerfx
If(
    pcfCustomerPicker.SelectedCount > 0,
    UpdateContext({ ctxCustomer: LookUp(Accounts, Account = GUID(pcfCustomerPicker.SelectedId)) })
)
```

**Several records.** `Split(pcfCustomerPicker.SelectedIds, ";")` gives a table with one ID per row.

**Watch out:** `OnCompleted` also runs when the user cancels. Always check `SelectedCount`.

### Use a view

`DefaultViewId` decides which records the user sees first, also in the short list. `ViewIds` decides which views the user can choose under **Advanced**. Fill in the GUID, and add the name as a note:

```powerfx
"00000000-0000-0000-00aa-000010001002 // Active Accounts"
```

The window can start with the records that the user opened last. Those do not have to fit the view. Set `HideRecentRecords` to `true` to leave them out.

To find the GUID, open the view in the app. Copy the part after `viewid=` in the address of the browser. Only system views work, not personal views.

The GUID is the same in every language. It is also the same in test and production when the view gets there with your solution. Did somebody make the view or the table by hand in the other environment? Then the GUID is different there, and `ErrorMessage` tells you that the view does not exist.

You cannot use `'Accounts (Views)'.'Active Accounts'` here. Power Apps only gives the name of the view, and that name can be different for a user with another language.

With a view and a `Filter`, a record must fit both. So put a complicated condition, such as "or" between columns, in the view, and the values of the moment in `Filter`.

### Offer only some records

Write one condition on every line of `Filter`: a column of the table, a comparison and a value. A record must fit every line.

Only the active contacts of the customer that the user chose before:

```powerfx
$"parentcustomerid = {pcfCustomerPicker.SelectedId}
statecode = 0 // Active"
```

| You want | Write | Works for |
| --- | --- | --- |
| This value | `"statecode = 0 // Active"` | All types |
| One of several values | `"contoso_role = 100000001; 100000002 // Lawyer, Notary"` | All types |
| Not this value | `"contoso_role <> 100000003 // Supplier"` | All types |
| More or less | `"revenue >= 100000"`, also `>`, `<` and `<=` | Numbers and dates |
| A part of the text | `"name contains Contoso"` | Text |
| The start of the text | `"name starts with A"` | Text |
| Empty or filled in | `"emailaddress1 is empty"`, `"emailaddress1 is not empty"` | All types |
| The last 30 days | `"createdon >= today - 30"` | Dates |
| Records of the current user | `"ownerid = me"` | Lookups |

With several tables, put the table and a point in front: `"contact.statecode = 0"`. A table without a condition shows all its records.

How to write the value:

- **Column:** the logical name, in lower case. You find it in the properties of the column.
- **Choice:** the number. For yes/no, use 1 and 0. For a choice with several values, one match is enough.
- **Lookup:** the ID of the row.
- **Number:** with a point, such as `1250.50`. From Power Fx: `Text(ctxAmount, "0.00", "en-US")`.
- **Date:** `today`, `today + 7` or `2027-01-31`. From Power Fx: `Text(ctxDate, "yyyy-mm-dd")`. The time of a record does not matter.
- **Text:** capitals do not matter. A semicolon always starts a new value.
- **Note:** everything after a space and `//`.

Good to know:

- `<>` also gives the records where the column is empty. Add a line with `is not empty` to leave them out.
- Is a value possibly empty? Then leave the line out, because an empty value is a mistake:

  ```powerfx
  If(IsBlank(ctxCustomerId), "", $"parentcustomerid = {ctxCustomerId}")
  ```

- A mistake never opens the window without the filter. `Status` becomes `Failed`, and `ErrorMessage` names the line and tells you how to fix it.
- You cannot combine different columns with "or". [Use a view](#use-a-view) for that. Do you miss something? [Tell us](https://github.com/PowerThomas/model-driven-toolkit/issues).
- A filter helps the user to choose. It is not security: use security roles to protect records.

## Side Pane Manager

Opens a page in a pane next to your custom page and manages that pane.

![An account form in a side pane next to a custom page](images/side-pane-manager.webp)

Choose the operation first:

| `Operation`                             | Effect                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Open or reuse (default)                 | Opens the page in the pane with this `PaneId`. Creates the pane if needed |
| Update                                  | Changes title, width or badge. Blank and 0 leave a value as it is         |
| Select, Close                           | Acts on the pane with this `PaneId`                                       |
| Expand pane area, Collapse pane area    | Acts on the whole pane area                                               |

Then choose what to open:

| `PageType`            | Also fill in                                                             |
| --------------------- | ------------------------------------------------------------------------ |
| Custom page (default) | `PageName`, and optionally `TableName` and `RecordId`                    |
| Table form            | `TableName` and `RecordId`; blank `RecordId` is a new record. Optional: `FormId` |
| Table view            | `TableName`, optionally `ViewId`                                         |
| Dashboard             | Optionally `DashboardId`                                                 |
| Web resource          | `PageName`, optionally `WebResourceData`                                 |

**Example: show the selected customer.**

| Property    | Value                                         |
| ----------- | --------------------------------------------- |
| `RequestId` | `ctxPane`                                     |
| `PaneId`    | `"customerDetails"`                           |
| `PageType`  | `'ModelDrivenToolkit.SidePaneManager.PageType'.Tableform` |
| `TableName` | `"account"`                                   |
| `RecordId`  | `pcfCustomerPicker.SelectedId`                |
| `Title`     | `"Customer"`                                  |
| `PaneWidth` | `440`                                         |

`OnSelect` of the button: `UpdateContext({ ctxPane: Text(GUID()) })`

Other properties:

| Property                 | Effect                                                               |
| ------------------------ | -------------------------------------------------------------------- |
| `PaneIcon` \*            | Icon of the pane, for example `"WebResources/contoso_icon.svg"`      |
| `CanClose` \*            | Shows a close button. Default: `true`                                |
| `HideHeader` \*          | Hides the title and close button. Default: `false`                   |
| `AlwaysRender` \*        | Keeps the page active behind another pane. Default: `false`          |
| `KeepBadgeOnSelect` \*   | Keeps the badge when the user opens the pane. Default: `false`       |
| `SelectOnOpen`           | Brings the pane to the front. Default: `true`                        |
| `Badge`, `BadgeCount`    | Unchanged, None, Dot or Count, with the number for Count             |

\* Only used when the pane is created. Close the pane first to change it.

| Output           | Contains                                                                       |
| ---------------- | ------------------------------------------------------------------------------ |
| `ResultPaneId`   | The pane that was changed                                                      |
| `OpenPaneIds`    | All open panes with semicolons, including panes of Microsoft or other solutions |
| `SelectedPaneId` | The pane in front                                                              |
| `IsExpanded`     | Whether the pane area is expanded                                              |

**Watch out:**

- Side panes only work in a web browser. Microsoft [does not support them](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/create-app-side-panes) in the mobile app.
- Always give `PaneId` a fixed value. With a blank `PaneId`, every request opens another pane.
- A pane that is reused gets the new `Title` and `PaneWidth`. Blank and 0 leave them as they are.
- `OnCompleted` means that the operation is done, not that the user closed the pane. The platform has no event for that. The next operation refreshes `OpenPaneIds`.
- A close button **on the page inside the pane** needs its own Side Pane Manager on that page, with `Operation` = Close and the same `PaneId`.

## Page Dialog

Opens a page over your custom page, in the center or at the side.

![A new record form in a side dialog over a custom page](images/page-dialog.webp)

| Goal                               | `PageType`            | Also fill in                                |
| ---------------------------------- | --------------------- | ------------------------------------------- |
| Open a custom page                 | Custom page (default) | `PageName`. Also `TableName` when that page closes with `Back()`, see below |
| Open a custom page for a record    | Custom page           | `PageName`, `TableName` and `RecordId`      |
| Create a record                    | Table form            | `TableName`; leave `RecordId` blank. Optional: [default values](#fill-in-a-new-record) |
| Create a record in a short form    | Quick create form     | `TableName`. Optional: [default values](#fill-in-a-new-record) |
| Edit a record                      | Table form            | `TableName`, `RecordId`, optionally `FormId` |
| Open a web resource                | Web resource          | `PageName`, optionally `WebResourceData`    |
| Open a custom page and use its answer | Custom page       | `PageName`; put [Dialog Result](#dialog-result) on that page |
| Open a generative page and use its answer | Generative page | The page ID in `PageName`                  |

| Property                             | Fill in                                                     |
| ------------------------------------ | ----------------------------------------------------------- |
| `RequestId`                          | A variable, for example `ctxDialog`                         |
| `OpenAs`                             | Side dialog (default) or Center dialog                      |
| `Title`                              | Optional title                                              |
| `DialogWidth`, `DialogHeight`        | Blank or 0 uses the default size                            |
| `DialogWidthUnit`, `DialogHeightUnit` | Pixels (default) or Percent                                |
| `DefaultValues`                      | Optional. Columns that are already filled in, see [below](#fill-in-a-new-record) |
| `ParentTableName`, `ParentRecordId`  | Optional. The record that the new one belongs to            |
| `TabName`                            | Optional, for a table form. The logical name of the tab it opens on |

**Example: create a work order.** Set `PageType` to `'ModelDrivenToolkit.PageDialog.PageType'.Tableform`, `TableName` to `"contoso_workorder"` and `RequestId` to `ctxDialog`. `OnSelect` of the button:

```powerfx
UpdateContext({ ctxDialog: Text(GUID()) })
```

`OnCompleted` of the dialog:

```powerfx
If(
    !IsBlank(pcfWorkOrderDialog.SavedRecordId),
    Notify("Created: " & pcfWorkOrderDialog.SavedRecordName, NotificationType.Success)
);
Refresh('Work Orders')
```

### Fill in a new record

With a table form or a quick create form, you can fill in columns before the user starts. The user can still change them.

**From a parent record.** Set `ParentTableName` to `"account"` and `ParentRecordId` to the ID of the account. The form fills in the lookup to that account, and the columns that are [mapped](https://learn.microsoft.com/en-us/power-apps/maker/data-platform/map-entity-fields) in the relationship. Try this first, because you don't have to name any column.

**With your own values.** Write one column on every line of `DefaultValues`:

```powerfx
$"contoso_name = {txtName.Value}
contoso_type = 100000001 // Corporate
contoso_account = {pcfCustomerPicker.SelectedId}"
```

| Type of column | Write | From Power Fx |
| --- | --- | --- |
| Text | `contoso_name = New request` | The text itself |
| Choice | The number: `contoso_type = 100000001 // Corporate` | |
| Choices | `contoso_skills = 100000001; 100000002` | |
| Yes/no | `1` or `0` | The value itself, `true` and `false` also work |
| Number | With a point: `1250.50` | `Text(ctxAmount, "0.00", "en-US")` |
| Date | `2027-01-31` | `Text(ctxDate, "yyyy-mm-dd")` |
| Date and time | `2027-01-31 14:30` | `Text(ctxDate, "yyyy-mm-dd hh:mm")` |
| Lookup | The ID of the record. The control finds the name | `Text(ThisItem.Account)` |
| Lookup to more tables | `contoso_customer = account: <ID>` | |
| Lookup to a user | `me` for the current user, for example `ownerid = me` | |

- A line without a value fills in nothing. So you don't need `If` for a value that can be blank.
- A mistake never opens the form. `Status` becomes `Failed`, and `ErrorMessage` names the line and tells you how to fix it.
- The column must be on the form. The form skips a value for any other column, without a message.
- The user must be able to read the record of a lookup.

### Quick create

The short form opens at the side of the app. `OpenAs`, `Title` and the size have no effect on it.

It only works for a table that allows it. Open the table, select **Properties** > **Advanced options** and turn on **Leverage quick-create form if available**. Also add the table and its quick create form to the app.

The user can choose **Save & Create New** and make several records. `SavedRecordId` is the first one. `SavedRecordIds` has them all, with semicolons.

### Use the answer of a page

**Example: use the answer of a page.** The page in the dialog can return an answer. The control gives it to you as `ResultText`. This works the same for a custom page and a generative page. `OnCompleted` of the dialog:

```powerfx
If(
    !IsBlank(pcfApproval.ResultText),
    With(
        { result: ParseJSON(pcfApproval.ResultText) },
        Notify(Text(result.action) & ": " & Text(result.reason), NotificationType.Success)
    )
)
```

Text comes through as it is, so then you don't need `ParseJSON`.

- **Custom page:** send the answer with [Dialog Result](#dialog-result).
- **Generative page:** return the value in the code, as below. You can ask the AI agent for it. A number, yes/no value, object or list becomes JSON.

```typescript
dataApi.setPageOutput?.({ action: "approved", reason });
await (window as any).Xrm.Navigation.navigateBack();
```

**Read the record in the custom page that opens.** Use `Param("recordId")` and `Param("entityName")` there.

**Watch out:**

- **Closing does not mean saving.** `OnCompleted` runs whenever the dialog closes. Only a **new** record fills `SavedRecordId`, `SavedRecordName`, `SavedRecordTable` and `SavedRecordIds`. After **Cancel** they are blank.
- **Check for an answer.** `ResultText` is blank when the page returned nothing. Never treat a closed dialog as a yes.
- **An answer counts once the page has sent it.** A generative page that stores an answer but stays open still returns it when the user closes it with X. So store it at the moment the user decides, and close the dialog right after it.
- **A Cancel button on the custom page:** `Back()` closes the dialog only when it was opened with a `TableName` or a `RecordId`. Without both nothing happens. A page that needs no record can use the name of any table.
- A wrong `TabName` gives no error. The form then opens on its first tab.
- A wrong `PageName` gives no error. Nothing opens and the control reports `Completed`. If "nothing happens", check the name first, and whether the page is [part of the app](#open-a-custom-page).

## Dialog Result

Returns an answer from a custom page that is open in a dialog, and closes that dialog. Put this control on the page **in** the dialog. The page that opens the dialog uses [Page Dialog](#page-dialog) and reads the answer from its `ResultText`.

![A custom page with time slots in a dialog over another custom page](images/dialog-result.webp)

| Property     | Fill in                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| `RequestId`  | A variable, for example `ctxSend`                                          |
| `ResultText` | The answer. Plain text, or `JSON()` when you return more than one value     |

**Example: approve with a reason.** Set `RequestId` to `ctxSend` and `ResultText` to `ctxAnswer`. `OnSelect` of the Approve button:

```powerfx
UpdateContext({
    ctxAnswer: JSON({ action: "approved", reason: inpReason.Text }),
    ctxSend: Text(GUID())
})
```

`inpReason` is a modern text input. Does your input have no `Text`? Then use `Value`.

That is all. The control delivers the answer and then closes the dialog. The page that opened it reads the answer in `OnCompleted` of **its** Page Dialog. See [how to read it](#page-dialog).

**Watch out:**

- **Do not use `Back()` in the same button.** It can close the page before the answer has left. Dialog Result closes the dialog itself, after the opening page has confirmed the answer.
- Make a center dialog at least 380 pixels high. A custom page is at least 320 pixels high, so a lower dialog gets a scroll bar.
- Do your follow-up work on the opening page. The page in the dialog is gone once the answer is delivered, so its own `OnCompleted` may not run.
- Set `OnFailed`. When the answer cannot be delivered, the dialog stays open.
- `ResultText` cannot be blank, because blank means that the user closed the dialog without an answer.
- `IsAvailable` is false when the page was not opened by Page Dialog, for example from the navigation. Use it to hide the buttons.
- The answer goes only to the page that opened this dialog, not to other tabs. It is not stored. Do not use it as proof of an approval: save decisions that matter in Dataverse.

## Message Dialog

Shows a message with one button, or an error. The user must close it before they can go on.

![A message with the title Order saved and the button Got it, next to an error with a Show Details link](images/message-dialog.webp)

**Choose the right way to tell something:**

| What you want | Use |
| --- | --- |
| A short message that does not stop the user | `Notify` in Power Fx |
| A message that stays when the user goes to another page | [App Notification](#app-notification) |
| A question with two answers | `Confirm` in Power Fx |
| Something the user must read first | Message Dialog |
| An error with technical details for support | Message Dialog, with `DialogType` Error |

| Property      | Fill in                                                                  |
| ------------- | ------------------------------------------------------------------------ |
| `RequestId`   | A variable, for example `ctxMessage`                                     |
| `DialogType`  | Message (default) or Error                                               |
| `Message`     | The text. In a message, `Char(10)` starts a new line                     |
| `Title`       | Optional, only for a message                                             |
| `ButtonText`  | Optional, only for a message. Blank shows OK                             |
| `DialogWidth` | Optional, only for a message. In pixels. The height follows the text     |
| `Details`     | Optional, only for an error. Technical text for a log file               |

**Example: tell what happens next.** Set `Title` to `"Order sent"`, `Message` to `"Your manager gets a message to approve it."` and `ButtonText` to `"Got it"`. `OnSelect` of the button:

```powerfx
UpdateContext({ ctxMessage: Text(GUID()) })
```

`OnCompleted` runs when the user closes the dialog, for example to go back:

```powerfx
Back()
```

**Example: show an error when saving fails.** Set `DialogType` to Error, `Message` to `"The order could not be saved. Try again, or send the log file to support."` and `Details` to `ctxDetails`. `OnSelect` of the button:

```powerfx
IfError(
    Patch(Orders, Defaults(Orders), { Name: txtName.Value }),
    UpdateContext({ ctxDetails: FirstError.Message, ctxError: Text(GUID()) }),
    Notify("Saved", NotificationType.Success)
)
```

**Watch out:**

- The error dialog does not show `Details`. The user selects **Show Details** and then **Download Log File**. So put what the user must know in `Message`. The app always shows **Show Details**, also without `Details`.
- An error shows all its text without line breaks, and its title is always **Error**.
- The button, the cross and Escape all give `OnCompleted`. Use `Confirm` when you need to know what the user chose.
- Opens a second message while the first is open? Then `ErrorCode` is `BUSY`.

## App Notification

Shows a message at the top of the app. It stays when the user opens another page, or when your page closes. It can also have a button that opens a record or page.

![A green bar at the top of the app with the text Order saved and the button Open order. The user is already on another page](images/app-notification.webp)

**App Notification or `Notify`?** Take `Notify` in Power Fx first. It needs no control. Use App Notification when the message must stay after your page closes, for example **Saved** after a wizard, or when the user must be able to open the result.

| Property         | Fill in                                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| `RequestId`      | A variable, for example `ctxNotify`                                                  |
| `Operation`      | Show (default) or Clear                                                              |
| `Level`          | Information (default), Success, Warning or Error                                     |
| `Message`        | The text                                                                             |
| `SecondsVisible` | Optional. The message goes away after this time. Blank or 0 keeps it                 |
| `CanClose`       | Shows a close button. Default: `true`                                                |
| `ActionText`     | Optional. The text of a button in the message. Also fill in what it opens, see below   |
| `PageName`       | Only with `ActionText`. The logical name of a custom page                            |
| `TableName`      | Only with `ActionText`. The table of the record                                      |
| `RecordId`       | Only with `ActionText`. The record                                                   |

**Example: tell that a record is saved, with a button to open it.** Set `Level` to Success, `Message` to `"Order saved"`, `ActionText` to `"Open order"`, `TableName` to `"contoso_order"` and `RecordId` to `ctxOrderId`. `OnSelect` of the button:

```powerfx
UpdateContext({ ctxOrderId: Text(Patch(Orders, Defaults(Orders), { Name: txtName.Value }).Order) });
UpdateContext({ ctxNotify: Text(GUID()) })
```

Must the page close after that? Do it in `OnCompleted`, so the message is there first:

```powerfx
Back()
```

**What the button opens.** Fill in `PageName` for a custom page, or `TableName` and `RecordId` for a record. With all three, the custom page gets the record. The page must be [part of the app](#open-a-custom-page). It opens the page in place of the page that the user is on, and removes the message.

**Watch out:**

- There is one message of this control at a time, in the whole app. A new one replaces it. With more messages, the app only shows how many there are. Messages of the app itself still count, such as the one in a developer environment.
- `OnCompleted` runs when the message is shown, not when the user closes it or selects the button. The button cannot run a formula, because your page can be closed by then.
- With `CanClose` false, also use `SecondsVisible`, a button or Clear. Otherwise the user cannot remove the message.
- The message moves the page down a little, the same as `Notify`.
- Select the button yourself once. With a wrong `PageName`, the message looks right, but the app says **Page not found** after the click.
- After a refresh of the browser, the message is gone.

## Busy Overlay

Blocks the whole app and shows a message while something is running.

![The app is blocked by an overlay with a message](images/busy-overlay.webp)

| Property     | Fill in                                                          |
| ------------ | ---------------------------------------------------------------- |
| `IsBusy`     | A variable, for example `ctxBusy`. The overlay shows while it is true |
| `Message`    | Text under the spinner                                           |
| `MaxSeconds` | Safety limit. Blank or 0 means 60 seconds                        |

`OnSelect` of the button:

```powerfx
UpdateContext({ ctxBusy: true });
IfError(
    PlanVisitFlow.Run(pcfWorkOrderDialog.SavedRecordId),
    Notify(FirstError.Message, NotificationType.Error)
);
UpdateContext({ ctxBusy: false })
```

`IfError` makes sure that you handle the error, after which the last line switches the overlay off.

After `MaxSeconds` the overlay closes by itself, sets `HasTimedOut` and runs `OnTimeout`. The action itself is not stopped. The overlay comes back only after `IsBusy` has been false. Set `MaxSeconds` higher than the longest time you expect.

**Watch out:** use one Busy Overlay per page.

## File Saver

Saves base64 content as a file, for example a PDF that a flow returns. For a file that already has a URL, use `Download()`.

| Property    | Fill in                                                                    |
| ----------- | -------------------------------------------------------------------------- |
| `RequestId` | A variable, for example `ctxFile`                                          |
| `FileName`  | Name including the extension: `"work-order.pdf"`                           |
| `Content`   | Base64 text, a data URI, or `JSON(Image1.Image, JSONFormat.IncludeBinaryData)` |
| `MimeType`  | For example `"application/pdf"`. Not needed when `Content` is a data URI   |
| `Mode`      | Save (default) or Open                                                     |

**Example: download a PDF from a flow.** The flow returns a text output named `content`. Set `Content` to `ctxContent`. `OnSelect` of the button:

```powerfx
UpdateContext({ ctxContent: GetWorkOrderPdf.Run(pcfWorkOrderDialog.SavedRecordId).content });
UpdateContext({ ctxFile: Text(GUID()) })
```

**Watch out:**

- With `Mode` = Open, always set `MimeType`. Without it the browser downloads the file. The browser also decides whether it can show the file at all.
- `OnCompleted` means that the browser received the file, not that the user kept it.

## Complete example: schedule a service visit

This example uses six of the controls. A service coordinator finds a customer, keeps the details in view, creates a work order, chooses a time for the visit and downloads the paperwork. The time is chosen on a second custom page, which opens in a dialog and returns the answer.

![The demo page after planning: the chosen time is shown and the customer is open in a side pane](images/demo-page.webp)

| Control              | Properties                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pcfCustomerPicker`  | `RequestId`: `ctxPick`<br>`Tables`: `"account"`                                                                                                                                 |
| `pcfCustomerPane`    | `RequestId`: `ctxPane`<br>`PaneId`: `"customerDetails"`<br>`PageType`: Table form<br>`TableName`: `"account"`<br>`RecordId`: `pcfCustomerPicker.SelectedId`<br>`PaneWidth`: `440` |
| `pcfWorkOrderDialog` | `RequestId`: `ctxDialog`<br>`PageType`: Table form<br>`TableName`: your work order table<br>`Title`: `"New work order"`<br>`DialogWidth`: `640`                                 |
| `pcfTimeDialog` | `RequestId`: `ctxTime`<br>`PageName`: the logical name of the page **Choose a time**<br>`OpenAs`: Center dialog<br>`Title`: `"Choose a time"`<br>`DialogWidth`: `460`<br>`DialogHeight`: `380` |
| `pcfBusy`            | `IsBusy`: `ctxBusy`<br>`Message`: `"Planning the visit..."`<br>`MaxSeconds`: `30`                                                                                               |
| `pcfPdf`             | `RequestId`: `ctxFile`<br>`FileName`: `"work-order.pdf"`<br>`MimeType`: `"application/pdf"`<br>`Content`: your base64 text                                                      |

| Button          | `OnSelect`                                                                 | `DisplayMode`                                                                          |
| --------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Choose customer | `UpdateContext({ ctxPick: Text(GUID()) })`                                 | `DisplayMode.Edit`                                                                     |
| Show details    | `UpdateContext({ ctxPane: Text(GUID()) })`                                 | `If(pcfCustomerPicker.SelectedCount > 0, DisplayMode.Edit, DisplayMode.Disabled)`      |
| New work order  | `UpdateContext({ ctxDialog: Text(GUID()) })`                               | `If(pcfCustomerPicker.SelectedCount > 0, DisplayMode.Edit, DisplayMode.Disabled)`      |
| Plan visit      | `UpdateContext({ ctxTime: Text(GUID()) })`                      | `If(IsBlank(pcfWorkOrderDialog.SavedRecordId), DisplayMode.Disabled, DisplayMode.Edit)` |
| Download PDF    | `UpdateContext({ ctxFile: Text(GUID()) })`                                 | `If(ctxPlanned, DisplayMode.Edit, DisplayMode.Disabled)`                               |

`OnCompleted` of `pcfTimeDialog` starts the planning, but only if there is an answer:

```powerfx
If(
    !IsBlank(pcfTimeDialog.ResultText),
    UpdateContext({ ctxSlot: pcfTimeDialog.ResultText, ctxPlanned: false, ctxBusy: true })
)
```

**The page Choose a time** has a radio group `radTimeSlot`, a button and one control:

| Control        | Properties                                              |
| -------------- | ------------------------------------------------------- |
| `pcfTimeSlot`  | Dialog Result<br>`RequestId`: `ctxSend`<br>`ResultText`: `ctxAnswer` |

`OnSelect` of its button **Confirm**:

```powerfx
UpdateContext({ ctxAnswer: radTimeSlot.Selected.Value, ctxSend: Text(GUID()) })
```

The demo has no real planning. A timer with `Start` = `ctxBusy` and `Duration` = `6000` stands in for it. Its `OnTimerEnd`:

```powerfx
UpdateContext({ ctxBusy: false, ctxPlanned: true })
```

## Something does not work

| What you see                                   | Check                                                                                                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Nothing happens in Studio                      | Test in the published model-driven app. Studio has no app around the page                               |
| Nothing happens in the app                     | Does the button change the same variable that `RequestId` uses? Is `Visible` true? Is `Width` above 0?  |
| It works once and then stops                   | Use `Text(GUID())` and not a fixed value. The control only reacts to a new value                         |
| The dialog does not open and there is no error | Is the page [added to the app](#open-a-custom-page), and is the app published? Is `PageName` the exact logical name, and not the display name or a `subarea_` ID? |
| The pane says "Page not found" | The same checks as for the dialog |
| Every click opens another pane                 | Give `PaneId` a fixed value                                                                             |
| My change is not visible in the app            | Publish the page **and** the app, then refresh the browser twice                                        |
| The dialog closes but `ResultText` is blank | Does the button in the dialog start Dialog Result, without `Back()`? Do both pages have the controls of version 1.1.0 or newer? |
| I see no **Code** tab in Studio                | Turn on code components, see [Install](#install)                                                         |
| I want to know what went wrong                 | Show `ErrorCode` and `ErrorMessage` in a text control for a moment                                      |

**Plan a fallback.** Microsoft does not support calling the dialog, side pane and progress methods from a code component, so an update can block them. For a page that must always open, use `IsAvailable`:

```powerfx
If(
    pcfWorkOrderDialog.IsAvailable,
    UpdateContext({ ctxDialog: Text(GUID()) }),
    Navigate('Order Details')
)
```
