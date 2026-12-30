# Command Actions

Command Actions are ready-made JavaScript functions for buttons on a command bar. You choose a function and fill in the parameters. You do not write code.

An update never changes what your existing buttons do. Do you miss something? Tell us in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues).

| Function           | What it does                                                             |
| ------------------ | ------------------------------------------------------------------------ |
| `openSideDialog`   | Opens a custom page or generative page in a dialog on the right side     |
| `openCenterDialog` | Opens a custom page or generative page in a dialog in the middle         |

Do you want to open a custom page full screen? Then you do not need this. Use [`Navigate`](https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/commanding-use-powerfx) in a Power Fx command.

## Install

1. Download `ModelDrivenToolkitCommandActions_managed.zip` from the newest **Command Actions** release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
2. Import it in Power Apps under **Solutions**. It adds one script, `mdt_/commandactions.js`.

## Add a button

The example is a button on a form that opens a page to approve the record.

1. Open the app in the app designer. Check that the page is in the app. It does not have to be in the navigation.
2. Select the table, open the menu with the three dots and choose **Edit command bar** > **Main form**.
3. Choose **New** > **Command** and give it a label.
4. For **Action**, choose **Run JavaScript**.
5. Choose **Add library** and select `mdt_/commandactions.js`.
6. Enter the function: `ModelDrivenToolkit.CommandActions.openSideDialog`
7. Add the parameters, in this order:

   |     | Type           | Value                  |
   | --- | -------------- | ---------------------- |
   | 1   | PrimaryControl |                        |
   | 2   | String         | `contoso_approve_ab12c // page` |
   | 3   | String         | `Approve // title`              |

8. Save and publish.

![The parameters of a button in the command designer](images/command-actions-parameters.png)

Only the first two parameters are required.

## The parameters

