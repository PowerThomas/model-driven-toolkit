![Model-Driven Toolkit: Record Picker, Side Pane Manager, Page Dialog, Dialog Result, Busy Overlay and File Saver](docs/images/banner.png)

# Model-Driven Toolkit

[![Download: latest release](docs/images/badge-download.svg)](https://github.com/PowerThomas/model-driven-toolkit/releases/latest)
[![Quality gate](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/engineering.yml/badge.svg?branch=main)](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/engineering.yml)
[![Platform watch](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/platform-watch.yml/badge.svg)](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/platform-watch.yml)
[![License: MIT](docs/images/badge-license.svg)](LICENSE)

Six PCF controls that give custom pages the lookup window, side panes, dialogs, progress indicator and file downloads that Power Fx cannot provide. You only set properties and write Power Fx: no JavaScript.

**[Download](https://github.com/PowerThomas/model-driven-toolkit/releases/latest)** · **[Maker guide](docs/maker-experience.md)** · **[Blog post](https://powerthomas.com/blog/custom-pages-in-the-age-of-ai/)** · **[Report an issue](https://github.com/PowerThomas/model-driven-toolkit/issues)**

![A custom page that uses five of the controls, with a customer form open in a side pane](docs/images/demo-page.webp)

## The controls

| Control                                                         | What it adds to your custom page                            |
| --------------------------------------------------------------- | ----------------------------------------------------------- |
| [**Record Picker**](docs/maker-experience.md#record-picker)     | Select records in the app's own lookup window               |
| [**Side Pane Manager**](docs/maker-experience.md#side-pane-manager) | Open, update, select or close a pane next to your page  |
| [**Page Dialog**](docs/maker-experience.md#page-dialog)         | Open a form or page as a center or side dialog              |
| [**Dialog Result**](docs/maker-experience.md#dialog-result)     | Return an answer from a custom page in a dialog             |
| [**Busy Overlay**](docs/maker-experience.md#busy-overlay)       | Block the app with the native progress indicator            |
| [**File Saver**](docs/maker-experience.md#file-saver)           | Save or open a file from base64 text                        |

**One rule:** if Power Fx can do it, it does not belong here. Use `Navigate` to open a page full screen, `Launch` for a URL, `Download` for a file with a URL and `Confirm` to ask for confirmation.

## Quick start

1. Import `ModelDrivenToolkit_managed.zip` from the [latest release](https://github.com/PowerThomas/model-driven-toolkit/releases/latest). The environment needs [code components for canvas apps](docs/maker-experience.md#install) turned on.
2. Add the **Record Picker** to a custom page. Set `Tables` to `"account"` and `RequestId` to `ctxPick`.
3. Give `RequestId` a new value from a button:

   ```powerfx
   UpdateContext({ ctxPick: Text(GUID()) })
   ```

4. Use the result anywhere on the page, for example `RecordPicker1.SelectedName`.
5. Publish and test the page in the model-driven app itself. The controls need that app around them.

The **[maker guide](docs/maker-experience.md)** has every property with examples, a complete example page and a troubleshooting table.

## Before you use it in production

> [!IMPORTANT]
> Microsoft does not support calling the dialog, side pane and progress methods from a PCF control. A platform update can remove that access.

Three measures limit the impact:

- **Fallback.** `IsAvailable` tells you in advance whether a control can work, and `OnFailed` reports a refusal at runtime.
- **Daily watch.** A scheduled workflow checks Microsoft's documentation and published type definitions, and opens an issue when something changes. It cannot see an undocumented change in the running platform.
- **One place to fix.** Only one file in the code touches the platform.

The controls are tested in a published app. See the [test results](docs/architecture.md#host-tests).

<details>
<summary>Upgrading from 0.1.0</summary>

Some properties were renamed. Set them again after the upgrade:

| Control           | Old                                              | New                                                                        |
| ----------------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| Page Dialog       | `Width`, `Height`, `WidthUnit`, `HeightUnit`     | `DialogWidth`, `DialogHeight`, `DialogWidthUnit`, `DialogHeightUnit`       |
| Side Pane Manager | `Width`, `Icon`                                  | `PaneWidth`, `PaneIcon`                                                    |

Also set the size of each control on the page, because Studio can reset its `Width` to 0.

</details>

## Feedback and contributing

Something not working, or missing a feature? [Open an issue](https://github.com/PowerThomas/model-driven-toolkit/issues). For a bug, include `ErrorCode`, `ErrorMessage` and the properties you set.

Want to change the code? Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the [architecture](docs/architecture.md).

## License

[MIT](LICENSE) © Thomas van der Waard
