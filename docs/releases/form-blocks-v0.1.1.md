A small fix for Form Blocks.

- **Stepper, Message Bar and Empty State** could miss the values of the record when a table opened for the first time in a browser. The Stepper then showed no current step, and a message with `until saved` left an empty space. The blocks now look again a few times in the first seconds after opening.

## Install

Import `ModelDrivenToolkitFormBlocks_managed.zip` over the older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-blocks.md).
