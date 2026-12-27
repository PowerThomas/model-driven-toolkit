# Maker guide

## How the controls work

Page Dialog, Side Pane Manager, Record Picker and File Saver all work the same way:

1. Fill in the properties. Changing them never starts anything.
2. Give `RequestId` a new value to run the operation once: `UpdateContext({ varRequest: Text(GUID()) })`.
3. Handle the result in `OnCompleted` or `OnFailed`.

The value that `RequestId` has when the page opens is ignored, so a page never opens a dialog by itself. While an operation is running, a new request fails with `BUSY`.

Every control has these outputs:

| Output               | Meaning                                                                               |
| -------------------- | ------------------------------------------------------------------------------------- |
| `IsAvailable`        | The app offers this operation. Only meaningful in the published app, not in Studio.   |
| `Status`             | `Idle`, `Completed` or `Failed`                                                       |
| `CompletedRequestId` | The request that the result belongs to                                                |
| `ErrorCode`          | `INVALID_REQUEST`, `CAPABILITY_UNAVAILABLE`, `BUSY`, `PANE_NOT_FOUND` or `HOST_ERROR` |
| `ErrorMessage`       | Explanation, with the name of a wrong property                                        |

Test in the published app. In Studio, Page Dialog, Record Picker and File Saver report `IsAvailable` = true, because Studio offers the methods without a working app behind them.

Do not set `Visible` to false. The control shows nothing by itself, and a hidden control may not run. A new control is 200 by 200 on the page. Move it to an empty spot or make it smaller. Its own `Width` and `Height` do not affect the dialog or pane.

## Page Dialog

`PageType` is Custom page, Table form, Web resource or Generative page.

| Goal                                | Properties                                                   |
| ----------------------------------- | ------------------------------------------------------------ |
| Custom page beside the current page | `PageName`, `OpenAs` = Side dialog, `DialogWidth` = 450      |
| Custom page with a record           | also `TableName` and `RecordId`                              |
| New record in a dialog              | `PageType` = Table form, `TableName`; leave `RecordId` blank |
| Edit a record in a specific form    | also `RecordId` and `FormId`                                 |

The opened custom page reads its record with `Param("recordId")` and `Param("entityName")`.

`OnCompleted` runs when the dialog closes. It also runs when the page does not exist, because the platform reports no error for a wrong `PageName`. **Closing does not mean saving.** Only a new record in a table form returns `SavedRecordId`, `SavedRecordName` and `SavedRecordTable`. A custom page cannot return a value; let it save to Dataverse and refresh the data in `OnCompleted`.

## Side Pane Manager

| Operation        | Effect                                                                        |
| ---------------- | ----------------------------------------------------------------------------- |
| Open or reuse    | Opens the page in the pane with this `PaneId`. Creates the pane if needed.    |
| Update           | Changes title, width or badge. Blank, 0 and Unchanged leave a value as it is. |
| Select, Close    | Acts on the pane with this `PaneId`.                                          |
| Expand, Collapse | Acts on the whole pane area.                                                  |

A pane can also show a table view or dashboard. `OnCompleted` means that the operation is done, not that the pane was closed. With a wrong `PageName`, the pane itself shows "Page not found". The platform has no event for a user closing a pane; the next operation refreshes `OpenPaneIds`. That list can contain panes of Microsoft or other solutions, for example `AgentAssistSidePanel`.

Give `PaneId` a fixed value, for example `details`. With a blank `PaneId`, every request opens another pane.

A close button on the page inside a pane needs its own Side Pane Manager, with `Operation` = Close and the same `PaneId`. A button that closed the test page in a dialog did nothing in a pane.

`PaneIcon`, `CanClose`, `HideHeader`, `AlwaysRender` and `KeepBadgeOnSelect` apply only when a pane is created.

## Record Picker

Set `Tables` to one or more logical names, for example `account;contact`. In `OnCompleted`:

```powerfx
If(
    CustomerPicker.SelectedCount > 0,
    UpdateContext({ varCustomer: LookUp(Accounts, Account = GUID(CustomerPicker.SelectedId)) })
)
```

`SelectedCount` is 0 when the user cancels. With `AllowMultiple`, use `Split(CustomerPicker.SelectedIds, ";")`. `SelectedTables` gives the table of each record in the same order.

## Busy Overlay

This control has no `RequestId`. Bind `IsBusy` to a variable:

```powerfx
UpdateContext({ varBusy: true });
Patch(Orders, varOrder, { Status: varStatus });
UpdateContext({ varBusy: false })
```

The indicator blocks the whole app. It closes by itself after `MaxSeconds` (60 by default), sets `HasTimedOut` and runs `OnTimeout`. Use one Busy Overlay per page.

## File Saver

`Content` accepts base64, a data URI, or the result of `JSON(Image1.Image, JSONFormat.IncludeBinaryData)`. Set `FileName` including the extension. `OnCompleted` means that the browser received the file, not that the user kept it. With `Mode` = Open, the browser decides whether it shows or downloads the file.
