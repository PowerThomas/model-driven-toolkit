---
name: model-driven-toolkit
description: Sets up the Model-Driven Toolkit in Power Apps. Use it to show, hide or lock a tab, section or field on a model-driven form, to filter the options of a choice or the rows of a lookup, to fill in or empty a column when a form opens, a column changes or the user saves, to show a message, an empty state or process steps on a model-driven form, to show the options of a choice column as buttons, to start with a ready-made custom page for an approval or for a wizard that creates a record in a few steps, to open a custom page or generative page as a dialog from a command bar button, or to give a custom page the native lookup window, side panes, dialogs, an answer from a dialog, a progress indicator or a file download.
---

# Model-Driven Toolkit

The toolkit replaces custom code with settings. Your job is to fill in those settings. The maker must be able to read and change the result without you.

## Choose the right part

1. Must it also apply outside the form, for an import, a flow or another app? Then the form is the wrong place. See [Where the logic runs](#where-the-logic-runs).
2. On a custom page: can Power Fx do it? Use that.
3. On a form: choose between a business rule and a Form Action with the [table below](#business-rule-or-form-action). Do not choose a business rule only because it is possible.
4. Does one wish need both, such as a tab that only shows for contracts and a contract number that is then required? Use the toolkit for the tab, and give the maker the steps for the business rule.
5. Is there nothing? Say so. Offer custom code as a separate choice, and do not present it as part of the toolkit.

| The maker wants                                            | Use                                             |
| ---------------------------------------------------------- | ----------------------------------------------- |
| Show a tab or section on a form when a choice has a value  | Form Action `showTabWhen` or `showSectionWhen`  |
| Lock a field or section when a choice has a value          | Form Action `lockFieldWhen` or `lockSectionWhen` |
| Offer fewer options of a choice on a form                  | Form Action `filterOptionsWhen` |
| Offer fewer rows in a lookup on a form                     | Form Action `filterLookupBy` or `filterLookupWhen` |
| Fill in or empty a column when something happens on a form | Form Action `setValue`, `setValueWhen`, `clearValue` or `clearValueWhen` |
| Show a message, an explanation or an empty state on a form | Form Block Message Bar or Empty State |
| Show where a record is in a process, on a form             | Form Block Stepper |
| Open and close a section of a form                         | Form Block Accordion |
| Show one part of a form at a time, below the header        | Form Block Tab List |
| Show progress or parts of a total on a form | Form Block Progress Bar |
| Show important values large on a form | Form Block Key Figures |
| Separate parts within one section of a form | Form Block Divider |
| Show the options of a choice column as buttons | Form Control Choice Buttons |
| Open a page as a dialog from a button on the command bar | Command Action `openSideDialog` or `openCenterDialog` |
| A custom page to approve or reject a record              | Page Template Approval |
| Ask for an approval from another custom page, and use the answer there | Page Template Approval with answer |
| Create a record in a few steps, also with related records such as order lines | Page Template Steps |
| Select records in the native lookup window, also only some of the records | Record Picker, with `Filter`   |
| Open a pane next to the page                               | Side Pane Manager                               |
| Open a form or page as a dialog from a custom page         | Page Dialog                                     |
| Create a record from a custom page, with values filled in | Page Dialog, with Table form or Quick create form |
| Return an answer from a custom page in a dialog            | Dialog Result, together with Page Dialog        |
| Show a message that the user must read, or an error with technical details | Message Dialog |
| Show a message that stays on every page, or with a button to a record or page | App Notification |
| Block the app while something runs                         | Busy Overlay                                    |
| Save or open a file from base64 text                       | File Saver                                      |

The toolkit consists of modules, each in its own solution. Check which ones are in the environment before you use them:

- `ModelDrivenToolkitFormActions`: Form Actions, for model-driven forms.
- `ModelDrivenToolkitCommandActions`: Command Actions, for buttons on a command bar.
- `ModelDrivenToolkitFormBlocks`: Form Blocks, for messages and steps on a model-driven form.
- `ModelDrivenToolkitPageTemplates`: templates to copy, only in development. It needs `ModelDrivenToolkitCustomPageControls` there. A copy works without this solution.
- `ModelDrivenToolkitFormControls`: Form Controls, for columns on a model-driven form.
- `ModelDrivenToolkitCustomPageControls`: the controls, for custom pages. An older version is in the solution `ModelDrivenToolkit`, and its control names start with `PowerThomas`.

If a module is missing, say which package the maker has to import.

Never invent a function, parameter or property. Only what is in the references exists.

### Where the logic runs

Form Actions and business rules for a form run in the browser of the user. They help the user, but they do not protect the data. Ask the maker when it is not clear.

| It must apply | Use |
| --- | --- |
| Only for the user on the form | A business rule or a Form Action |
| Always, before the record is saved | A business rule with the scope Entity, a real-time workflow or a plug-in |
| Always, and a moment later is fine | A Power Automate flow. Microsoft advises it instead of a classic background workflow |

The toolkit has nothing for the server. Say so, and explain which of these fits.

### Business rule or Form Action

A business rule has no trigger: it runs when the form opens and after a change. A Form Action runs at the event that the maker chooses.

- **Business rule:** make a column required, show an error and stop saving, use several conditions or a formula, or show and lock a few separate columns based on their current values.
- **Form Action:** check a format, check when saving, allow drafts, follow the stage of a process, show a tab or section, lock a whole section, lock one of several fields of the same column, use a choices column, offer fewer options or rows, do something only on change or on save, or fill in today, now or the current user.
- Does a business rule need extra conditions only to stop it from running at the wrong moment, or does it become long? Use Form Actions, one event handler for each step.
- Is there already a business rule for the same column, tab or section? Change that one, or replace it. Do not let both change the same thing.

## Form Actions

Read [references/form-actions.md](references/form-actions.md) for the functions and their parameters.

For the format of a text, use `checkFormat` with a ready-made format first, then a pattern, and only then `regex:`. Add a message with an example in the languages of the users. Do not write a script for this. In a regex, write `[0-9]` and not `\d`, and use only the signs in the reference.

For a column that must be yes, use `requireYes`. For numbers that must add up, use `checkTotal`, or a formula column when the maker only wants to show the sum. Does the maker want to save a record that is not complete? Add `allowDraftWhen` for the value that means draft.

For a condition on a column that is not a choice, use `filled` or `empty`.

To fill in a value of the row that the user chose in a lookup, first ask if the maker only wants to show it. Then a quick view form or a formula column is better. Must the record keep the value, or may the user change it? Use `copyFromLookup` on **On Change** of the lookup. Look up the column in the table of the lookup, and check that both columns have the same type.

For a condition on the stage of a business process flow, write `process stage` in the place of the column. The value is the **ID** of the stage, never the name, with the name as a note. Look up the ID in the table `processstage` (`processstageid`, with `stagename`, filtered on the process). Can you not do that? Fill in the name, and let the maker copy the ID from the yellow message. Is there more than one process for the table? Ask which stages count.

Form Actions have their own solution, `ModelDrivenToolkitFormActions`. Check that the web resource `mdt_/formactions.js` is in the environment. If it is not, stop and say that the maker has to import `ModelDrivenToolkitFormActions_managed.zip` from the [releases page](https://github.com/PowerThomas/model-driven-toolkit/releases) first.

### Collect the facts

Look these up. Do not guess them.

- The **name** of the tab or section, not the label. It can have no name; then give it one, such as `tab_financial`. In the form XML this is the attribute `name` of `tab` or `section`.
- The **logical name** and the type of the column. The column must be on the form. It may be hidden.
- The **number and label** of every choice.
- The event handlers that are already on the form. If one already changes the same thing, change that one or ask.
- The **moment**, for an action: when the user changes a column, saves, or starts a new record.

### Write the rule

- `showTabWhen`, `showSectionWhen`, `lockFieldWhen`, `lockSectionWhen`, `filterOptionsWhen`, `filterLookupBy`, `filterLookupWhen`, `checkFormat`, `requireYes`, `checkTotal` and `allowDraftWhen` are rules. One rule is one event handler on **On Load** of the form. Do not add a handler to the column: the rule follows its changes.
- `setValue`, `setValueWhen`, `copyFromLookup`, `clearValue` and `clearValueWhen` are actions. Put one on the event that must start it: **On Change** of a column, **On Save**, or **On Load**. On Load only runs for a new record.
- Before you filter a lookup, look at its properties in the form designer: a view with a filter, or filter by related rows. Use those when they are enough.
- For a lookup filter, look up the column in the **table of the lookup**, with its type and its numbers. A wrong name or value gives a yellow message on the form.
- A filter never changes a value. Must the field become empty after another choice? Add `clearValue` to On Change of that column, and tell the maker.
- Do not use On Load to correct existing records. That is a job for the server or a one-time update.
- One event handler does one thing. For more steps at the same moment, add more event handlers.
- Is the column on the form more than once, and must only one field be locked? Use `section/column`, or `header/column`.
- Pass the execution context as first parameter.
- Add every column that the rule uses to **Table Column Dependencies** of the event. This locks the column, so nobody removes it from the form by accident. When a rule changes to another column, update the dependency too. Keep columns that other rules or scripts use.
- Put every value in straight quotes, with a comma between the values. A value without quotes also stops other rules on the form.
- Write a choice as its number, with the label as a note: `"100000001 // Corporate"`. Everything after a space and `//` is a note that the rule does not use. Notes are optional for a maker, but always add them for choices.
- Write notes in the base language of the environment. When you change a rule, check that its notes are still right.

If you can edit the form XML, this is one rule. Every ID is a new GUID. Keep all existing libraries and handlers, and add to them.

```xml
<formLibraries>
  <Library name="mdt_/formactions.js" libraryUniqueId="{GUID}" />
</formLibraries>
<events>
  <event name="onload" application="false" active="false">
    <Handlers>
      <Handler functionName="ModelDrivenToolkit.FormActions.showTabWhen" libraryName="mdt_/formactions.js" handlerUniqueId="{GUID}" enabled="true" passExecutionContext="true" parameters="&quot;tab_financial&quot;, &quot;contoso_type&quot;, &quot;100000001 // Corporate&quot;" />
    </Handlers>
    <dependencies>
      <dependency id="contoso_type" />
    </dependencies>
  </event>
</events>
```

For a column, the event is `<event name="onchange" application="false" active="false" attribute="contoso_phase">`. For saving, it is `<event name="onsave" application="false" active="false">`. The handlers are the same.

`formLibraries` and `events` are children of `form`, after `tabs` and `header`. Work in an unmanaged solution, keep a copy of the form XML, and publish the table after the change.

If you cannot edit the form, give the maker the steps: select the form or the column, then **Events** > the event > **Event Handler**, then the library, the function, the check box for the execution context and the line with parameters. After that, **Table Column Dependencies** with the column.

### Check the rule

Open a record in the published app, not only in the form designer. Try a matching value, another value and an empty value. For an action, also check that opening an existing record changes nothing. A yellow message that starts with "Form Actions" tells what to fix.

Tell the maker:

- the rule in one sentence, and where to change it: the event and the event handler;
- that it only works on this form: a hidden tab or a locked field is not security, and imports and flows do not run it;
- that a required column that is only on a hidden tab or section does not stop saving.

## Form Blocks

Read [references/form-blocks.md](references/form-blocks.md) for the blocks and their parameter. Check that the web resource of the block, such as `mdt_/messagebar.html`, is in the environment.

- A block is an HTML web resource on the form. Everything is in **Custom parameter data**. Do not add a script or an event handler.
- Put a block that belongs to the whole form in its own section without a label, at the top of the first tab. A block is only visible on its own tab. Put a message about a subgrid in the section of that subgrid.
- A block works on a main form. Power Apps does not allow it on a quick create form. Use a business rule or a Form Action there.
- Hide the label. Use a height of 1 row for one line of text, a Stepper, an Accordion or a Tab List, 2 or more for a longer text, and 2 or 3 for an Empty State.
- Add `| until saved` to a text that only matters on a new record, such as a message above a subgrid.
- Do not use a Stepper on a form that opens in a side pane. It stays empty there.
- A Stepper needs its column on the form. Look up its logical name and the numbers of the options. Do not guess them.
- Add a note with the labels of the options: `contoso_phase | 100000000, 100000001 // Draft, In review`.
- An Accordion is the title of its own section. Put it in the first row, over the full width, with `open` or `closed`. Give the section a clear label and set `showlabel="false"` on the section.
- For a few columns, put a Tab List in the first row of their section and fill in the logical names of the columns. For more columns, give every tab its own section with a clear `name`, and put the block in its own section above them.
- Use the normal tabs of the form for large parts. Use a Tab List for small parts.
- Does a rule such as `showSectionWhen` hide a section that a Tab List shows? Add the same rule for the section with the block.
- Tell the maker to turn on **Show hidden** in the form designer to see all columns.
- A Progress Bar and Key Figures need their columns on the form. They only show values, so do not remove the fields that users fill in.
- For figures in separate cards, use a form tab with two or three columns and a section with one block in each. For figures in one card, use one block with all columns.
- Ask in which languages the app is used, and add them to the message.

In the form XML, a block is one cell. Every ID is a new GUID, and the name after `WebResource_` is unique on the form. A block of 2 rows is followed by one empty `<row />`. Always fill in `WebResourceId`. The ID of each block is in the reference and is the same in every environment. Without it the block works, but the form designer shows "Name not found" and an empty parameter, so the maker cannot change it.

```xml
<row>
  <cell id="{GUID}" showlabel="false" rowspan="1" colspan="1" auto="false">
    <labels><label description="Save first" languagecode="1033" /></labels>
    <control id="WebResource_savefirst" classid="{9FDF5F91-88B1-47f4-AD53-C11EFC01A01D}">
      <parameters>
        <Url>mdt_/messagebar.html</Url>
        <PassParameters>true</PassParameters>
        <Data>info | Save the order first. | Then you can add order lines. | until saved</Data>
        <ShowOnMobileClient>true</ShowOnMobileClient>
        <Security>false</Security>
        <Scrolling>auto</Scrolling>
        <Border>false</Border>
        <WebResourceId>{822abf3b-fca8-4a32-a104-91e99c8e907c}</WebResourceId>
      </parameters>
    </control>
  </cell>
</row>
```

Check it in the published app: a new record, the first save, and a change of the column. A text that starts with "Message Bar:", "Stepper:", "Accordion:", "Tab List:", "Progress Bar:" or "Key Figures:", or an Empty State with the title "Empty State", tells what to fix.

## Form Controls

Read [references/form-controls.md](references/form-controls.md) for the controls and their settings. Check that the control, such as `mdt_ModelDrivenToolkit.ChoiceButtons`, is in the environment.

- Choice Buttons is for choice and choices columns with a few options. Keep the standard field for more than about seven options.
- The names, the order and the colors of the options come from the column. Do not put them anywhere else.
- **Full width** fills the field. The label stays in front of it. Hide the label only if the maker asks for it, and the options say enough without it.
- Use **Colors of the options** when the color means something, such as a priority. Use **Color of the theme** in all other cases.
- In the form designer: select the column, then **Components** > **+ Component** > **Choice Buttons**.

In the form XML, give the `control` of the column a `uniqueid`, and add one `controlDescription` with the same ID to `controlDescriptions`, a child of `form`. `classid` is the one that the column already has. Form factors 0, 1 and 2 are web, phone and tablet.

```xml
<controlDescription forControl="{GUID}">
  <customControl id="{classid of the column}">
    <parameters><datafieldname>contoso_priority</datafieldname></parameters>
  </customControl>
  <customControl formFactor="0" name="mdt_ModelDrivenToolkit.ChoiceButtons">
    <parameters>
      <Choice>contoso_priority</Choice>
      <Layout type="Enum" static="true">horizontal</Layout>
      <ButtonWidth type="Enum" static="true">fit</ButtonWidth>
      <Colors type="Enum" static="true">choice</Colors>
    </parameters>
  </customControl>
  <!-- Repeat the last customControl with formFactor="1" and formFactor="2". -->
</controlDescription>
```

The values are `horizontal` or `vertical`, `fit` or `full`, and `choice` or `theme`.

## Page Templates

There are three templates: **Approval**, [**Approval with answer**](#approval-with-answer) and [**Steps**](#steps). A maker gets one with **Save as** from the solution `ModelDrivenToolkitPageTemplates`. Never change the template itself, only the copy.

### Approval

A complete custom page to approve or reject one record.

The complete text is in this skill:

- [references/approval-formulas.txt](references/approval-formulas.txt), for the property **Formulas** of App.
- [references/approval-screen.yaml](references/approval-screen.yaml), the screen. It has the names that the screen uses.

**Is a page a copy of the template?** Then the property **Formulas** of App has the parts YOUR DATA, YOUR LOGIC and HOW IT WORKS, and the screen has the button `btnApprove`. If you cannot see the page, ask the maker. If it is a copy, give only the new text for **Formulas**. Otherwise give both texts, and the steps to paste them: select **App** > **Formulas** and paste the first text, use **Paste** in the menu of a screen for the second text, and delete the empty screen.

Change only the parts YOUR DATA and YOUR LOGIC. Keep every name in them, because the screen uses them: `Subtitle`, `RecordDetails` with `Label` and `Value`, `ReasonIsRequired`, `ReasonLabel` and `SaveDecision`. Leave the screen as it is, unless the maker asks for something else on it. This is an example for a table Orders:

```powerfx
CurrentRecord = LookUp(Orders, Order = RecordId);
Subtitle = CurrentRecord.Name;
RecordDetails = Table(
    { Label: "Supplier", Value: CurrentRecord.Supplier },
    { Label: "Amount", Value: Text(CurrentRecord.Amount, "#,##0.00") },
    { Label: "Urgency", Value: Text(CurrentRecord.Urgency) }
);

SaveDecision(Outcome: Text, Reason: Text): Boolean = {
    Patch(Orders, CurrentRecord, {
        Status: If(Outcome = "approve", 'Status (Orders)'.Approved, 'Status (Orders)'.Rejected),
        'Status note': Reason
    });
    true
};
```

- Look up the names of the table, the columns and the choices. Do not guess them. Power Fx uses display names. The unique ID column normally has the display name of the table, such as `Order` in the table Orders. A choice that belongs to one table is called `'Status (Orders)'`. A global choice only has its own name. If you cannot look up a name, say which names the maker has to check.
- Give the maker the steps in this order: **Add data** with the table, paste the formulas, check that there are no errors, publish the page, add the page to the app, publish the app.
- `Value` is always a text, so put `Text()` around dates, numbers and choices.
- The title of the dialog comes from the button. Do not repeat it on the page.
- Keep `true` as the last line of `SaveDecision`. When saving fails, the page still shows the error and stays open. This is tested.
- The page already splits the extra input from the record ID. Do not change the part HOW IT WORKS.
- The reason can have 2000 characters. Check that the column is long enough.
- The texts on the page and the title of the dialog have one language. Ask which one. Without an answer, use the base language of the environment and say so.
- The template does not check who may decide, or if the record is ready for a decision. Tell the maker, and ask if the buttons must hide in some phases. Real protection is in security roles or server logic.
- In a Power Apps Studio with a decimal comma, such as Dutch, these texts give errors. Tell the maker to set the language of the browser to English while pasting.

The buttons are two Command Actions with `openCenterDialog`, the same page, the size `560px x 420px` and the extra input `approve` or `reject`.

### Approval with answer

Use this template only when another custom page asks for the approval and handles the answer. In all other cases use **Approval**, because it needs no control. Check that `ModelDrivenToolkitCustomPageControls` 2.0.0 or newer is in the environment. The complete text:

- [references/approval-with-answer-formulas.txt](references/approval-with-answer-formulas.txt), for the property **Formulas** of App.
- [references/approval-with-answer-screen.yaml](references/approval-with-answer-screen.yaml), the screen with Dialog Result.
- [references/approval-with-answer-open-button.yaml](references/approval-with-answer-open-button.yaml), a button and Page Dialog for the page that opens the dialog.

You recognize a copy by the control `pcfAnswer`. The part YOUR DATA is the same as in Approval. The differences:

- It saves nothing. `AnswerFor` makes the answer, with `outcome` (`approve` or `reject`) and `reason`. Add a value there if the other page needs it.
- The other page saves the decision in `OnCompleted` of `pcfApproval`. Read the values with `ParseJSON`, and keep the check on `IsBlank`: without an answer the user closed the dialog.
- Fill in `PageName`, `TableName` and `RecordId` of `pcfApproval`. Without a table or a record, **Cancel** does not close the dialog.
- The user always sees both buttons. The page that opens it cannot choose approve or reject in advance.
- Before the maker pastes a text with a control, the control must be on that page: **Insert** > **Get more components** > **Code**. The template needs Dialog Result, and the page that opens it needs Page Dialog.

### Steps

The template **Steps** is a wizard: it creates one record in a few short steps, also with related records such as order lines. Do not suggest it when one short form or a quick create form does the job. It needs no control. The complete text:

- [references/steps-formulas.txt](references/steps-formulas.txt), for the property **Formulas** of App.
- [references/steps-screen.yaml](references/steps-screen.yaml), the screen.

You recognize a copy by the formula `WizardSteps`. The [guide for makers](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/page-template-steps.md) has the same steps with pictures.

Change the parts YOUR DATA and YOUR LOGIC, and the containers `conStep…` on the screen. Leave the part HOW IT WORKS, and `conRail`, `conStepsTop`, `conHead`, `conStepFinish` and `conButtons`. Keep these names, because the screen uses them: `WizardSteps` (`Step`, `Title`, `Heading`, `Description`, `Show`), `Checks` (`Step`, `Field`, `Problem`), `SummaryDetails` (`Step`, `Label`, `Value`), `OrderLines` and `SaveAll`.

- **A field** is one container with a label (`FieldLabel("Name", true)` in `HtmlText`), an input, and a text with `ProblemWith("Name")`. The input, the text and the container refer to each other, so rename all of them together. Every field also needs a line in `Answers`, and where needed in `Checks`, `SummaryDetails` and `SaveAll`.
- **A step** is one line in `WizardSteps` and one container in `conContent` with `Visible` = `CurrentStep = "<Step>"`. The two names must be the same. Steps have names and no numbers, so other steps do not change.
- The name in `Field` of `Checks` must be the same as in `ProblemWith`. Otherwise **Next** does nothing and shows no message.
- All other formulas read `Answers`, not the inputs.
- In `SaveAll`, use the example in the comment. Keep the second `Patch` inside the `IfError` of the first one: Power Fx goes on after an error, so otherwise a failed order still gets lines. Keep `true` as the last line.
- Removing the order after a failed line is not a transaction, and the user needs the right to delete. Tell the maker. For all or nothing, use a Custom API.
- Give every input `LayoutMinWidth: =16`. Without it, a combo box in a narrow container opens its list over another field.
- A named formula cannot have the name of a page in the environment, a screen or a control. Do not call a formula `Steps`.
- Paste the screen first and then the formulas, because the formulas read the inputs on the screen.
- The checks only work on this page. Rules that always apply belong in Dataverse.

The button is a Command Action `openSideDialog` on the view, with **SelectedControl** and the size `900px // width`. Then hide the standard **New** in the command bar designer: **Edit command bar** > **Main grid** > **New** > **Hide**, for every **New** in the list. Tell the maker that **New** is also on the form, subgrids and associated views, and that hiding is not security. With another way to open the page, send `entityName`: without a table or a record, `Back()` does not close the dialog.

## Command Actions

Read [references/command-actions.md](references/command-actions.md) for the functions and their parameters. Check that the web resource `mdt_/commandactions.js` is in the environment.

First check if you need it: to open a custom page full screen, use `Navigate` in a Power Fx command.

- Look up the logical name of the custom page, such as `contoso_approve_ab12c`. For a generative page, look up its ID. Do not guess them.
- Make sure that the page is in the same app as the button. If it is not, the button shows an error that the page did not open.
- The maker adds a command in the app designer: the table > **Edit command bar** > **Main form**, or a view or subgrid > **New command**.
- One command has one action: **Run JavaScript**, the library, the function, and one row per parameter.
- Choose **PrimaryControl** on a form and **SelectedControl** on a view or subgrid. All other parameters are **String**.
- Always add a note that says what the value is, such as `Approve // title` or `600px // width`. The designer only shows "Parameter 3", so without a note the maker cannot see what it means.
- Two buttons that do almost the same, such as Approve and Reject, can share one page. Give each button its own extra input (parameter 6), and change how the page reads `Param("recordId")`: with an extra input it is more than an ID.
- Leave out the last parameters that the maker does not need. A shorter command is easier to change.
- On a view or subgrid, set **Visibility** to the formula `CountRows(Self.Selected.AllItems) = 1`. With only **Show**, the button disappears as soon as the user selects a row. That is only right for a button that needs no row, such as New.
- The page must handle a missing record: `If(IsBlank(Param("recordId")), ...)`. The Approval template opens from a saved form, so there it always has a record.

Test in the published app: click the button with a changed form, with one selected row, and close the dialog.

## Controls for custom pages

Read [references/controls.md](references/controls.md) for the properties, outputs and events. The [maker guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/maker-experience.md) has complete examples.

- A control runs once every time its `RequestId` gets a new value. Set a variable to `Text(GUID())` in the button, and use that variable as `RequestId`.
- Set the other properties before or together with the request ID.
- Continue in `OnCompleted`. Handle a failure in `OnFailed` with `ErrorCode` and `ErrorMessage`.
- Check `IsAvailable` first, and give the user a Power Fx alternative when it is false.
- To offer only some records, set `Filter` of Record Picker. Write one condition on every line, and a record must fit all of them:

  ```powerfx
  $"parentcustomerid = {ctxCustomerId}
  contoso_role = 100000001; 100000002 // Lawyer, Notary"
  ```

  | Type of column | Comparisons | Value |
  | --- | --- | --- |
  | Text | `=`, `<>`, `contains`, `starts with` | Text. A semicolon starts a new value |
  | Number | `=`, `<>`, `>`, `>=`, `<`, `<=` | `1250.50`. From Power Fx: `Text(x, "0.00", "en-US")` |
  | Date | `=`, `<>`, `>`, `>=`, `<`, `<=` | `today`, `today - 30`, `2027-01-31`. From Power Fx: `Text(x, "yyyy-mm-dd")` |
  | Choice, yes/no | `=`, `<>` | The number, with a note for the label |
  | Lookup | `=`, `<>` | The ID of a row, or `me` for the current user |
  | All types | `is empty`, `is not empty` | None |

  Put a semicolon between several values of `=`, `<>`, `contains` and `starts with`; one match is enough. With several tables, write `contact.statecode`. An empty value is a mistake, so leave that line out with `If(IsBlank(...))`. `<>` also gives records where the column is empty. FetchXML, OData and "or" between columns do not work here: use a view with `DefaultViewId`.
- `DefaultViewId` and `ViewIds` need the GUID of a system view, with its name as a note: `"<GUID> // Active Accounts"`. Look up the GUID yourself when you can reach Dataverse: read `savedqueryid` and `name` from `savedqueries` where `returnedtypecode` is the table. Otherwise ask the maker to open the view in the app and copy the part after `viewid=`. Never use `'Accounts (Views)'.'Active Accounts'` here: Power Fx only gives its name, which can differ per language. A view and a `Filter` work together. With only a view, set `HideRecentRecords` to `true`, because recent records do not have to fit the view.
- To create a record, use Page Dialog with `PageType` Table form, or Quick create form when the table allows it. Set `ParentTableName` and `ParentRecordId` first: the form then fills in the lookup to the parent and the mapped columns. For other columns, set `DefaultValues`, with one column on every line:

  ```powerfx
  $"contoso_name = {txtName.Value}
  contoso_type = 100000001 // Corporate
  contoso_account = {ctxAccountId}"
  ```

  Write a choice as its number, choices as `1; 2`, yes/no as `1` or `0`, a number as `1250.50`, a date as `2027-01-31` or `2027-01-31 14:30`, and a lookup as the ID of the record. For a lookup to more than one table, put the table in front: `contoso_customer = account: <ID>`. Use `me` for the current user. A line without a value fills in nothing. The column must be on the form, because the form skips other columns without a message. This only works for a new record, so leave `RecordId` blank.
- After Page Dialog, check `SavedRecordId`: it is blank when the user cancelled. A quick create form can save more records, and `SavedRecordIds` has them all.
- Choose how to tell the user something: `Notify` for a short message, `Confirm` for a question with two answers, Message Dialog for something the user must read first, App Notification for a message that must stay after the page closes or that needs a button. App Notification shows one message at a time in the app. Its button opens `PageName`, or `TableName` with `RecordId`, and cannot run a formula. `Title`, `ButtonText` and `DialogWidth` only work with `DialogType` Message, and `Details` only with Error. The error dialog does not show `Details`, so put what the user must know in `Message`.
- Busy Overlay has no request ID. It follows `IsBusy`.
- Test in the published model-driven app. The controls need the app around the page.

Tell the maker that Microsoft does not support some of the platform methods that the controls use. The [README](https://github.com/PowerThomas/model-driven-toolkit#before-you-use-it-in-production) explains the risk.
