Command Actions is ready for production. The two functions and their parameters are the same as in the preview.

- **Your buttons keep working.** From now on an update never changes the name of a function, its parameters or what it does. See [versions and support](https://github.com/PowerThomas/model-driven-toolkit#versions-and-support).
- **Tested: extra input on a generative page.** The page gets the record, the table, and your text or JSON. The guide has an example of what to ask the AI agent of the page.
- **The guide explains a button that needs no row**, such as New, and how to hide the standard one.

## Install or update

Import `ModelDrivenToolkitCommandActions_managed.zip`, also over an older version. You do not have to change your buttons. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/command-actions.md).

## Known limits

- The page must be in the same app as the button.
- On a view or subgrid, a button for the selected row needs a visibility formula. The guide explains it.
- With an extra input, a custom page must split `Param("recordId")`. The guide has the formulas.
- The button also refreshes after Cancel.
- An answer from the page does not come back to the button. Save the result in Dataverse.
