The first preview of Form Actions: ready-made functions for event handlers on model-driven forms. You fill in parameters and do not write code.

- **`showTabWhen`** shows a tab when a choice, choices, yes/no or status column has one of the values you list.
- **Skill for AI assistants.** `model-driven-toolkit-skill.zip` tells an assistant how to use Form Actions and the controls of the toolkit.

## Install

1. Import `ModelDrivenToolkitFormActions_managed.zip`. It contains one script, `powtho_/modeldriventoolkit/formactions.js`, and no tables.
2. Follow the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-actions.md).

The controls of the toolkit are a separate solution. You do not need them for Form Actions.

## This is a preview

We want to know if the rules are easy to set up, and which function you need next. Tell us in an [issue](https://github.com/PowerThomas/model-driven-toolkit/issues). Try it in a development environment first.

## Known limits

- A value without quotes is a script error from the platform. It can also stop other rules on the form.
- A required column that is only on a hidden tab does not stop the user from saving.
- Not tested in an app yet: yes/no and status columns, quick create forms and the mobile app.
