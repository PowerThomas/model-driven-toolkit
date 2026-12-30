Form Controls is ready for production. It has one control: Choice Buttons. The settings are the same as in the preview.

- **Your fields keep working.** From now on an update never changes the name of a control, its settings or what they do. See [versions and support](https://github.com/PowerThomas/model-driven-toolkit#versions-and-support).
- **Better for a screen reader:** with several choices, the buttons are now checkboxes, so it says checked or unchecked, just like with one choice. It also tells that a choice is required, and which field it is when the user may not read the value.

## Install or update

Import `ModelDrivenToolkitFormControls_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-controls.md).

## Known limits

- Status, status reason and yes/no columns are not supported.
- Was an option already filtered when the record opened? Then it comes back without its color, until the record opens again.
- The mobile app does not give the theme of your app to a control. An option without a color then gets the standard blue.
