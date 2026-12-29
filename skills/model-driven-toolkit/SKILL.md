---
name: model-driven-toolkit
description: Sets up the Model-Driven Toolkit in Power Apps. Use it to show or hide a tab on a model-driven form based on a choice, or to give a custom page the native lookup window, side panes, dialogs, an answer from a dialog, a progress indicator or a file download.
---

# Model-Driven Toolkit

The toolkit replaces custom code with settings. Your job is to fill in those settings. The maker must be able to read and change the result without you.

## Choose the right part

1. Can the platform do it? Use that: a business rule on a form, Power Fx on a custom page.
2. Is there a part of the toolkit for it? Use that.
3. Is there nothing? Say so. Offer custom code as a separate choice, and do not present it as part of the toolkit.

| The maker wants                                            | Use                                             |
| ---------------------------------------------------------- | ----------------------------------------------- |
| Show a tab on a form when a choice has a value             | Form Action `showTabWhen`                       |
| Select records in the native lookup window                 | Record Picker                                   |
| Open a pane next to the page                               | Side Pane Manager                               |
| Open a form or page as a dialog                            | Page Dialog                                     |
| Return an answer from a custom page in a dialog            | Dialog Result, together with Page Dialog        |
| Block the app while something runs                         | Busy Overlay                                    |
| Save or open a file from base64 text                       | File Saver                                      |

The toolkit consists of modules, each in its own solution. Check which ones are in the environment before you use them:

- `ModelDrivenToolkitFormActions`: Form Actions, for model-driven forms.
- `ModelDrivenToolkitCustomPageControls`: the controls, for custom pages. An older version is in the solution `ModelDrivenToolkit`, and its control names start with `PowerThomas`.

If a module is missing, say which package the maker has to import.

Never invent a function, parameter or property. Only what is in the references exists.

## Form Actions

Read [references/form-actions.md](references/form-actions.md) for the functions and their parameters.

Form Actions are a preview in their own solution, `ModelDrivenToolkitFormActions`. Check that the web resource `powtho_/modeldriventoolkit/formactions.js` is in the environment. If it is not, stop and say that the maker has to import `ModelDrivenToolkitFormActions_managed.zip` from the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases) first.

### Collect the facts

Look these up. Do not guess them.

- The **name** of the tab, not the label. A tab can have no name; then give it one, such as `tab_financial`.
- The **logical name** and the type of the column. The column must be on the form. It may be hidden.
- The **number and label** of every choice.
- The event handlers that are already on the form. If one already changes the same tab, change that one or ask.

### Write the rule

- One rule is one event handler on **On Load** of the form. Do not add a handler to the column: the rule follows its changes.
- Pass the execution context as first parameter.
- Add the column of the rule to **Table Column Dependencies** of On Load. This locks the column, so nobody removes it from the form by accident. When a rule changes to another column, update the dependency too. Keep columns that other rules or scripts use.
- Put every value in straight quotes, with a comma between the values. A value without quotes also stops other rules on the form.
- Write a choice as its number, with the label as a note: `"100000001 // Corporate"`. Everything after a space and `//` is a note that the rule does not use. Notes are optional for a maker, but always add them for choices.
- Write notes in the base language of the environment. When you change a rule, check that its notes are still right.

If you can edit the form XML, this is one rule. Every ID is a new GUID. Keep all existing libraries and handlers, and add to them.

```xml
<formLibraries>
  <Library name="powtho_/modeldriventoolkit/formactions.js" libraryUniqueId="{GUID}" />
</formLibraries>
<events>
  <event name="onload" application="false" active="false">
    <Handlers>
      <Handler functionName="ModelDrivenToolkit.FormActions.showTabWhen" libraryName="powtho_/modeldriventoolkit/formactions.js" handlerUniqueId="{GUID}" enabled="true" passExecutionContext="true" parameters="&quot;tab_financial&quot;, &quot;contoso_type&quot;, &quot;100000001 // Corporate&quot;" />
    </Handlers>
    <dependencies>
      <dependency id="contoso_type" />
    </dependencies>
  </event>
</events>
```

`formLibraries` and `events` are children of `form`, after `tabs` and `header`. Work in an unmanaged solution, keep a copy of the form XML, and publish the table after the change.

If you cannot edit the form, give the maker the steps: **Events** > **On Load** > **Event Handler**, then the library, the function, the check box for the execution context and the line with parameters. After that, **Table Column Dependencies** with the column.

### Check the rule

Open a record in the published app, not only in the form designer. Try a matching value, another value and an empty value. A yellow message that starts with "Form Actions" tells what to fix.

Tell the maker:

- the rule in one sentence, and where to change it: the event handler on **On Load**;
- that a hidden tab is not security;
- that a required column that is only on the hidden tab does not stop saving.

## Controls for custom pages

Read [references/controls.md](references/controls.md) for the properties, outputs and events. The [maker guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md) has complete examples.

- A control runs once every time its `RequestId` gets a new value. Set a variable to `Text(GUID())` in the button, and use that variable as `RequestId`.
- Set the other properties before or together with the request ID.
- Continue in `OnCompleted`. Handle a failure in `OnFailed` with `ErrorCode` and `ErrorMessage`.
- Check `IsAvailable` first, and give the user a Power Fx alternative when it is false.
- Busy Overlay has no request ID. It follows `IsBusy`.
- Test in the published model-driven app. The controls need the app around the page.

Tell the maker that Microsoft does not support some of the platform methods that the controls use. The [README](https://github.com/PowerThomas/model-driven-toolkit#before-you-use-it-in-production) explains the risk.
