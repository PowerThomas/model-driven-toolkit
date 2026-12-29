The first preview of Page Templates that use Custom Page Controls. They have their own solution, so the other templates stay free of dependencies.

- **Approval with answer.** A dialog to approve or reject a record, opened from your own custom page. It saves nothing: your page gets the choice and the comment, and decides what happens.
- **Both sides are ready.** The template, and a button with Page Dialog to paste on your own page.

Do you only want to approve a record from a form? Then use **Approval** from Page Templates. It saves the decision itself and needs nothing extra.

## Install

1. Import [Custom Page Controls 2.0.0](https://github.com/PowerThomas/model-driven-toolkit/releases/tag/custom-page-controls-v2.0.0) or newer.
2. Import `ModelDrivenToolkitPageTemplatesWithControls_managed.zip` in your development environment. It contains one page and no tables.
3. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-templates.md#approval-with-answer) to make your copy.

## Known limits

- Your copy still needs Custom Page Controls, also in test and production.
- Not tested yet: a side dialog and the mobile app.
