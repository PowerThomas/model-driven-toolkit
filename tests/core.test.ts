import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildDialogOptions, DialogFields } from '../core/dialog-options';
import { buildFile } from '../core/file-content';
import { guid, list, positive } from '../core/inputs';
import { toOperationError } from '../core/operation-error';
import { buildPageInput, PageFields } from '../core/page-target';
import { RequestGate } from '../core/request-gate';

const ID = '11111111-2222-3333-4444-555555555555';
const invalidRequest = { code: 'INVALID_REQUEST' };

test('a request ID runs once and the first value is only a baseline', () => {
  const gate = new RequestGate();
  assert.equal(gate.accept('old'), undefined);
  assert.equal(gate.accept('old'), undefined);
  assert.equal(gate.accept('new'), 'new');
  assert.equal(gate.accept('new'), undefined);
  assert.equal(gate.accept(null), undefined);
  assert.equal(gate.accept('new'), 'new');
});

test('each page type maps to its Client API input', () => {
  const cases: [PageFields, object][] = [
    [
      { pageType: 'custom', pageName: ' contoso_page ', tableName: 'account', recordId: `{${ID}}` },
      { pageType: 'custom', name: 'contoso_page', entityName: 'account', recordId: ID },
    ],
    [
      { pageType: 'entityrecord', tableName: 'account' },
      { pageType: 'entityrecord', entityName: 'account' },
    ],
    [
      { pageType: 'entityrecord', tableName: 'account', recordId: ID, formId: ID },
      { pageType: 'entityrecord', entityName: 'account', entityId: ID, formId: ID },
    ],
    [
      { pageType: 'entitylist', tableName: 'account', viewId: ID },
      { pageType: 'entitylist', entityName: 'account', viewId: ID },
    ],
    [{ pageType: 'dashboard' }, { pageType: 'dashboard' }],
    [
      { pageType: 'webresource', pageName: 'contoso_/page.html', data: 'a=1' },
      { pageType: 'webresource', webresourceName: 'contoso_/page.html', data: 'a=1' },
    ],
    [
      { pageType: 'generative', pageName: ID },
      { pageType: 'generative', pageId: ID },
    ],
  ];
  for (const [fields, expected] of cases) {
    assert.deepEqual(buildPageInput(fields), expected);
  }
});

test('incomplete or malformed pages are rejected before anything opens', () => {
  const cases: PageFields[] = [
    { pageType: 'custom' },
    { pageType: 'custom', pageName: 'page', recordId: 'not-a-guid' },
    { pageType: 'entityrecord' },
    { pageType: 'entityrecord', tableName: 'My Table' },
    { pageType: 'generative', pageName: 'name' },
    { pageType: 'unknown' as 'custom' },
  ];
  for (const fields of cases) {
    assert.throws(() => buildPageInput(fields), invalidRequest);
  }
});

test('dialog sizes are optional and checked', () => {
  const fields: DialogFields = {
    openAs: 'side',
    title: '',
    width: 450,
    widthUnit: 'px',
    height: 0,
    heightUnit: '%',
  };
  assert.deepEqual(buildDialogOptions(fields), {
    target: 2,
    position: 2,
    width: { value: 450, unit: 'px' },
  });
  assert.equal(buildDialogOptions({ ...fields, openAs: 'center' }).position, 1);
  assert.throws(() => buildDialogOptions({ ...fields, height: 120 }), invalidRequest);
  assert.throws(() => buildDialogOptions({ ...fields, width: -1 }), invalidRequest);
});

test('file content accepts base64, data URIs and Power Fx JSON output', () => {
  const plain = buildFile('SGVsbG8=', 'hello.txt', 'text/plain');
  assert.deepEqual(plain, {
    fileContent: 'SGVsbG8=',
    fileName: 'hello.txt',
    fileSize: 1,
    mimeType: 'text/plain',
  });
  const fromPowerFx = buildFile('"data:image/png;base64,SGVsbG8="', 'image.png', '');
  assert.equal(fromPowerFx.fileContent, 'SGVsbG8=');
  assert.equal(fromPowerFx.mimeType, 'image/png');
  assert.equal(buildFile('SGVsbG8=', 'x.bin', null).mimeType, 'application/octet-stream');
  for (const [content, name] of [
    ['', 'a.txt'],
    ['not base64!', 'a.txt'],
    ['SGVsbG8', 'a.txt'],
    ['SGVsbG8=', ''],
    ['SGVsbG8=', '../a.txt'],
  ]) {
    assert.throws(() => buildFile(content, name, ''), invalidRequest);
  }
});

test('small input helpers', () => {
  assert.deepEqual(list(' a; b,c ;'), ['a', 'b', 'c']);
  assert.equal(guid('  ', 'Id'), undefined);
  assert.equal(positive(0, 'Width'), undefined);
  assert.throws(() => positive(-5, 'Width'), invalidRequest);
});

test('host errors keep their message, whatever shape they have', () => {
  assert.equal(toOperationError({ message: 'No access' }).message, 'No access');
  assert.equal(toOperationError('text').message, 'text');
  assert.equal(toOperationError(undefined).code, 'HOST_ERROR');
});
