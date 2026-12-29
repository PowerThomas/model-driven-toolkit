A small update of Choice Buttons, for the mobile app.

- **Fixed:** in the mobile app, the buttons had no border and were too low. They now look the same as on a computer.
- **Better on a touch screen:** the buttons are 44 pixels high on a phone or tablet.
- **Tested:** a quick create form, and the mobile app on an iPhone.

## Install

Import `ModelDrivenToolkitFormControls_managed.zip`. Your forms use the new version by themselves.

## Known limits

- Was an option already filtered when the record opened? Then it comes back without its color, until the record opens again.
- The mobile app does not give the theme of your app to a control. An option without a color then gets the standard blue.
- Not tested in an app yet: column security.
