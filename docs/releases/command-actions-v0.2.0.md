One page can now serve several buttons.

- **Extra input.** The new, optional parameter 6 passes your own value to the page, such as `approve` or `reject`. A list with commas and JSON work too.
- **The guide explains what a custom page receives.** You can see which record and which table the page was opened from, so one page can work for several tables.

Existing buttons do not change. Without parameter 6 the page gets the same as before.

## Update

Import `ModelDrivenToolkitCommandActions_managed.zip` over the previous version. Then see [One page for several buttons](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/command-actions.md#one-page-for-several-buttons).

## Known limits

- The page must be in the same app as the button.
- On a view or subgrid, the button needs a visibility formula. The guide explains it.
- With an extra input, a custom page must split `Param("recordId")`. The guide has the formulas.
- Not tested in an app yet: subgrids, `list` after closing, reading the extra input on a generative page, and the mobile app.
- An answer from the page does not come back to the button. Save the result in Dataverse.
