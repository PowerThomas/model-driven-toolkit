# Architecture and API coverage

This page is mainly about Custom Page Controls, because they need the most from the platform. The [modules](modules.md) page shows all parts. The other modules work like this:

| Module          | How it reaches the platform                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Form Actions    | The form context that Power Apps gives to an event handler                                                                   |
| Command Actions | The form or list that Power Apps gives to a command, and the Client API                                                      |
| Form Blocks     | `parent.Xrm.Page`, the route Microsoft documents for an HTML web resource on a form. Only in `core/host/platform-access.ts`  |
| Form Controls   | The PCF API only, no Client API. React and Fluent come from Power Apps                                                        |
| Page Templates  | Power Fx only. Approval with answer also uses Dialog Result                                                                  |

## Reference implementations

Source inspected 2026-12-26. These demonstrate different approaches, not a proof of current runtime compatibility. No upstream code copied.

| Project                                                                                                                                            | Source observations                                                                                                                                                                                                | Reuse as design inspiration                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [PowerThomas/NativeDialogControl](https://github.com/PowerThomas/NativeDialogControl/tree/2e252e2ebe0f5823f01f767c5ec2ea2556fc33a6) (MIT)          | Headless standard PCF calls the exposed alert/confirm/error APIs and publishes event outputs for Power Fx.                                                                                                         | Familiar maker-facing output pattern; keep native UI. Use a request ID rather than visibility as execution signal, separate cancel, close and failure.                                                                                                                                                                                               |
| [PowerThomas/PowerAppsCustomPagesLib](https://github.com/PowerThomas/PowerAppsCustomPagesLib/blob/main/powtho_jslib_v1.js#L152)                    | Existing model-driven JavaScript command uses native `Xrm.Navigation.navigateTo` with page and dialog options, awaits completion, then optionally refreshes the form/ribbon or grid, or navigates to the overview. | Preferred native navigation baseline, requested by Thomas in the earlier design. Compare identical target and options from a supported model-driven command and the new custom-page PCF. Let makers choose their own Power Fx refresh after dialog close; do not imply saving or auto-save the opener. This source is not proof of PCF host support. |
| [MPowerUp/CustomDialogLauncher](https://github.com/MPowerUp/mpowerup-pcf/tree/ab6a75c3bcfd961786927ded83bf812055ee88d6/CustomDialogLauncher) (MIT) | A Boolean launch trigger and undocumented `context.navigation.navigateTo` access through an untyped cast; fixed center sizing, four page types, reset on promise fulfillment.                                      | Prefer probing the navigation method on the real PCF context first, if an experiment is authorized. Use narrow typed adapter, caller-supplied options, structured results, no assumption that an entity list supports a modal. No silent repeat on render.                                                                                           |
| [mselmy/power-dialog](https://github.com/mselmy/power-dialog/tree/39b0ae2e7cdc143a4014743c0f9ca570d5537ccb) (MIT)                                  | Separate JavaScript form library and headless React PCF exchange JSON with `postMessage`; origin option and listener cleanup.                                                                                      | Optional response channel can solve native custom-page data-return limitation. Do not copy broad parent-window messaging or form-specific design; require exact origin, peer binding, request correlation, schema and payload bounds, timeout and cleanup. Avoid any DOM traversal or forced dialog close.                                           |
| [VinnyDyn/LookupOnSidePane](https://github.com/VinnyDyn/LookupOnSidePane/tree/74e5e138be886dca0c51c02f643b51b69c0d3f3c) (GPL-3.0)                  | Gets `Xrm.App.sidePanes` through an untyped Xrm cast, creates and navigates to a selected lookup record.                                                                                                           | Side-pane operations are feasible in some model-driven PCF hosts; no proof of custom-page availability. Independently implement; do not copy GPL code.                                                                                                                                                                                               |
| [XrmJs](https://github.com/yopowerrepos/freemium/tree/main/yopower_components/yopower_xrmjs) (GPL-3.0)                                             | A generic bridge by Vinicius Basile. Calls the global `Xrm` directly from a PCF in custom pages, with JSON inputs.                                                                                                 | Evidence that this route is used in custom pages. Independently implemented; no GPL code copied. We expose typed properties instead of JSON.                                                                                                                                                                                                         |

Additional upstream source: Microsoft's [Power Platform PCF best practices](https://github.com/microsoft/power-platform-skills/blob/main/plugins/pcf/references/pcf-best-practices.md) explicitly warns against unsupported host context, parent-window and global Xrm shortcuts. Keep this guidance in mind for the compatibility decision.

## Target API inventory

Based on current Microsoft Client API docs, with gaps explicitly marked. Do not invent runtime support by adding a type declaration.

### navigateTo

| Page type    | Inputs to model                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| custom       | name, entityName?, recordId? (GUID)                                                                                                                                              |
| generative   | pageId, entityName?, recordId?, data? (requires configured parameters)                                                                                                           |
| entityrecord | entityName, entityId?, formId?, createFromEntity?, data?, relationship?, isCrossEntityNavigate?, isOfflineSyncError?, processId?, processInstanceId?, selectedStageId?, tabName? |
| entitylist   | entityName, viewId?, viewType?                                                                                                                                                   |
| dashboard    | dashboardId?                                                                                                                                                                     |
| webresource  | webresourceName, data? (string)                                                                                                                                                  |

Use target 1 for inline and target 2 for dialog. Use position 1/2 for centered/side dialog, title and numeric or unit-based width/height. Validate page-specific target combinations against Learn; in particular entity lists open inline only with navigateTo. Confirm dashboard behavior separately. Maintain a distinct app side-pane navigation path where entity lists are explicitly documented.

Native return semantics: inline -> navigation resolution without data; dialog -> promise resolves on close. A create-mode entity record can return savedEntityReference; a generative page can return returnValue; ordinary custom-page dialogs do not provide arbitrary payloads, so Dialog Result adds one (see [Answer from a custom page](#answer-from-a-custom-page)). Treat a custom-page close without data as closed, not saved or canceled. See [navigateTo reference](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto).

### Side panes

- Collection methods: createPane, getPane, getAllPanes, getSelectedPane; state 0/1 to collapse/expand.
- Creation arguments: paneId, title, imageSrc, canClose, hideHeader, isSelected, width, hidden, alwaysRender, keepBadgeOnSelect. Microsoft [release notes 2406](https://learn.microsoft.com/en-us/power-platform/released-versions/common-data-service/monthly-2406) also describe isResizable; test before exposing.
- Instance operations: navigate, select, close; properties title, paneId (identity), canClose, imageSrc, width, hidden, alwaysRender, keepBadgeOnSelect, badge. Dot, count and image badge semantics per Learn. Do not make read-only fields writable or conflate collection state with pane hidden.
- Supported side-pane host is the model-driven browser, not native mobile players.
- No documented side-pane close event. Explicit close is directly acknowledged. For manual X, optional low-frequency, bounded reconciliation of the relevant pane ID (or explicitly verified cooperative target event) must be labeled derived; no DOM listeners. Stop observation on destroy.
- A side pane stays open after navigate resolves. Do not treat navigate as a closure callback.

References: [collection](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-sidepanes), [instance](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-appsidepane), [create options](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app/xrm-app-sidepanes/createpane), [examples](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/create-app-side-panes).

## Decisions

Approved by Thomas on 2026-12-26.

1. **Scope.** Only what Power Fx cannot do. Full-page navigation, URLs, URL downloads and confirmation stay in Power Fx.
2. **Platform access.** Undocumented access from PCF is accepted, confined to `core/host/platform-access.ts` and registered centrally as `EXC-0001`. The central lint rule rejects it in any other file.
3. **Names.** Controls are named after what the maker gets. The word "Xrm" is not used in control or solution names.
4. **Small controls** share one core, so each has a short property list.

### Route order

| Feature              | First         | Then          | Why                                                                                                                                                                                                                        |
| -------------------- | ------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lookup with a filter, search text or without recent records | Client API | None | The PCF method does not document these options. |
| Lookup, file         | PCF `context` | Client API    | The PCF methods are documented. The second route is used only if the first says it is not implemented.                                                                                                                     |
| Page dialog          | Client API    | PCF `context` | The Client API method is documented. The PCF method is not, and is [reported](https://dianabirkelbach.wordpress.com/2021/04/10/issue-with-the-pcf-navigation-api/) as unsupported. It is used only if the first is absent. |
| Close, side panes, progress | Client API | none | PCF has no equivalent.                                                                                                                                                                                                     |

A dialog request uses exactly one route, so a page can never open twice.

### Behavior

- Inputs are read and validated before anything opens.
- Each request gives one result and one event. Results after the control is removed are ignored.
- Events are raised after the host has read the outputs, so a handler should see the new result. Confirmed with Record Picker in a published app.
- A new side pane is removed again if its page cannot load.
- No business data is stored, logged or sent elsewhere. Only a random link ID stays in the session storage of the tab while a custom page dialog is open. There are no runtime dependencies.

### Answer from a custom page

A custom page in a dialog runs in its own frame, with the same origin as the page that opened it. Tested on 2026-12-28: the two pages do not share a window, but a `BroadcastChannel` reaches from one to the other. It also reaches **every other tab** of the same origin, so one fixed channel name would mix up answers.

`core/dialog-link.ts` therefore gives every dialog its own channel:

1. Page Dialog creates a random ID, listens on a channel with that ID and puts the ID in `sessionStorage`. Frames in the same tab share that storage; other tabs do not.
2. Dialog Result reads the ID when the page starts, and sends the answer on that channel.
3. Page Dialog confirms the answer. Only then does Dialog Result close the dialog with `navigateBack`, so the answer cannot get lost.
4. When the dialog closes or the browser refreshes, Page Dialog closes the channel and removes the ID. A nested dialog restores the ID of the dialog below it.

Only standard browser APIs are used: no DOM access and no `postMessage` to a window. Only closing the dialog uses the Client API, through `platform-access.ts`. Code on the same origin could read the ID, so the answer is input from a user and not proof of a decision.

### Known limits

- `pcf-scripts` merges the generated types of all controls in one project. `tests/repository.test.ts` therefore compares each control with its own manifest.
- `pcf-scripts` runs its own ESLint only with a local configuration. That step is off, because the central gate already lints everything with stricter rules.
- `Filter`, `SearchText` and `HideRecentRecords` of Record Picker only use the Client API, because the PCF method does not document them. Without the Client API the request fails, so users never choose from an unfiltered list.

## Host tests

Run these in a published model-driven app in a non-production environment. Tests in this repository use a simulated host and do not replace them.

Results for 0.2.0, managed solution, desktop browser, 2026-12-27:

- [x] The solution imports as an upgrade and Studio updates all five controls. Nothing opens on page load.
- [x] `IsAvailable` is true for each control in the published app.
- [x] Page Dialog: custom page as side dialog (40%) and center dialog (600 by 400), with a record; existing record and empty form of a table; close with X, Escape and the button on the page.
- [x] Page Dialog: a width above 100% gives `INVALID_REQUEST`.
- [x] Side Pane Manager: custom page, table view and dashboard; `PaneWidth`, `PaneIcon`, badges, background pane, update, select, collapse, expand, close, and reuse of a pane.
- [x] Side Pane Manager: an unknown `PaneId` gives `PANE_NOT_FOUND`.
- [x] Record Picker: one record, several records from two tables, and cancel (0.1.0); empty `Tables` gives `INVALID_REQUEST`.
- [x] Busy Overlay: closes when `IsBusy` becomes false, after `MaxSeconds`, and when the user leaves the page.
- [x] File Saver: text (0.1.0), PDF and PNG are downloaded; invalid content gives `INVALID_REQUEST`.

- [x] Page Dialog: a new record in a table form returns `SavedRecordId` and `SavedRecordName`.

Results for 0.2.1, same environment and date:

- [x] Busy Overlay: `OnTimeout` sees `HasTimedOut` as true.
- [x] Side Pane Manager: a closed pane is gone from `OpenPaneIds`.
- [x] Record Picker: `SelectedTables` gives `account;contact` for two records from two tables.
- [x] File Saver: `Mode` = Open with `MimeType` = application/pdf opens a new tab.
- [x] Side Pane Manager: a page inside a pane closes that pane with its own control. The pane can be opened again afterwards.
- [x] Page Dialog: web resource and generative page open in a side dialog and complete after closing. The test pages do not show what they receive, so passing `WebResourceData` and the record was not confirmed.

Results for 1.0.0, same environment and date:

- [x] The solution imports as an upgrade from 0.2.1 and Studio updates all five controls.
- [x] Page Dialog: a new record returns `SavedRecordId` in lower case without braces, `SavedRecordName` and `SavedRecordTable`.
- [x] Short check of the other four controls: select a record, open a pane, download a file, show and close the progress indicator.

Results for 1.1.0, published app, desktop browser, 2026-12-28:

- [x] Studio updates all five existing controls from 1.0.0.
- [x] Page Dialog: a generative page returns an object and `ResultText` contains it as JSON in `OnCompleted`.
- [x] Page Dialog: closing the generative page with X without an answer leaves `ResultText` blank, also after an earlier answer.
- [x] Page Dialog: when the generative page stored a value and the user then closes it with X, the value is still returned.
- [x] Dialog Result: a custom page returns JSON, the dialog closes and `ResultText` contains it in `OnCompleted` of Page Dialog. With and without a record.
- [x] Dialog Result: closing the custom page with X without an answer leaves `ResultText` blank, also after an earlier answer.
- [x] Dialog Result: `IsAvailable` is false when the page is opened directly, also after leaving the app with an open dialog.

- [x] Complete example: choosing a time in a center dialog (460 by 380) returns the text, starts the progress indicator and shows the chosen time.

Not tested for 1.1.0: `OnFailed` of Dialog Result when the opening page is gone.

The JSON, X and `IsAvailable` checks ran on a separate test build with the same code, before the release package existed. The complete example ran on a local build of `main` with a higher version number for Page Dialog; see the finding about equal version numbers.

Results for 2.0.0, published app, desktop browser, 2026-12-29. A local build of the same code with version 1.9.1:

- [x] The new solution imports next to `ModelDrivenToolkit` 1.1.0.
- [x] All six controls move to the new names with the steps in the maker guide, and keep their settings.
- [x] After the move, the pages depend on the new solution only.
- [x] Complete example with the new controls: select a customer, open the side pane, save a form in a dialog, get a time slot back from a dialog, and show the progress indicator.

Not tested for 2.0.0: downloading with File Saver, and deleting the old solution. The code of the controls did not change.

Results for 2.3.0, published app, desktop browser, 2026-12-31. A local build of the same code with version 2.2.901:

- [x] The solution imports as an upgrade from 2.1.902. Studio updates the existing controls and imports Message Dialog.
- [x] Message Dialog, message: title, two lines of text, own button text and width. Also with only a text.
- [x] Message Dialog, error: with and without `Details`.
- [x] `OnCompleted` runs once after the button, the cross and Escape.
- [x] `Title` with an error, `Details` with a message, and an empty `Message`: `INVALID_REQUEST` with the fix, and nothing opens.
- [x] Side Pane Manager, Record Picker and Page Dialog still open their pane, lookup and quick create form.

Not tested for 2.3.0: the mobile app.

Results for 2.2.0, published app, desktop browser, 2026-12-31. A local build of the same code with version 2.1.902:

- [x] Page Dialog, quick create form: `DefaultValues` with text, a number, a choice, yes/no, a date, a date with a time, a lookup, a customer column with a contact, `me` and an empty line. The form shows every value.
- [x] Page Dialog, quick create form: a parent record fills in the lookup and the customer column. Cancel completes without a record. **Save & Create New** and then **Save and Close** gives two IDs in `SavedRecordIds`.
- [x] Page Dialog, table form: opens on `TabName` with default values and a parent, and returns the saved record.
- [x] Page Dialog: a wrong column, a wrong date and a table without quick create give a message, and nothing opens.
- [x] Page Dialog on a page that was made with an older version: the dialog opens after **Update** and returns its answer.
- [x] Side Pane Manager: a pane that is reused gets the new title and width. With unsaved changes in the pane, that happens after the user discards them.
- [x] Record Picker: filter with search text, and the message for a wrong choice.
- [x] The code that changed for the stricter rules, in Choice Buttons and Form Actions: select a button, show a tab, filter a choice and filter a lookup.

Not tested for 2.2.0: the mobile app, and a time zone west of Greenwich.

Results for 2.1.0, published app, desktop browser, 2026-12-30. A local build of the same code with versions 2.0.901 and 2.0.902:

- [x] Studio updates the existing controls and shows the new properties of Record Picker.
- [x] `Filter` on one table and on two tables with their own conditions, also in the advanced lookup window.
- [x] Several values, `<>` with the ID of a row, `me`, and a filter of two lines from the maker guide in Studio.
- [x] Four tables at the same time with `contains`, `starts with`, a choices column and a number, and with dates, `is empty` and `is not empty`.
- [x] `%` and `_` in a text are normal characters.
- [x] `SearchText`: the window opens with the results.
- [x] A wrong column, a wrong choice, a wrong comparison, a wrong date and an empty value: `INVALID_REQUEST` with the line and the fix, and no window opens.
- [x] Without a filter, the picker works as before.

Not confirmed for 2.1.0: `HideRecentRecords`. The lookup window showed no recent records in the test environment, with and without this property.

### Findings

- **Unknown view.** Found for 2.1.0: `lookupObjects` with a view that does not exist opens a window that stays on "Loading...", without an error. Record Picker reads the view first. That takes one short request, only when a view is filled in.
- **Blocks in a side pane.** Found for Form Blocks 0.1.3: next to a form in a side pane, `parent.Xrm.Page` is the form of the main page, or has no form when that page is a list. So a block compares the table and the record ID with its own parameters, and does nothing when they differ. A new record next to another new record of the same table looks the same; that is accepted. Form Actions gets its form from the event, so it does not have this problem. The form designer does have a real form, so the Stepper needs no example there.
- **Required columns in a hidden section.** Found for Form Blocks 1.2.0: Power Apps saves a record when a required column is empty and all its fields are hidden. It does run On Save. So an Accordion does not close a section with an empty required column, and a Tab List stops the save and goes to that tab.
- **A hidden section stops its web resource.** Found for Form Blocks 1.2.0: when a section is hidden, the page of a block in it ends, and it starts again when the section is back. So a block removes its handlers on `pagehide` and shows the fields that it had hidden, and Accordion and Tab List keep their choice in `sessionStorage`. On another tab of the form, the page of a block keeps running.
- **The window of another block.** Found for Form Blocks 1.2.0: `getContentWindow` of a web resource that is not visible yet stays pending. A block looks for itself among all web resources, so it must never wait for the others.
- **Which part hides a field.** An Accordion or Tab List only shows a field again that it hid itself, so a field that a rule hides stays hidden. The form does not tell when a rule hides a field that is already hidden. That is the exception in the guide.
- **The form designer.** `setVisible` of a block also works in the form designer, but the designer does not save it. **Show hidden** shows the fields. So the blocks do not need to know where they are.
- **The space around a block.** A web resource of one row is 49 pixels high, with 18 pixels of space around it. The form XML has no smaller height. Changing it in the page of the app is not supported, so the blocks do not do that.
- **Status reason with a control.** Found for Form Controls: on `statuscode`, a control gets the reasons of all states. Saving a reason of another state fails with "State code or status code is invalid". The form designer does not offer controls for this column.
- **Recent records and views.** Found for 2.1.0: the recent records in the lookup window do not follow `defaultViewId` or `viewIds`. With a view of inactive records, the window still listed active ones. `disableMru` removes that list. Record Picker leaves this choice to the maker, because a view was already possible in 2.0.0; a filter always hides them.
- **Views in Power Fx.** Found for 2.1.0: `'Accounts (Views)'.'Active Accounts'` holds the GUID of the view, but a page cannot read it. `Text` and a text property of a control get the name, which the page stores when the maker adds the table. `GUID`, `Value` and `JSON` do not accept a view, and `JSON({v: view})` gives `{}`. In the source of Power Fx, text is the only conversion. The name can differ per language, so Record Picker asks for the GUID. A dataset property could read the GUID with `getViewId`, but it would also load records.
- **Filters.** Found for 2.1.0: `ne` in FetchXML also returns rows where the column is empty. There is no operator for "not on this date", so Record Picker builds it from three conditions. `begins-with` also reads `%` as any text, so text is always escaped.
- **Publisher.** Found for 2.0.0: Dataverse refuses to change the publisher of an installed managed solution, and refuses a control whose name another publisher already uses, whatever the prefix. So the publisher, the prefix and the names are final after the first release.
- **A regex of the maker.** The browser can hang on a regex with a mistake, and the engineering standards do not allow a regex from a setting. So `form-actions/safe-regex.ts` reads the expression itself and never makes a `RegExp` of it. It follows all possible places in the text at the same time, so the time grows with the length of the text and not faster. The limits are 1,000 signs of text, repeats up to 1,000, and two repeats inside each other. A test compares it with the regex of JavaScript on thousands of texts.
- **Leftover dependency.** Found for 2.0.0: after deleting all code components from a page and publishing it, Dataverse still reported the page as dependent on the old solution. The dependency went away after publishing the page with another code component on it.
- **Equal version numbers.** Found for 1.1.0: importing a solution does not replace a control whose version number is already installed. A development environment with a pre-release Page Dialog 1.1.0 kept that build after importing the 1.1.0 release, so Dialog Result found no link ID and stayed unavailable. Give every build that is imported somewhere its own control version.
- **Closing a dialog with `Back()`.** Found for 1.1.0: Power Fx `Back()` closed a custom page dialog only when it was opened with a `recordId`. Without one it did nothing, five times out of five, whatever the title or width. `Xrm.Navigation.navigateBack()` closed it without a record, so Dialog Result uses that. Microsoft's method list and type definitions do not mention `navigateBack` (checked 2026-12-28), so the daily watch cannot guard it. If it disappears, `IsAvailable` of Dialog Result becomes false. Found for Page Templates 0.3.0: an `entityName` without a `recordId` is enough for `Back()` to close the dialog. Command Actions always sends it.
- **Names of formulas.** Found for Page Templates 0.3.0: Power Apps knows every custom page of the environment by its name, so a named formula cannot have the name of a page. A formula `Steps` gave "that name is already used for a NamedValue" because there was a page with that name. So templates use names such as `WizardSteps`.
- **Combo box in a narrow container.** Found for Page Templates 0.3.0: a modern input has a minimum width of 320 pixels. In a narrower container it is cut off, and a combo box then opens its list over another field. Set `LayoutMinWidth`.
- **A failed `Patch` before a `;`.** Power Fx goes on with the next formula after an error. The template puts the lines inside the `IfError` of the order, so a failed order never gets lines.
- **Property names.** Canvas merges a PCF property named `Width`, `Height` or `Icon` with its own property. In 0.1.0 the size of the control became the size of the dialog or pane, and `Icon` showed the icon list of Studio. Fixed in 0.2.0; `tests/repository.test.ts` rejects such names.
- **Studio.** Studio reports the PCF lookup, file and navigation methods as present. `IsAvailable` stays based on the methods themselves: requiring the Client API would switch off the PCF route when it is needed most.
- **First outputs.** Outputs stay blank until a control notifies the host. Since 0.2.0 every control reports once at the start.
- **Wrong page name.** `navigateTo` and `navigate` succeed for a custom page that does not exist, so the controls report `Completed`. A pane shows "Page not found"; a dialog shows nothing. The controls cannot detect this from the result.
- **Event timing.** In 0.2.0 `OnTimeout` ran before `HasTimedOut` was updated. Fixed in 0.2.1 in the same way as the other controls.
- **Reusing a pane.** Until 2.1.0, Open or reuse did not change the title and width of a pane that was already open. Since 2.2.0 it does.
- **Quick create.** Found on 2026-12-31 in a published app: `openForm` with `useQuickCreateForm` resolves after Cancel with `savedEntityReference` = null, and after **Save & Create New** with every saved record. For a table without quick create, it opens the full form in place of the page and resolves at once with a record without an ID. Page Dialog checks `IsQuickCreateEnabled` first.
- **Default values.** Found on the same day: a form ignores a column that does not exist, although Microsoft writes that it gives an error. It also does not save a value for a column that is not on the form. A lookup without a name shows "(No Name)". A `tabName` that does not exist opens the first tab. `getEntityMetadata` gives the tables of a lookup in `Targets`, and those of a customer or owner column only in `attributeDescriptor.Targets`. Neither is documented.
- **Message and error dialog.** Found on 2026-12-31 in a published app: both resolve once, also after Escape. A message keeps line breaks and its height follows the text. An error shows its text on one line, and its details only in the log file. A message also opens on top of a dialog. Two at the same time open on top of each other, so the control refuses the second. The documented PCF methods work on a custom page: they call the methods of the app and pass on the width.
- **App notification.** Found on the same day, for #8: the message bar of the app moves the page down by 35 pixels. It stays when the user opens another page or closes a dialog, its button keeps working, and a timer can remove it. With more than one message, the bar only shows "You have 2 notifications".
- **State of an app notification.** The app loads a control again each time that a page opens, so a variable in the module does not survive. App Notification keeps the ID of its message in `sessionStorage`. So another page, or the same page opened again, can replace or clear the message. A timer does keep working after its page closed. Clearing an ID that is gone gives no error. Tested on December 31, 2026.
- **Closing a pane.** The app removes a pane shortly after `close()`. Since 0.2.1 the control waits up to one second, so `OpenPaneIds` is correct.
- **Record ids.** A saved record came back as `{5E5B...}`, while Record Picker returned plain lower case. Since 0.2.2 both controls return the plain form.
- **Opening a file.** Without `MimeType` the browser downloads the file, even with `Mode` = Open. Set `MimeType` to open it.
