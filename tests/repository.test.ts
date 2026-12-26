import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const CONTROLS = {
  BusyOverlay: {
    code: readFileSync('BusyOverlay/index.ts', 'utf8'),
    manifest: readFileSync('BusyOverlay/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('BusyOverlay/strings/BusyOverlay.1033.resx', 'utf8'),
  },
  FileSaver: {
    code: readFileSync('FileSaver/index.ts', 'utf8'),
    manifest: readFileSync('FileSaver/ControlManifest.Input.xml', 'utf8'),
    labels: readFileSync('FileSaver/strings/FileSaver.1033.resx', 'utf8'),
  },
  PageDialog: {
    code: readFileSync('PageDialog/index.ts', 'utf8'),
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

function matches(text: string, pattern: RegExp): string[] {
  return [...new Set([...text.matchAll(pattern)].map((match) => match[1]))].sort();
}

// pcf-scripts merges the generated types of all controls in one project, so the compiler cannot
// notice that a control reads a property that only another control declares.
for (const [name, { code, manifest, labels }] of Object.entries(CONTROLS)) {
  test(`${name} code, manifest and labels agree`, () => {
    const inputs = matches(manifest, /<property name="(\w+)"[^>]*usage="input"/g);
    const used = matches(code, /(?:inputs|parameters)\.(\w+)\.raw/g);
    assert.deepEqual(
      used,
      inputs.filter((input) => input !== 'RequestId'),
    );
    const keys = matches(manifest, /(?:display-name|description)-key="(\w+)"/g);
    assert.deepEqual(keys, matches(labels, /<data name="(\w+)"/g));
  });
}

test('only the approved file reaches for the global Client API', () => {
  const pattern = String.raw`\bXrm\b|window\.(parent|top)`;
  const files = ['*.ts', ':!tests', ':!*/generated/*'];
  const found = execFileSync('git', ['grep', '--untracked', '-lE', pattern, '--', ...files]);
  assert.deepEqual(found.toString().trim().split('\n'), ['core/host/platform-access.ts']);
});
