# Modules

Decided on 2026-12-29. Model-Driven Toolkit is the name of the whole. It consists of modules, divided by the place where you use them.

| Module                                      | You use it on             | Solution                                | Status                                                                        |
| ------------------------------------------- | ------------------------- | --------------------------------------- | ----------------------------------------------------------------------------- |
| [Custom Page Controls](maker-experience.md) | Custom pages              | `ModelDrivenToolkitCustomPageControls`  | Released. Versions before 2.0.0 are in the solution `ModelDrivenToolkit`      |
| [Form Actions](form-actions.md)             | Forms                     | `ModelDrivenToolkitFormActions`         | Released                                                                      |
| [Command Actions](command-actions.md)       | Buttons on a command bar  | `ModelDrivenToolkitCommandActions`      | Released                                                                      |
| [Form Blocks](form-blocks.md)               | Forms, without a column   | `ModelDrivenToolkitFormBlocks`          | Preview                                                                       |
| [Page Templates](page-templates.md)         | Custom pages, only in development | `ModelDrivenToolkitPageTemplates` | Preview                                                                       |
| [Form Controls](form-controls.md)           | Fields on a form          | `ModelDrivenToolkitFormControls`        | Preview                                                                       |

## Rules

1. **You install only what you need.** Every module is its own solution with its own version and release.
2. **Modules do not depend on each other.** Shared code is built into every module that uses it. Only Page Templates needs Custom Page Controls. You use templates in development only, so the solution with the templates itself never goes to test or production.
3. **One repository, one set of guides, one skill.** The skill checks which modules are in the environment.
4. **Makers see one name.** Functions start with `ModelDrivenToolkit`, such as `ModelDrivenToolkit.FormActions.showTabWhen`. PowerThomas is only the publisher.
5. **Names stay.** After the first release, the name of a solution, control, function or script does not change. Forms and pages point to them.
6. **Preview or released.** A version below 1.0.0 is a preview and can still change. From 1.0.0 an update never changes existing work, see [versions and support](../README.md#versions-and-support).
7. **Release tags name the module**, such as `form-actions-v0.1.0`.

Dataverse puts the prefix of the publisher in front of every component. The toolkit has its own publisher for this, `ModelDrivenToolkit`, with the prefix `mdt` and the display name PowerThomas. That is why the script is called `mdt_/formactions.js`.
