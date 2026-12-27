# Model-Driven Toolkit

PCF controls for custom pages that add the model-driven experiences Power Fx cannot provide. Makers configure normal properties. No JSON, no JavaScript.

**Main rule:** if Power Fx can do it, it does not belong here.

| Need                                           | Use                   |
| ---------------------------------------------- | --------------------- |
| Open a view, form or custom page full screen   | `Navigate`            |
| Open a URL                                     | `Launch`              |
| Download a file from a URL                     | `Download`            |
| Ask for confirmation                           | `Confirm`             |
| Open a page as a center or side dialog         | **Page Dialog**       |
| Open, update, select or close an app side pane | **Side Pane Manager** |
| Select records in the native lookup window     | **Record Picker**     |
| Show the native progress indicator             | **Busy Overlay**      |
| Save or open a file from base64 text           | **File Saver**        |

**Status:** 1.0.0. All five controls were tested in a published app on 2026-12-27. See the [host test results](docs/architecture.md#host-tests).

**Upgrading from 0.1.0:** `Width`, `Height` and their units on Page Dialog are now `DialogWidth`, `DialogHeight`, `DialogWidthUnit` and `DialogHeightUnit`. `Width` and `Icon` on Side Pane Manager are now `PaneWidth` and `PaneIcon`. Set them again after the upgrade. Also set the size of each control on the page: Studio can reset its `Width` to 0.

## Quick start

1. Import the solution and add **Page Dialog** to a custom page. Name it `OrderDialog`.
2. Set `PageName` to the logical name of your page, for example `contoso_orderdetails`.
3. Set `RequestId` to `varOrderDialog`.
4. Set `OnSelect` of a button:

```powerfx
If(
    OrderDialog.IsAvailable,
    UpdateContext({ varOrderDialog: Text(GUID()) }),
    Navigate('Order Details')
)
```

5. Set `OnCompleted` of the dialog to what must happen after closing, for example `Refresh(Orders)`.

The `Navigate` branch is the supported fallback: if the platform ever blocks the dialog, users still reach the page full screen.

All properties and examples are in the [maker guide](docs/maker-experience.md).

## Support and early warning

Microsoft documents these app features for model-driven client scripts, but does not support calling the dialog, side pane and progress methods from a PCF control. A platform update can remove that access. Three measures limit the impact:

- **One place to fix.** Only `core/host/platform-access.ts` touches the platform.
- **Fallback.** `IsAvailable` tells the maker in advance, and `OnFailed` reports a refusal at runtime.
- **Daily watch.** A scheduled workflow checks Microsoft's documentation and published type definitions. It opens an issue when something changes, including when PCF gains official support.

The watch cannot see an undocumented change in the running platform. That requires an automated test in a real environment.

## Development

```sh
npm ci
npm run test:ci
python .engineering/engineering.py verify
```

The [Engineering Standards](https://github.com/PowerThomas/engineering-standards) govern this repository. Access to the global Client API is approved there as `EXC-0001`, for one file and with an expiry date.

The **Package solution** workflow builds the managed and unmanaged solution.

### Release

1. Set the new version in `package.json`, `package-lock.json`, the control manifests and `Solution.xml`.
2. Add `docs/releases/v<version>.md` and merge to `main`.
3. Run the **Package solution** workflow on `main` with **Publish a release** checked. It builds the packages, sets the tag and creates the release.