|     | Parameter     | Type                              | What to fill in                                                                                                       |
| --- | ------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | Control       | PrimaryControl or SelectedControl | **PrimaryControl** for a button on a form, **SelectedControl** for a button on a view or subgrid                      |
| 2   | Page          | String                            | The logical name of a custom page, or the ID of a generative page                                                     |
| 3   | Title         | String                            | The title of the dialog                                                                                               |
| 4   | Size          | String                            | The width, such as `600px` or `50%`, or the width and height, such as `600px x 400px`                                 |
| 5   | After closing | String                            | `refresh` refreshes the form, view or subgrid, `list` goes to the list of the table, `nothing` does nothing. Without a value it refreshes |
| 6   | Extra input | String | Your own value for the page, such as `approve`, so one page can serve several buttons. See [below](#one-page-for-several-buttons) |

Do you want to skip one in the middle? Add it as String and leave the value empty.

### Say what each value is

Power Apps only shows **Parameter 1**, **Parameter 2** and so on. After a year nobody knows what they mean. So add a note to every value: everything after a space and `//` is ignored.

```text
contoso_approve_ab12c // page
Approve // title
600px x 400px // size
refresh // after closing
approve // extra input
```

Notes are optional. The button works the same without them.

## Button on a view or subgrid

### A button for the selected row

1. Choose **SelectedControl** for the first parameter.
2. Set **Visibility** to **Show on condition from formula**, and use this formula:

   ```powerfx
   CountRows(Self.Selected.AllItems) = 1
   ```

Without this formula the button disappears as soon as the user selects a row. That is how Power Apps works. Select **Create component library to enable Power Fx** in the formula bar first, if you see that text there. Create the button after that: a button from before may not get the option.

### A button that needs no row, such as New

Choose **SelectedControl** and leave **Visibility** on **Show**. The button is there when no row is selected, and disappears when the user selects one. That is right for a button that makes a new record. The page then gets the table, and no record ID.

Do you open your own page to create a record, such as a copy of the template [Steps](page-template-steps.md)? Then also [hide the standard New button](page-template-steps.md#10-hide-the-standard-new-button), so users do not see two.

## What your custom page receives

A custom page reads its inputs with `Param`. It gets the record of the form, or the selected row:

```powerfx
LookUp(Orders, Order = GUID(Param("recordId")))
```

| On the page           | What you get                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------- |
| `Param("recordId")`   | The ID of the record. Blank when no row is selected                                           |
| `Param("entityName")` | The logical name of the table, such as `account`. Use it when one page works for several tables |
| `Param("id")`         | The same as `recordId`                                                                        |
| `Param("etn")`        | The same as `entityName`                                                                      |

Use `recordId` and `entityName`. Microsoft [documents](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto) those two. The short names work too, but they are not documented.

This page works for two tables:

```powerfx
Switch(
    Param("entityName"),
    "account", LookUp(Accounts, Account = GUID(Param("recordId"))).'Account Name',
    "contact", LookUp(Contacts, Contact = GUID(Param("recordId"))).'Full Name'
)
```

## One page for several buttons

Do you have an **Approve** and a **Reject** button? You do not need two pages. Give each button its own **extra input**, parameter 6:

| Button  | Parameter 6                |
| ------- | -------------------------- |
| Approve | `approve // extra input` |
| Reject  | `reject // extra input`  |

A custom page has no input of its own for this. So the extra input comes after the record ID, with a comma: `3f2504e0-…,approve`. Split it on your page:

```powerfx
// The record
GUID(First(Split(Param("recordId"), ",")).Value)

// The extra input: "approve" or "reject"
IfError(Index(Split(Param("recordId"), ","), 2).Value, "")
```

> [!IMPORTANT]
> With an extra input, `GUID(Param("recordId"))` no longer works, because there is more in it than the ID. Change the page first, and then the button. The formulas above also work for a button without an extra input.

**More than one value?** Use commas: `approve,high`. The second value is `Index(…, 3)`.

**Values with a name?** Use JSON, such as `{"action":"approve","priority":"high"}`:

```powerfx
With(
    { input: Param("recordId") },
    Text(ParseJSON(Mid(input, Find(",", input) + 1)).action)
)
```

**A generative page** has its own place for this. JSON arrives as an object in `data`, and other text as `data.value`. The page must be [set up to accept it](https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/generative-page-external-tools).

You can ask the AI agent of the page for it, for example:

```text
Configure this page to accept the input parameters recordId, entityName and data. Data has a property value, which is "approve" or "reject".
```

In the code, the values are in `pageInput`, such as `pageInput?.data?.value`.

Do not use the extra input to protect anything. A user can change it in the browser, so check rights in Dataverse.

## Good to know

- **The form is saved first.** Is something still missing? Then the form shows it and the dialog does not open.
- **Closing is not the same as approving.** The button also refreshes when the user cancels. Let your page save the result in Dataverse.
- **Opening the dialog is supported.** Microsoft documents [this method](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto) for scripts in model-driven apps.

## Something does not work

| What you see                                            | What to do                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| An error that starts with **Command Actions** | The message tells you what to change. |
| An error that the page **did not open** | The logical name is wrong, or the page is not in the app. Power Apps itself says nothing about this, so the function checks it for you. Did you just change the app? Refresh it with Ctrl+F5 first. |
| The button disappears when you select a row             | Set the visibility formula, see [above](#button-on-a-view-or-subgrid).                 |
| The page shows no record after you added an extra input | The page still reads `GUID(Param("recordId"))`, see [above](#one-page-for-several-buttons) |
| The old button is still there after publishing          | Refresh the app with Ctrl+F5. You may have to do it twice.                             |

## Move from PowerAppsCustomPagesLib

`PowerThomas.OpenPage` had 14 parameters. This is where they went:

| `PowerThomas.OpenPage`            | Command Actions                                                      |
| --------------------------------- | -------------------------------------------------------------------- |
| 1. executionContext               | Parameter 1                                                          |
| 2. sourceType                     | Not needed, the function sees where the button is                    |
| 3. pageTitle                      | Parameter 3                                                          |
| 4. pageType                       | Not needed: a name is a custom page, an ID is a generative page      |
| 5. pageLogicalName                | Parameter 2                                                          |
| 6. entityLogicalName              | Not needed, comes from the form or view                              |
| 7. target                         | Dialogs only. For full screen, use `Navigate` in Power Fx            |
| 8. position                       | `openCenterDialog` for 1, `openSideDialog` for 2                     |
| 9 to 12. width, height and units  | Parameter 4, for example `300px x 100%`                              |
| 13. refreshOnClose                | Parameter 5: `refresh`                                               |
| 14. navigateToOverviewOnClose     | Parameter 5: `list`                                                  |

Did your page get a list with commas in `recordId`? Put the part after the ID in parameter 6. The page receives the same text.

Your old buttons keep working. Move them one at a time.

## Tested

Tested on 2026-12-29 and 2026-12-30 in a published model-driven app, desktop browser.

| Test                                                                 | Result                                             |
| -------------------------------------------------------------------- | -------------------------------------------------- |
| Form button, side and center, with and without a size                | The dialog opens with the record of the form       |
| Form with unsaved changes                                            | Saved first, then the dialog opens                 |
| Form with an empty required column                                   | The form shows it, the dialog stays closed         |
| Closing with `refresh` and with `nothing`                            | The form refreshes, or does not                    |
| Generative page by ID                                                | Opens in the dialog                                |
| View without a selected row, and with one row                        | Opens without a record, and with the selected row  |
| Button made in the command designer with the visibility formula      | Stays visible when one row is selected             |
| Two buttons on one custom page, with a word and with JSON            | The page reads the record and the extra input, also full screen |
| Subgrid without a selected row, with one row and with two | Opens without a record, opens with the selected row, and the button is hidden with two rows |
| Subgrid after closing with `refresh`                      | The subgrid shows the changes                      |
| `list` after closing, from a form and from a subgrid      | Goes to the list of the table                      |
| Generative page with an extra input                                  | The page gets the record, the table, and the text or JSON in `data` |
| Wrong size, and a page name with a typo                              | A clear error                                      |

In the mobile app on an iPhone, a button on a form saves the record and opens the page as a dialog.

Tested on 2026-12-30 for version 1.0.0, with a test package of the same code imported over 0.2.0: the existing buttons on a form and a view open the same pages as before, with the record, the title, the size and the extra input.
