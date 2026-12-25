# Maker experience: configure rather than compose JSON

The normal maker journey must feel like configuring a native Power Apps control. A JSON command is **not** required for standard page or pane navigation. The following is the proposed public property contract, not yet implemented or validated in a published custom page.

## One solution, focused components

- **Page Navigator**: open a native page inline, in a centered dialog or a side dialog. Also expose native alert/confirmation/error dialogs in an appropriate focused component if needed.
- **Side Pane Manager**: create/open/reuse, navigate, select, update, inspect and close an app side pane; support collection-level operations.
- Optional **Page Response** component for cooperative custom-page data exchange, if this can be secured and tested.

Share one small TypeScript core and the same host adapter, not duplicate implementations. Both navigator controls are headless by default; the maker keeps their own native buttons, galleries and commands. An optional accessible status/debug display uses only safe metadata. Do not rely on hiding the component using the canvas Visible property if that prevents its lifecycle from running.

## Example: open another custom page as a side dialog

1. Insert **Page Navigator** and rename the instance `navDetails`.
2. Configure ordinary properties in Power Apps Studio (logical property names and display labels are provisional).

| Property | Example |
| --- | --- |
| Page type | Custom page |
| Custom page name | contoso_orderdetails |
| Open as | Side dialog |
| Title | Order details |
| Width | 450 |
| Width unit | Pixels |
| Height | Default |
| Table logical name | contoso_order |
| Record ID | A Power Fx formula bound to the selected record GUID |
| Request ID | `varDetailsRequest` |

3. Set the button's OnSelect to this one Power Fx expression:

```powerfx
Set(varDetailsRequest, Text(GUID()))
```

4. Configure the control's dialog-closed event with normal Power Fx, for example `Refresh(Orders)` or `Notify("Dialog closed")`. For errors, use a separate event and the ErrorMessage output. No JSON or JavaScript necessary.

If the title or selected record changes, bind the value directly using normal Power Fx on that input property. No operation occurs merely because a value or layout changes. A new request ID snapshots the configuration. Validate how custom events and conventional OnChange behave in the actual published host.

## Page Navigator properties

Prefer manifest Enum values with meaningful labels (rather than magic numbers), TwoOptions for flags, numeric width/height and string logical names. Use resource labels/descriptions and valid Power Fx defaults for the Studio experience.

| Concept | Proposed properties |
| --- | --- |
| Trigger | RequestId (text; blank at initialization, change to a fresh GUID per operation) |
| Target | PageType (choice), OpenAs (Inline / Center dialog / Side dialog), Title |
| Destination | CustomPageName, GenerativePageId, EntityName, RecordId, FormId, ViewId, ViewType, DashboardId, WebResourceName |
| Sizing | Width, WidthUnit (Pixels/Percent/Default), Height, HeightUnit |
| Entity record advanced | ProcessId, ProcessInstanceId, SelectedStageId, TabName, IsCrossEntityNavigate, IsOfflineSyncError, plus typed fields for create-from/relationship where practical |
| Complex optional input | AdvancedParametersJson (blank by default), narrowly mapped to nested Client API inputs such as entity record data or generative page data; ordinary properties always remain sufficient for normal cases |
| Output | Status, CompletedRequestId, ErrorCode, ErrorMessage, Result (typed Object output with fixed schema and fields such as SavedRecordId if applicable); optional raw result JSON only for truly variable payloads |
| Events | OnCompleted, OnDialogClosed, OnError; custom events if supported in target host, otherwise documented OnChange with Status/CompletedRequestId. Exactly one terminal operation outcome. |

Inputs not relevant for a configured page type are ignored or rejected consistently; do not make makers fill every possible property. Defaults must map to lawful combinations (e.g. an entity list is inline, not a dialog). Do not promise dynamically hidden manifest properties, dependent dropdowns populated with existing app custom pages, or PCF imperative action functions unless demonstrated as supported. Keeping independent controls focused reduces the static property list. The docs should contain a short configuration recipe for each page type, with sensible defaults.

## Side Pane Manager properties

| Concept | Proposed properties |
| --- | --- |
| Trigger / operation | RequestId and Operation enum (Create, Navigate, CreateOrNavigate, Select, Close, GetPane, GetSelectedPane, GetAllPanes, Update, Expand, Collapse) |
| Pane identity | PaneId (text; supplied by maker for repeatable operations; generated ID returned when blank for create) |
| Target page | Same typed page properties as applicable to side-pane navigation |
| Appearance | PaneTitle, Width (pixels), Icon, CanClose, HideHeader, IsSelected, Hidden, AlwaysRender, KeepBadgeOnSelect, IsResizable (only after runtime validation) |
| Badge | BadgeMode (None / Dot / Count / Image), BadgeCount, BadgeImage |
| Output | Status, CompletedRequestId, ErrorCode, ErrorMessage, ResolvedPaneId, SelectedPaneId, Expanded, Pane (typed descriptor), Panes (typed list if supported by output schema) |
| Events | OnCompleted, OnPaneClosed (explicit close; observed manual close only if verified), OnError |

A normal maker can set PaneId to "orderDetails", Operation to CreateOrNavigate, and configure page name and title. Their button only changes the RequestId. A different button can choose Close for that ID and submit another unique request. A pane already open is reused only for the explicit CreateOrNavigate operation; never unintentionally replace another app's pane. Configurable updates must distinguish unset values from explicit false/zero. Collection-level commands do not require a PaneId.

## Design rules and acceptance

- Primary requirement: common custom page dialog and side pane operations require no JSON composition, parsing, arbitrary method selectors, or scripts.
- Every supported method/option has either a labeled typed property or, for truly complex structures, a documented optional advanced input. Use explicit scalar outputs and a fixed typed object for normal response handling; the maker should not have to call ParseJSON to know a request succeeded.
- Complex input objects cannot be exposed as arbitrary PCF Object input properties: Microsoft documents Object as output-only. Prefer dedicated typed properties; only use the optional JSON input for genuinely dynamic nested metadata. Object output support requires the schema mechanism, to be verified in custom pages.
- The manifest schema is static. Verify Enum selection UI, descriptions, defaults, binding and event timing in the **actual custom page Studio** and published model-driven runtime, not just the local PCF harness. Avoid a giant all-purpose input object.
- Validate a maker can configure the two example scenarios without reading Client API documentation. Bring up understandable configuration errors with property names; never open a page on load or due to a changed title.
- Add a zero-JSON first-run quickstart with screenshots only after actual Studio testing. Document advanced input and callback limits separately, including custom page closure vs data return and side-pane manual close.

Sources: [PCF properties and supported types](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/manifest-schema-reference/property), [manifest events](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/manifest-schema-reference/event), [object output schema example](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/sample-controls/object-output), [custom events](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/events).

The experimental native host capability decision remains open; this maker contract does not authorize or change a central quality exception.
