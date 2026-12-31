import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const CONTROLS = {
  BusyOverlay: {
    code: readFileSync('BusyOverlay/index.ts', 'utf8'),
    manifest: readFileSync('BusyOverlay/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('BusyOverlay/strings/BusyOverlay.1033.resx', 'utf8'),
  },
  ChoiceButtons: {
    code: readFileSync('form-controls/ChoiceButtons/index.ts', 'utf8'),
    manifest: readFileSync('form-controls/ChoiceButtons/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('form-controls/ChoiceButtons/strings/ChoiceButtons.1033.resx', 'utf8'),
  },
  DialogResult: {
    code: readFileSync('DialogResult/index.ts', 'utf8'),
    manifest: readFileSync('DialogResult/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('DialogResult/strings/DialogResult.1033.resx', 'utf8'),
  },
  MessageDialog: {
    code: readFileSync('MessageDialog/index.ts', 'utf8'),
    manifest: readFileSync('MessageDialog/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('MessageDialog/strings/MessageDialog.1033.resx', 'utf8'),
  },
  AppNotification: {
    code: readFileSync('AppNotification/index.ts', 'utf8'),
    manifest: readFileSync('AppNotification/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('AppNotification/strings/AppNotification.1033.resx', 'utf8'),
  },
  FileSaver: {
    code: readFileSync('FileSaver/index.ts', 'utf8'),
    manifest: readFileSync('FileSaver/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('FileSaver/strings/FileSaver.1033.resx', 'utf8'),
  },
  PageDialog: {
    code:
      readFileSync('PageDialog/index.ts', 'utf8') +
      readFileSync('PageDialog/new-record.ts', 'utf8'),
    manifest: readFileSync('PageDialog/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('PageDialog/strings/PageDialog.1033.resx', 'utf8'),
  },
  RecordPicker: {
    code: readFileSync('RecordPicker/index.ts', 'utf8'),
    manifest: readFileSync('RecordPicker/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('RecordPicker/strings/RecordPicker.1033.resx', 'utf8'),
  },
  SidePaneManager: {
    code: readFileSync('SidePaneManager/index.ts', 'utf8'),
    manifest: readFileSync('SidePaneManager/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('SidePaneManager/strings/SidePaneManager.1033.resx', 'utf8'),
  },
};

// Canvas gives every control these properties. A PCF property with the same name is merged with it:
// the size of the control on the page then also becomes the size of the dialog or pane.
const CANVAS_PROPERTIES = [
  'BorderColor',
  'BorderStyle',
  'BorderThickness',
  'Color',
  'DisplayMode',
  'Fill',
  'Height',
  'Icon',
  'TabIndex',
  'Tooltip',
  'Visible',
  'Width',
  'X',
  'Y',
];

function matches(text: string, pattern: RegExp): string[] {
  return [...new Set([...text.matchAll(pattern)].map((match) => match[1]))].sort();
}

// pcf-scripts merges the generated types of all controls in one project, so the compiler cannot
// notice that a control reads a property that only another control declares.
for (const [name, { code, manifest, labels }] of Object.entries(CONTROLS)) {
  test(`${name} code, manifest and labels agree`, () => {
    const inputs = matches(manifest, /<property name="(\w+)"[^>]*usage="input"/g);
    const used = matches(code, /\b([A-Z]\w+)\.raw/g);
    assert.deepEqual(
      used,
      inputs.filter((input) => input !== 'RequestId'),
    );
    const properties = matches(manifest, /<property name="(\w+)"/g);
    assert.deepEqual(
      properties.filter((property) => CANVAS_PROPERTIES.includes(property)),
      [],
    );
    const keys = matches(manifest, /(?:display-name|description)-key="(\w+)"/g);
    assert.deepEqual(keys, matches(labels, /<data name="(\w+)"/g));
  });
}
