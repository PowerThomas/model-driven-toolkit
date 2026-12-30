Page Templates is ready for production: **Approval**, **Approval with answer** and **Steps**.

- **Your pages stay yours.** An update never changes a page that you made from a template. See [versions and support](https://github.com/PowerThomas/model-driven-toolkit#versions-and-support).
- **Fixed in Steps:** the circles of the steps are now completely round. Is your copy from 0.3.0? Select `conRingRail` in Studio and set **Border radius** to 16, and do the same for `conRingTop`.
- **Approval** and **Approval with answer.** Not changed.

## Install or update

You only do this in your development environment. The templates never go to test or production.

1. Import [Custom Page Controls 2.0.0](https://github.com/PowerThomas/model-driven-toolkit/releases/tag/custom-page-controls-v2.0.0) or newer. **Approval with answer** uses it, so Power Apps asks for it.
2. Import `ModelDrivenToolkitPageTemplates_managed.zip`, also over an older version. It contains three pages and no tables.
3. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-templates.md) to make your copy.

A copy of **Approval** or **Steps** needs nothing from the toolkit. A copy of **Approval with answer** needs Custom Page Controls, also in test and production.

## Known limits

- In **Steps**, a screen reader also says "item 1", "item 2" and so on between the steps. It does not say which step is the current one.
- **Steps** removes the order again when a line fails. That is not a real transaction. See [Errors and safety](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-template-steps.md#errors-and-safety).
