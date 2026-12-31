Two new blocks for long forms. Your existing blocks stay the same.

- **Accordion:** the title of a section, which opens and closes that section. Fill in `open` or `closed`. The title is the label of the section.
- **Tab List:** tabs that show one part of the form at a time, such as `Address: contoso_street | Invoice: contoso_amount`. Use columns in the same section, or other sections. Add `pills` for round buttons or `vertical` for tabs below each other.

Power Apps does not check a required column when its field is hidden, so the blocks do. A section with an empty required column cannot close, and a Tab List goes to the tab with that column when the user saves.

**Fixed:** a message with `until saved` could stay after saving, when another block was on a tab or in a section that was not visible yet.

## Install or update

Import `ModelDrivenToolkitFormBlocks_managed.zip`, also over an older version. You do not have to change your forms. See the [guide](https://github.com/PowerThomas/model-driven-toolkit/blob/main/docs/form-blocks.md).

## Known limits

- A block cannot be on a quick create form. Power Apps does not allow it.
- In a side pane, an Accordion has no title and everything stays visible.
- Power Apps gives every web resource a height of at least 49 pixels, so there is some empty space around a title.
- A hidden field helps the user on the form. It does not protect data.
