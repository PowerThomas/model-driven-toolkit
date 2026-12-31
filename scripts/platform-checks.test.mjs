import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkTypes, compareDocuments, fingerprint } from './platform-checks.mjs';

const PCF = '@types/powerapps-component-framework';
const CLIENT = '@types/xrm';
const pcf =
  'openFile(file): void; openAlertDialog(text): void; openErrorDialog(error): void; lookupObjects(options): void;';
const client =
  'navigateTo(page): void; sidePanes: {}; showProgressIndicator(m): void; closeProgressIndicator(): void; addGlobalNotification(n): void; clearGlobalNotification(id): void;';

test('the known situation raises no alert', () => {
  assert.deepEqual(
    checkTypes(
      new Map([
        [PCF, pcf],
        [CLIENT, client],
      ]),
    ),
    [],
  );
});

test('new official support and removed methods are both reported', () => {
  const findings = checkTypes(
    new Map([
      [PCF, `${pcf} navigateTo(page): void;`],
      [CLIENT, client.replace('sidePanes', 'panes')],
    ]),
  );
  assert.equal(findings.length, 2);
  assert.match(findings[0], /official navigateTo/);
  assert.match(findings[1], /no longer declares sidePanes/);
});

test('only article text affects a fingerprint', () => {
  const page = (body, extra = '') => `<main>${extra}<h1>Title</h1>${body}</main>`;
  const original = fingerprint(page('<p class="a">Text</p>'));
  assert.equal(
    fingerprint(page('<p class="b">Text</p><script>track(1)</script>', '<nav>x</nav>')),
    original,
  );
  assert.notEqual(fingerprint(page('<p>Other text</p>')), original);
  assert.throws(() => fingerprint('<html>Sign in</html>'), /no recognizable article/);
});

test('changed and unreviewed documents are listed', () => {
  const current = new Map([
    ['a', '1'],
    ['b', '2'],
    ['c', '3'],
  ]);
  assert.deepEqual(compareDocuments({ a: '1', b: '9' }, current), [
    'Documentation changed: b',
    'Not reviewed yet: c',
  ]);
});
