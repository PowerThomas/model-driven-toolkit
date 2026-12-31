New control: **App Notification**. It shows a message at the top of the app, which stays when the user opens another page or when your page closes.

- **Four levels:** information, success, warning and error
- **It goes away** when the user closes it, after some seconds, or with the operation Clear
- **A button** can open a record or a custom page, for example **Open order**
- **One message at a time.** A new message replaces the previous one, so the user always sees the text

Use `Notify` in Power Fx when the message does not have to stay. It needs no control.

The other controls work the same as before. The names of all properties are the same.

## Install

Import `ModelDrivenToolkitCustomPageControls_managed.zip`. Then open each custom page that uses the controls and choose **Update**. Change something small and save before you publish. See [App Notification](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md#app-notification).

## Known limits

- The button cannot run a formula. The page with the formula can be closed when the user selects it.
- When the app itself also has a message, the app shows how many there are until the user opens them.
- Microsoft does not support this method in a control. If it is not available, the request fails and nothing is shown.
