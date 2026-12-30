A new template: a wizard in a few short steps.

- **Steps (new).** A custom page that creates a record step by step, also with related records such as order lines. It has checks for each step, steps that appear only when they are needed, a summary with **Edit**, and it saves everything at the end. It works in a side dialog and in a narrow dialog. The [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-template-steps.md) shows what you change, what you leave, and how to add fields and steps.
- **Approval** and **Approval with answer.** Not changed.

## Install

You only do this in your development environment. The templates never go to test or production.

1. Import [Custom Page Controls 2.0.0](https://github.com/PowerThomas/model-driven-toolkit/releases/tag/custom-page-controls-v2.0.0) or newer. **Approval with answer** uses it, so Power Apps asks for it.
2. Import `ModelDrivenToolkitPageTemplates_managed.zip`. It contains three pages and no tables.
3. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-templates.md) to make your copy.

A copy of **Approval** or **Steps** needs nothing from the toolkit. A copy of **Approval with answer** needs Custom Page Controls, also in test and production.

## Known limits

- Not tested yet: the mobile app and a screen reader.
- **Steps** removes the order again when a line fails. That is not a real transaction. See [Errors and safety](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-template-steps.md#errors-and-safety).
