![Model-Driven Toolkit: Form Blocks, Form Controls, Form Actions and Command Actions for forms and command bars, Page Templates and Custom Page Controls for custom pages](docs/images/banner.png)

# Model-Driven Toolkit

[![Form Blocks](docs/images/badge-form-blocks.svg)](docs/form-blocks.md)
[![Form Controls](docs/images/badge-form-controls.svg)](docs/form-controls.md)
[![Form Actions](docs/images/badge-form-actions.svg)](docs/form-actions.md)
[![Command Actions](docs/images/badge-command-actions.svg)](docs/command-actions.md)
[![Page Templates](docs/images/badge-page-templates.svg)](docs/page-templates.md)
[![Custom Page Controls](docs/images/badge-custom-page-controls.svg)](docs/maker-experience.md)

[![Quality gate](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/engineering.yml/badge.svg?branch=main)](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/engineering.yml)
[![Platform watch](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/platform-watch.yml/badge.svg)](https://github.com/PowerThomas/model-driven-toolkit/actions/workflows/platform-watch.yml)
[![License: MIT](docs/images/badge-license.svg)](LICENSE)

Ready-made building blocks for model-driven apps in Power Apps. They add what the platform misses: messages, steps and choice buttons on a form, buttons that open a page as a dialog, and pages, dialogs and side panes for custom pages. You only fill in settings, so you and your AI assistant can both read and change them later.

**[Website and guides: mdakit.dev](https://mdakit.dev)** · **[Download](https://github.com/PowerThomas/model-driven-toolkit/releases)** · **[Blog post](https://powerthomas.com/blog/custom-pages-in-the-age-of-ai/)** · **[Report an issue](https://github.com/PowerThomas/model-driven-toolkit/issues)**

![A custom page that uses the controls, with a customer form open in a side pane](docs/images/demo-page.webp)

## What do you want to do?

Choose what you need. You do not have to install the rest.

**On a form**

| I want to                                                | Use                                                         |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| Show a message, or the steps of a process                | [**Form Blocks**](docs/form-blocks.md)                  |
| Show the options of a choice as buttons                  | [**Form Controls**](docs/form-controls.md)                  |
| Show, lock or fill in something at the right moment      | [**Form Actions**](docs/form-actions.md)                    |
| Open a page as a dialog from a button on the command bar | [**Command Actions**](docs/command-actions.md)              |

**On a custom page**

| I want to                                                | Use                                                         |
| -------------------------------------------------------- | ----------------------------------------------------------- |
| Start with a page that already works                     | [**Page Templates**](docs/page-templates.md)                |
| Add dialogs, side panes, a lookup window and more        | [**Custom Page Controls**](docs/maker-experience.md)        |

## Install

Each part is a solution. [Download](https://github.com/PowerThomas/model-driven-toolkit/releases) the file that ends with `_managed.zip` and import it under **Solutions**.

| Solution             | Where                                            | Download                                             |
| -------------------- | ------------------------------------------------ | ---------------------------------------------------- |
| Form Blocks          | Every environment that uses it                   | [Releases](https://github.com/PowerThomas/model-driven-toolkit/releases?q=form-blocks)    |
| Form Controls        | Every environment that uses it                   | [Releases](https://github.com/PowerThomas/model-driven-toolkit/releases?q=form-controls)  |
| Form Actions         | Every environment that uses it                   | [Releases](https://github.com/PowerThomas/model-driven-toolkit/releases?q=form-actions)   |
| Command Actions      | Every environment that uses it                   | [Releases](https://github.com/PowerThomas/model-driven-toolkit/releases?q=command-actions) |
| Page Templates       | **Development only**, with Custom Page Controls. Your copy is part of your own solution | [Releases](https://github.com/PowerThomas/model-driven-toolkit/releases?q=page-templates) |
| Custom Page Controls | Every environment that uses it                   | [Latest release](https://github.com/PowerThomas/model-driven-toolkit/releases/latest)     |

How the parts are divided is in [modules](docs/modules.md).

## Form Blocks

Ready-made blocks for a model-driven form, such as a message bar, a stepper, an accordion or tabs. You add a web resource and fill in one parameter:

```text
info | Save the order first. | Then you can add order lines. | until saved
```

![A message bar, a stepper and an empty state on a form](docs/images/form-blocks.png)

The blocks look like the app and use the color of your theme. See the [Form Blocks guide](docs/form-blocks.md).

## Form Controls

Controls that replace the standard field of a column. The first one is **Choice Buttons**, for choice and choices columns:

![A choice and a choices column, first as a standard field and then as buttons](docs/images/choice-buttons.png)

They use the colors of your options or your theme. See the [Form Controls guide](docs/form-controls.md).

## Form Actions

Ready-made JavaScript functions for model-driven forms. You choose a function in an event handler and fill in the parameters. No code to write, and the rule stays readable in the form designer:

```text
"tab_financial", "contoso_type", "100000001 // Corporate"
```

This shows the tab Financial when the type is Corporate. Other functions show a section, lock a field or a section, filter a choice or a lookup, check the format of a text such as an IBAN, check a record when saving, allow drafts, copy a value of the chosen row, and fill in or empty a column. You choose the moment: when the form opens, when a column changes or when the user saves. See the [Form Actions guide](docs/form-actions.md) and the [roadmap](https://github.com/PowerThomas/model-driven-toolkit/issues/35).

## Command Actions

Ready-made JavaScript functions for buttons on a command bar. Two parameters are enough to open a custom page or generative page as a dialog, with the current record:

```text
PrimaryControl
contoso_approve_ab12c // page
```

The form is saved first and refreshed afterwards. A mistake shows an error that tells you what to change. See the [Command Actions guide](docs/command-actions.md).

## Page Templates

Ready-made custom pages with the look of a model-driven app. You make a copy with **Save as** and replace the example data with your own table.

![A dialog to reject an order](docs/images/template-approval.png)

| Template                                                                  | Use it for                                                              |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [**Approval**](docs/page-templates.md#approval)                           | Approve or reject a record. The page saves the decision itself          |
| [**Approval with answer**](docs/page-templates.md#approval-with-answer)   | Approve or reject from your own custom page. Your page gets the answer  |
| [**Steps**](docs/page-template-steps.md)                                  | Create a record in a few short steps, also with order lines             |

See the [Page Templates guide](docs/page-templates.md).

## Custom Page Controls

| Control                                                         | What it adds to your custom page                            |
| --------------------------------------------------------------- | ----------------------------------------------------------- |
| [**Record Picker**](docs/maker-experience.md#record-picker)     | Select records in the app's own lookup window               |
| [**Side Pane Manager**](docs/maker-experience.md#side-pane-manager) | Open, update, select or close a pane next to your page  |
| [**Page Dialog**](docs/maker-experience.md#page-dialog)         | Open a form, quick create form or page as a dialog          |
| [**Dialog Result**](docs/maker-experience.md#dialog-result)     | Return an answer from a custom page in a dialog             |
| [**Message Dialog**](docs/maker-experience.md#message-dialog)   | Show a message with one button, or an error with a log file |
| [**App Notification**](docs/maker-experience.md#app-notification) | Show a message in the app that stays on every page    |
| [**Busy Overlay**](docs/maker-experience.md#busy-overlay)       | Block the app with the native progress indicator            |
| [**File Saver**](docs/maker-experience.md#file-saver)           | Save or open a file from base64 text                        |

**One rule:** if Power Fx can do it, it does not belong here. Use `Navigate` to open a page full screen, `Launch` for a URL, `Download` for a file with a URL and `Confirm` to ask for confirmation.

### Your first control

1. Import `ModelDrivenToolkitCustomPageControls_managed.zip` from the [latest release](https://github.com/PowerThomas/model-driven-toolkit/releases/latest). The environment needs [code components for canvas apps](docs/maker-experience.md#install) turned on.
2. Add the **Record Picker** to a custom page. Set `Tables` to `"account"` and `RequestId` to `ctxPick`.
3. Give `RequestId` a new value from a button:

   ```powerfx
   UpdateContext({ ctxPick: Text(GUID()) })
   ```

4. Use the result anywhere on the page, for example `RecordPicker1.SelectedName`.
5. Publish and test the page in the model-driven app itself. The controls need that app around them.

The **[maker guide](docs/maker-experience.md)** has every property with examples, a complete example page and a troubleshooting table.

## Let AI set it up

The toolkit has a [skill](skills/model-driven-toolkit/SKILL.md) that tells an AI assistant how to use all modules. The assistant only fills in settings, so you can read and change the result yourself.

Copy the folder `skills/model-driven-toolkit`, or download `model-driven-toolkit-skill.zip` from the newest [release](https://github.com/PowerThomas/model-driven-toolkit/releases) that has this file. Put it in the place where your assistant reads its skills.

## Before you use it in production

> [!IMPORTANT]
> Custom Page Controls use dialog, side pane and progress methods that Microsoft does not support in a PCF control. A platform update can remove that access. The other modules do not depend on this, except the template **Approval with answer**: it uses one of these controls.

Three measures limit the impact:

- **Fallback.** `IsAvailable` tells you in advance whether a control can work, and `OnFailed` reports a refusal at runtime.
- **Daily watch.** A scheduled workflow checks Microsoft's documentation and published type definitions, and opens an issue when something changes. It cannot see an undocumented change in the running platform.
- **One place to fix.** Only one file in the code touches the platform.

The controls are tested in a published app. See the [test results](docs/architecture.md#host-tests). The guide of each module has its own results.

## Versions and support

- **An update never changes your existing work.** From version 1.0.0, the names of functions, blocks and controls, their parameters and what they do stay the same. New behavior gets a new function or an extra, optional setting. A preview (version 0.x) can still change.
- **Is a breaking change really needed?** Then the first number of the version changes, and the release notes tell you what to do.
- **Fixes come in the newest version** of each module. You update by importing the new solution over the old one.
- **Help is free, but without a guarantee.** This is an open source project of one maker. Microsoft does not support it. Test an update in a development environment before you import it in production.

Did you find a security problem? Do not open an issue. See [SECURITY.md](SECURITY.md).

## Feedback and contributing

Something not working, or missing a feature? [Open an issue](https://github.com/PowerThomas/model-driven-toolkit/issues). For a bug, tell us which part you use, what you filled in and the error you see. For a control on a custom page, add `ErrorCode` and `ErrorMessage`.

Want to change the code? Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the [architecture](docs/architecture.md).

## License

[MIT](LICENSE) © Thomas van der Waard
