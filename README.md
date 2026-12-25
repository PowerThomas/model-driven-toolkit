# PCF Navigation Manager

A lightweight, headless PCF navigation toolkit for Power Fx makers who need native model-driven app navigation from a custom page. This is a new private project, not a change to [NativeDialogControl](https://github.com/PowerThomas/NativeDialogControl).

**Status:** implementation planned; platform integration and release not yet validated. The experimental host access decision is open. Do not claim that custom-page-to-dialog or side-pane navigation from PCF is officially supported.

## Intended maker experience

One solution, focused components with a shared typed core: **Page Navigator** and **Side Pane Manager**. Configure normal inputs in the Power Apps Studio property pane, with choices, flags, numbers, descriptions and defaults. Bind dynamic inputs using ordinary Power Fx.

For example, configure Page Navigator with:

| Property | Value |
| --- | --- |
| Page type | Custom page |
| Custom page name | contoso_details |
| Open as | Side dialog |
| Title | Details |
| Width | 450 pixels |
| Record ID | Selected record GUID from Power Fx |
| Request ID | `varNavigationRequest` |

A maker's button then only needs this formula:

```powerfx
Set(varNavigationRequest, Text(GUID()))
```

Set the control's dialog-closed event to refresh the relevant data; handle errors separately. Closing does not inherently imply saving. No JSON required for normal usage. Optional advanced JSON is reserved for genuinely nested, dynamic API parameters. Typed outputs, ordinary Power Fx callbacks and a zero-JSON first-run recipe are part of the acceptance criteria. Property names are provisional.

See [maker experience and property contract](docs/maker-experience.md) for all proposed inputs, outputs, events, and API limitations.

## Scope

- Navigation: inline, centered modal, side dialog and native app side panes. Cover all documented `navigateTo` page types and page-specific options, including custom and generative pages, entity records/lists, dashboards and HTML web resources. Reject unsupported target/type combinations.
- Native side panes: create, navigate, select, close, retrieve by ID, retrieve selected pane, list panes, expand/collapse, resize, hide/show, update supported properties and badge. Respect the web-only host and documented API options; distinguish app side pane from side dialog.
- Callbacks: return success, error, and completion with a correlation ID. Dialog completion is distinct from inline navigation completion. Native custom-page dialog completion has no arbitrary return value; generative pages and record-create dialogs have documented specific return values. Explicit PCF pane-close operations return completion; close via the native X is a separate observation problem, not an available native event.
- Supplemental native navigation methods (alerts, confirms, errors, forms, web resources, URL and file opening) are secondary scope. Reuse the supported PCF navigation surface wherever available.
- Optional structured custom-page input/output beyond native parameters is a separate, explicitly secured feature, not a claim about native callbacks.
- No new third-party dependencies unless needed, no external services, no arbitrary code evaluation, no touching the host DOM, no private storage of business data.

## Architecture and implementation plan

See [architecture and reference research](docs/architecture.md). Build a small typed navigation contract and mocked platform adapter first. Then integrate the PCF manifest, host capabilities, callbacks and tests. The central [Engineering Standards](https://github.com/PowerThomas/engineering-standards) govern work; a real PCF pilot, caller workflow and managed solution release must be validated. Any unsupported host access must be explicitly approved, isolated and recorded centrally, not silently exempted.

The supported PCF surface does not expose `navigateTo` or `sidePanes`. Microsoft documents these on model-driven Client API, not as supported PCF APIs. A compatibility experiment may use a method present at runtime, but it can stop working after a platform update. Do not deploy without a published test model-driven app and an agreed compatibility policy.

## References

- [PCF API reference](https://learn.microsoft.com/en-us/power-apps/developer/component-framework/reference)
- [Native custom-page navigation](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/navigate-to-custom-page-examples)
- [navigateTo](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto)
- [App side panes](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/create-app-side-panes)
