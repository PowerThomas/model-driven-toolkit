New control: **Message Dialog**. It shows something that the user must read first, in the native dialog of the app.

- **Message:** a title, a text and one button with your own text. `Confirm` in Power Fx always has two buttons.
- **Error:** a text, with optional technical details that the user can download as a log file.
- **`OnCompleted`** runs when the user closes the dialog, with the button, the cross or Escape.

A property that does not fit the type of dialog gives a clear `ErrorMessage`, so nothing is ignored without telling you.

The other controls work the same as before. The names of all properties are the same.

## Do you use NativeDialogControl?

Message Dialog replaces its alert and error dialogs. Use `Confirm` in Power Fx for its confirmation dialog.

## Install

Import `ModelDrivenToolkitCustomPageControls_managed.zip`. Then open each custom page that uses the controls and choose **Update**. Change something small and save before you publish. See [Message Dialog](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md#message-dialog).

## Known limits

- The error dialog does not show the details. They are only in the log file.
- An error shows its text without line breaks, and its title is always **Error**.
- Microsoft documents these dialogs for PCF controls in model-driven apps, but does not mention custom pages. If they are not available, the request fails and nothing opens.
