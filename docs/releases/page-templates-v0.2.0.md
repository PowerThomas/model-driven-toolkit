The second template, for makers who want to use the answer on their own page.

- **Approval with answer (new).** A dialog to approve or reject a record, opened from your own custom page. It saves nothing: your page gets the choice and the comment, and decides what happens. The button and Page Dialog for your own page are ready to paste.
- **Approval.** Not changed. It saves the decision itself.

## Install

You only do this in your development environment. The templates never go to test or production.

1. Import [Custom Page Controls 2.0.0](https://github.com/PowerThomas/model-driven-toolkit/releases/tag/custom-page-controls-v2.0.0) or newer. This is new: the second template uses it, so Power Apps asks for it.
2. Import `ModelDrivenToolkitPageTemplates_managed.zip`. It contains two pages and no tables.
3. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-templates.md) to make your copy.

A copy of **Approval** needs nothing from the toolkit. A copy of **Approval with answer** needs Custom Page Controls, also in test and production.

## Known limits

- Not tested yet: a side dialog and the mobile app.
