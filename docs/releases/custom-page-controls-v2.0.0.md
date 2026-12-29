The six controls for custom pages are now a module of the Model-Driven Toolkit: **Custom Page Controls**. They work the same as in 1.1.0. Only the names changed.

> [!IMPORTANT]
> This is a breaking change. Pages that use 1.1.0 keep working, but they do not switch by themselves. See [Move from 1.x](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md#move-from-1x).

- **Solution:** `ModelDrivenToolkitCustomPageControls` instead of `ModelDrivenToolkit`.
- **Publisher:** still shown as PowerThomas, with the new prefix `mdt` instead of `powtho`.
- **Controls:** the names start with `ModelDrivenToolkit` instead of `PowerThomas`. In Power Fx this is, for example, `'ModelDrivenToolkit.PageDialog.PageType'.Tableform`.

Why now? The toolkit gets more [modules](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/modules.md), and you should be able to install only what you need. From now on these names stay.

## Install

Import `ModelDrivenToolkitCustomPageControls_managed.zip`. You can have it next to 1.1.0 while you move your pages.

## Known limits

- An answer from Dialog Result is input from the user, not proof. Save decisions that matter in Dataverse.
- With a wrong `PageName` the platform reports success, so the controls report `Completed`.
- Microsoft does not support calling the dialog, side pane and progress methods from a PCF control. Use `IsAvailable` for a fallback.
