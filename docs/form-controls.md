# Form Controls

Form Controls replace the standard field of a column on a model-driven form. The column, its rules and its data stay the same.

![A choice and a choices column, first as a standard field and then as buttons](images/choice-buttons.png)

An update never changes how your existing fields work. Do you miss something? Tell us in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues).

| Control            | What it does                                                    | Columns              |
| ------------------ | --------------------------------------------------------------- | -------------------- |
| **Choice Buttons** | Shows all options as buttons, so a user needs one click         | Choice and choices   |

The controls use the [Fluent 2](https://fluent2.microsoft.design/) components that are already in Power Apps. They follow the [theme](https://learn.microsoft.com/en-us/power-apps/maker/model-driven-apps/modern-theme-overrides) of your app.

## Install

1. Download `ModelDrivenToolkitFormControls_managed.zip` from the newest **Form Controls** release on the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases).
2. Import it in Power Apps under **Solutions**. It adds one control and nothing else.

## Choice Buttons

Use it for a column with a few options that users change often, such as a priority. With more than about seven options, the standard field is easier to read.

### Add it to a form

1. Open the form in the form designer and select the column.
2. On the right, open **Components** and choose **+ Component** > **Choice Buttons**. Is it not in the list? Choose **Get more components** and add it first.
3. Choose the settings and select **Done**.
4. Save and publish.

<img src="images/choice-buttons-settings.png" alt="The settings of Choice Buttons in the form designer" width="300">

| Setting    | Options                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------ |
| **Layout** | **Horizontal** puts the buttons next to each other. **Vertical** puts them below each other      |
| **Button width** | **Fit to text** makes the buttons as wide as their text. **Full width** fills the field, with equal buttons |
| **Colors** | **Colors of the options** uses the colors of the column. **Color of the theme** uses your theme  |

You choose the names, the order and the colors of the options in the column itself, under **Edit table column**.

### How it works for users

- **One choice.** Another button replaces the selection. Select the same button again to empty the field. A required field cannot be emptied.
- **Choices.** Every button turns one option on or off.
- **Keyboard.** With one choice, Tab goes to the group and the arrow keys select. With choices, Tab goes to every button and Space selects.
- **Long texts and narrow screens.** Buttons that do not fit continue on the next row, so every option stays readable. Only a text that is wider than the whole field is cut off. The full text is then in the tooltip.
- **Color is not the only sign.** The selected button also has a checkmark. The text turns black or white, so it stays readable on every color.

## Good to know

- **Rules keep working.** Business rules, scripts and Form Actions see the same column. Locked and required work as usual.
- **Only on the form.** A grid or subgrid that users edit in the row has its own fields.
- **Hidden options.** An option that is hidden in the column only shows on records that already have it.
- **Status and status reason.** Not supported. The form designer does not let you choose another control for these columns.
- **Column security.** Users who may not read the column see `***`. Users who may read it but not change it see the buttons, but cannot select them.
- **Remove it.** Select the column in the form designer and remove the control under **Components**. The standard field is back, and no data is lost.

## Something does not work

| What you see                                      | What to do                                                                       |
| ------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Choice Buttons** is not in the list             | Choose **Get more components**. It only shows for choice and choices columns.    |
| The buttons have no color                         | The options have no color yet. Set it in the column, or use the theme.           |
| The old field is still there after publishing     | Refresh the app with Ctrl+F5. You may have to do it twice.                       |

## Tested

Tested on 2026-12-29 in a published model-driven app, desktop browser.

| Test                                                          | Result                                                    |
| ------------------------------------------------------------- | --------------------------------------------------------- |
| Select, change, empty and save, for choice and choices        | The same value in the standard field and in Dataverse     |
| Many quick clicks                                             | All of them count                                         |
| Arrow keys with one choice                                    | Move and select                                           |
| Locked, required and an error on the field                    | Shown as with a standard field                            |
| A value that a script changes                                 | The buttons follow it                                     |
| A new record, and a narrow window                             | No selection, and the buttons continue on the next line   |
| Full width, and a text that is wider than the field | Equal columns, and the text is cut off |
| An app with a custom theme                                    | The buttons have the color of the theme                   |

Tested on 2026-12-29 for version 0.1.1: the buttons follow [`filterOptionsWhen`](form-actions.md#filter-a-choice-or-a-lookup) of Form Actions. An option that comes back keeps its color. Was the option already filtered when the record opened? Then it comes back without its color, until the record opens again.

A hidden option does not show, unless it is the current value.

Tested on 2026-12-29 on a quick create form, and in the mobile app on an iPhone, upright and on its side. In the mobile app, 0.1.1 showed low buttons without a border. That is fixed in 0.1.2, where the buttons are also 44 pixels high on every touch screen. Checked on the same iPhone.

The control is for a form. A grid or subgrid that users edit in the row has its own fields.

Tested on 2026-12-29 with column security: a user without the Read permission sees `***`, and a user with only the Read permission sees the buttons with their color, but cannot select them. After a change in the column security profile, the user may have to refresh the app twice.

Tested on 2026-12-30: in a side pane, in a form in a dialog, with a second language, and with the page enlarged to 200%. A screen reader gets the name of the field, the kind of group and the selected option. VoiceOver on an iPhone reads the options and says which one is selected. The words for selected and not selected come from the screen reader itself, in the language of the phone. When the app has another language, they can sound strange: a Dutch iPhone reads an English app in an English voice, and says the Dutch word "aangekruist" in that voice.

Tested on 2026-12-30 for version 1.0.0, with a test package of the same code imported over 0.1.2: the buttons on two existing forms work as before, with one choice and with several, in the colors of the options and of the theme.
