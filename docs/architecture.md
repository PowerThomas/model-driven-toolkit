# Architecture and API coverage

## Reference implementations

Source inspected 2026-12-26. These demonstrate different approaches, not a proof of current runtime compatibility. No upstream code copied.

| Project | Source observations | Reuse as design inspiration |
| --- | --- | --- |
| [PowerThomas/NativeDialogControl](https://github.com/PowerThomas/NativeDialogControl/tree/2e252e2ebe0f5823f01f767c5ec2ea2556fc33a6) (MIT) | Headless standard PCF calls the exposed alert/confirm/error APIs and publishes event outputs for Power Fx. | Familiar maker-facing output pattern; keep native UI. Use a request ID rather than visibility as execution signal, separate cancel, close and failure. |
| [PowerThomas/PowerAppsCustomPagesLib](https://github.com/PowerThomas/PowerAppsCustomPagesLib/blob/main/powtho_jslib_v1.js#L152) | Existing model-driven JavaScript command uses native `Xrm.Navigation.navigateTo` with page and dialog options, awaits completion, then optionally refreshes the form/ribbon or grid, or navigates to the overview. | Preferred native navigation baseline, requested by Thomas in the earlier design. Compare identical target and options from a supported model-driven command and the new custom-page PCF. Let makers choose their own Power Fx refresh after dialog close; do not imply saving or auto-save the opener. This source is not proof of PCF host support. |
| [MPowerUp/CustomDialogLauncher](https://github.com/MPowerUp/mpowerup-pcf/tree/ab6a75c3bcfd961786927ded83bf812055ee88d6/CustomDialogLauncher) (MIT) | A Boolean launch trigger and undocumented `context.navigation.navigateTo` access through an untyped cast; fixed center sizing, four page types, reset on promise fulfillment. | Prefer probing the navigation method on the real PCF context first, if an experiment is authorized. Use narrow typed adapter, caller-supplied options, structured results, no assumption that an entity list supports a modal. No silent repeat on render. |
| [mselmy/power-dialog](https://github.com/mselmy/power-dialog/tree/39b0ae2e7cdc143a4014743c0f9ca570d5537ccb) (MIT) | Separate JavaScript form library and headless React PCF exchange JSON with `postMessage`; origin option and listener cleanup. | Optional response channel can solve native custom-page data-return limitation. Do not copy broad parent-window messaging or form-specific design; require exact origin, peer binding, request correlation, schema and payload bounds, timeout and cleanup. Avoid any DOM traversal or forced dialog close. |
| [VinnyDyn/LookupOnSidePane](https://github.com/VinnyDyn/LookupOnSidePane/tree/74e5e138be886dca0c51c02f643b51b69c0d3f3c) (GPL-3.0) | Gets `Xrm.App.sidePanes` through an untyped Xrm cast, creates and navigates to a selected lookup record. | Side-pane operations are feasible in some model-driven PCF hosts; no proof of custom-page availability. Independently implement; do not copy GPL code. |
| [XrmJs](https://pcf.gallery/xrmjs/) | Gallery describes a generic Xrm client API bridge; repository source could not be verified in this pass. | Broader scope is attractive but arbitrary method/script execution is not needed for this control. |

Additional upstream source: Microsoft's [Power Platform PCF best practices](https://github.com/microsoft/power-platform-skills/blob/main/plugins/pcf/references/pcf-best-practices.md) explicitly warns against unsupported host context, parent-window and global Xrm shortcuts. Keep this guidance in mind for the compatibility decision.

## Target API inventory

Based on current Microsoft Client API docs, with gaps explicitly marked. Do not invent runtime support by adding a type declaration.

### navigateTo

| Page type | Inputs to model |
| --- | --- |
| custom | name, entityName?, recordId? (GUID) |
| generative | pageId, entityName?, recordId?, data? (requires configured parameters) |
| entityrecord | entityName, entityId?, formId?, createFromEntity?, data?, relationship?, isCrossEntityNavigate?, isOfflineSyncError?, processId?, processInstanceId?, selectedStageId?, tabName? |
| entitylist | entityName, viewId?, viewType? |
| dashboard | dashboardId? |
| webresource | webresourceName, data? (string) |

Use target 1 for inline and target 2 for dialog. Use position 1/2 for centered/side dialog, title and numeric or unit-based width/height. Validate page-specific target combinations against Learn; in particular entity lists open inline only with navigateTo. Confirm dashboard behavior separately. Maintain a distinct app side-pane navigation path where entity lists are explicitly documented.

Native return semantics: inline -> navigation resolution without data; dialog -> promise resolves on close. A create-mode entity record can return savedEntityReference; a generative page can return returnValue; ordinary custom-page dialogs do not provide arbitrary payloads. Treat a custom-page close without data as closed, not saved or canceled. See [navigateTo reference](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-navigation/navigateto).

### Side panes

- Collection methods: createPane, getPane, getAllPanes, getSelectedPane; state 0/1 to collapse/expand.
- Creation arguments: paneId, title, imageSrc, canClose, hideHeader, isSelected, width, hidden, alwaysRender, keepBadgeOnSelect. Microsoft [release notes 2406](https://learn.microsoft.com/en-us/power-platform/released-versions/common-data-service/monthly-2406) also describe isResizable; test before exposing.
- Instance operations: navigate, select, close; properties title, paneId (identity), canClose, imageSrc, width, hidden, alwaysRender, keepBadgeOnSelect, badge. Dot, count and image badge semantics per Learn. Do not make read-only fields writable or conflate collection state with pane hidden.
- Supported side-pane host is the model-driven browser, not native mobile players.
- No documented side-pane close event. Explicit close is directly acknowledged. For manual X, optional low-frequency, bounded reconciliation of the relevant pane ID (or explicitly verified cooperative target event) must be labeled derived; no DOM listeners. Stop observation on destroy.
- A side pane stays open after navigate resolves. Do not treat navigate as a closure callback.

References: [collection](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-sidepanes), [instance](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app-appsidepane), [create options](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/reference/xrm-app/xrm-app-sidepanes/createpane), [examples](https://learn.microsoft.com/en-us/power-apps/developer/model-driven-apps/clientapi/create-app-side-panes).

### Implementation boundary

1. **Headless PCF adapters**: minimal StandardControls for Page Navigator and Side Pane Manager (one solution, shared typed core), manifest typed inputs and request ID, bound/output response ID, operation state, scalar and structured result outputs, safe error fields. See [maker property contract](maker-experience.md). Normal scenarios must be configurable without JSON; optional advanced JSON only for complex nested API inputs. Validate entire request before any effect. Do not hide based on Visible if doing so prevents the component running; provide a tiny accessible status representation optionally, no React runtime needed. Use documented output notifications and test event timing in the actual custom page. Capture each new request ID once; never trigger on initial blank input, layout updates or repeated output propagation. Cancel/ignore late callbacks after destroy.
2. **Typed core**: discriminated union for operations and page types; exact validation, allowlisted calls, no eval, no unbounded dynamic reflection; no `any`, no sensitive console logging. Structured errors CAPABILITY_UNAVAILABLE, INVALID_REQUEST, PANE_NOT_FOUND, BUSY, HOST_ERROR. Validate GUIDs, reject unknown operation fields, bound request sizes. Preserve native option shapes where possible; distinguish failed vs completed vs closed. Prefer no persistent data, external network or runtime dependencies.
3. **Host port**: dependency-injected narrow interfaces. All official/context-supported methods remain supported paths. For native custom-page dialog hosting, first investigate whether runtime context exposes navigateTo, as the community example indicates. For side panes investigate a narrow model-driven host adapter. Direct global or undocumented methods remain unsupported in PCF even if usable in one release. Fail closed if capability missing; no iframe traversal, no private DOM or undocumented internal platform stores. Approval and central, scoped exception must precede shipping an unsupported path.
4. **Responses**: each command has exactly one terminal result; request ID makes repeated identical commands and multiple component instances unambiguous. Either serialize commands per instance or implement a bounded queue with explicit semantics. Separate events for native dialog dismissal, confirm/cancel where the API exposes it, operation errors, and explicit/observed pane close. Callback result must be readable in Power Fx before handler evaluation. For page-to-page custom payload round trips, independently evaluate a cooperating target PCF and explicit origin/sender/correlation checks, or a governed Dataverse request/response record carrying a GUID via native navigation. Do not transmit business data via browser storage, arbitrary origins or URL tricks. Extra transport is opt-in and not a prerequisite for native completion.
5. **Compatibility and release**: use centralized pinned standards, lockfiles, strict lint/format/typecheck/tests/audits/secrets and production build. Adopt PCF Solution Checker where applicable. Build managed artifact using supported CLI/solution tools; gate releases on verification of the same commit/artifact. No deployment until environment/publisher and test app authorized. Do not modify the central policy or existing controls to bypass linting.

## Acceptance matrix

- [ ] Establish native baseline using PowerAppsCustomPagesLib from a supported model-driven form/command on the same target custom page, record ID and side-dialog options. Verify completion separately from business save. Compare NativeDialogControl for the headless callback and maker output pattern, then repeat from the published custom-page PCF to isolate host limitations.
- [ ] Published model-driven web app with two custom pages; opener PCF triggers native inline/centered/side dialog and returns completion. Close via target Back(), X, and error path; native custom-page result doesn't imply success of target business action.
- [ ] Supported real-context alert, confirmation true/false, and error dialog; no commands when in maker/test harness runtime without capability.
- [ ] All documented page types and legal options, tests for invalid GUID, invalid sizes/units/target options, missing target and absent runtime capability; no dangerous arbitrary method name.
- [ ] Create two named app panes, navigate both to a custom page, select, get/all/selected, update properties, badge, expand/collapse, close and handle missing/duplicate IDs. Verify min 300px target content responsiveness, hidden versus collapsed, alwaysRender lifecycle and manual X semantics. Test forms/lists/web resources/generative targets where available.
- [ ] No re-execution for repeated ID, layout update, multiple quick renders, or stale response; separate result correlation across multiple controls/nested dialogs. Exactly one terminal notification; test rejected promise, synchronous throw, unmount and a pending operation. No unnecessary timers or listeners.
- [ ] Optional JSON round trip in both directions; malformed input, missing peer, origin/source mismatch, wrong request ID, replay, timeout, cancellation, nested windows. Never leak business data or log payloads.
- [ ] Same gate locally and CI with actual PCF compilation (not a synthetic generic TS build); negative tests prove enforcement; cross-repository private workflow works, protected branch; managed solution artifact verifies before publication. Test live platform behavior separately from mocks.

Status: comparison, requirements and property-first maker contract complete. Runtime approach, implementation, live Studio/runtime test and release remain pending.
