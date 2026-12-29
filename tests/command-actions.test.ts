import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, test, TestContext } from 'node:test';
import * as actions from '../command-actions';
import { setClientApi } from './helpers';

const ID = '{3F2504E0-4F89-11D3-9A0C-0305E82C3301}';
const PLAIN_ID = '3f2504e0-4f89-11d3-9a0c-0305e82c3301';
const PAGE = 'contoso_approve_ab12c';

let log: unknown[] = [];
/** The time that a dialog stays open. */
let step = 1000;

beforeEach((context) => {
  log = [];
  step = 1000;
  let now = 0;
  const { mock } = context as TestContext;
  mock.method(console, 'error', () => undefined);
  mock.method(performance, 'now', () => (now += step));
  setClientApi({
    Navigation: {
      navigateTo: (...parameters: unknown[]) => {
        log.push(['open', ...parameters]);
        return Promise.resolve();
      },
      openAlertDialog: ({ text }: { text: string }) => {
        log.push(['message', text]);
        return Promise.resolve();
      },
      openErrorDialog: ({ message }: { message: string }) => {
        log.push(['error', message]);
        return Promise.resolve();
      },
    },
  });
});

afterEach(() => {
  setClientApi(undefined);
});

function form({ id = ID, dirty = false, valid = true, refuse = false } = {}) {
  return {
    data: {
      entity: { getId: () => id, getEntityName: () => 'contoso_order' },
      getIsDirty: () => dirty,
      isValid: () => valid,
      save: () => {
        log.push('save');
        id = id || ID;
        return refuse ? Promise.reject(new Error('required')) : Promise.resolve();
      },
      refresh: () => {
        log.push('refresh');
        return Promise.resolve();
      },
    },
    ui: { refreshRibbon: () => undefined },
  };
}

const grid = (...ids: string[]) => ({
  getEntityName: () => 'contoso_order',
  getGrid: () => ({
    getSelectedRows: () => ({
      get: () => ids.map((id) => ({ data: { entity: { getId: () => id } } })),
    }),
  }),
  refresh: () => log.push('refresh'),
});

const page = (recordId?: string) => ({
  pageType: 'custom',
  name: PAGE,
  entityName: 'contoso_order',
  ...(recordId && { recordId }),
});

test('a form button opens the page with its record and refreshes the form', async () => {
  await actions.openSideDialog(form(), PAGE);
  assert.deepEqual(log, [['open', page(PLAIN_ID), { target: 2, position: 2 }], 'refresh']);
});

test('an ID opens a generative page', async () => {
  await actions.openSideDialog(form(), PLAIN_ID, '', '', 'nothing');
  assert.deepEqual(log, [
    [
      'open',
      {
        pageType: 'generative',
        pageId: PLAIN_ID,
        entityName: 'contoso_order',
        recordId: PLAIN_ID,
      },
      { target: 2, position: 2 },
    ],
  ]);
});

test('title, size and notes are read', async () => {
  await actions.openCenterDialog(form(), `${PAGE} // Approve`, 'Approve', '60% x 400px', 'nothing');
  assert.deepEqual(log, [
    [
      'open',
      page(PLAIN_ID),
      {
        target: 2,
        position: 1,
        title: 'Approve',
        width: { value: 60, unit: '%' },
        height: { value: 400, unit: 'px' },
      },
    ],
  ]);
});

test('changes and new records are saved first', async () => {
  await actions.openSideDialog(form({ dirty: true }), PAGE, '', '', 'nothing');
  await actions.openSideDialog(form({ id: '' }), PAGE, '', '', 'nothing');
  assert.deepEqual(
    log.map((entry) => (Array.isArray(entry) ? (entry as unknown[])[1] : entry)),
    ['save', page(PLAIN_ID), 'save', page(PLAIN_ID)],
  );
});

test('the dialog stays closed when the form cannot be saved', async () => {
  await actions.openSideDialog(form({ valid: false, refuse: true }), PAGE);
  assert.deepEqual(log, ['save']);
});

test('a view or subgrid passes the selected row and refreshes', async () => {
  await actions.openSideDialog(grid(ID), PAGE);
  await actions.openSideDialog(grid(), PAGE, '', '', 'list');
  assert.deepEqual(log, [
    ['open', page(PLAIN_ID), { target: 2, position: 2 }],
    'refresh',
    ['open', page(), { target: 2, position: 2 }],
    ['open', { pageType: 'entitylist', entityName: 'contoso_order' }],
  ]);
});

test('the extra input follows the record ID on a custom page', async () => {
  const json = '{"action":"approve","note":"a, b"}';
  await actions.openSideDialog(form(), PAGE, '', '', 'nothing', 'approve // extra input');
  await actions.openSideDialog(form(), PAGE, '', '', 'nothing', json);
  await actions.openSideDialog(grid(), PAGE, '', '', 'nothing', 'approve');
  await actions.openSideDialog(form(), PAGE, '', '', 'nothing', '');
  assert.deepEqual(
    log.map((entry) => (entry as unknown[])[1]),
    [page(`${PLAIN_ID},approve`), page(`${PLAIN_ID},${json}`), page(',approve'), page(PLAIN_ID)],
  );
});

test('a generative page gets the extra input as data', async () => {
  for (const extra of ['{"action":"approve"}', 'approve', '3', '[1]']) {
    await actions.openSideDialog(grid(), PLAIN_ID, '', '', 'nothing', extra);
  }
  assert.deepEqual(
    log.map((entry) => ((entry as unknown[])[1] as { data: unknown }).data),
    [{ action: 'approve' }, { value: 'approve' }, { value: '3' }, { value: '[1]' }],
  );
});

const mistakes: [string, unknown[], RegExp][] = [
  ['the wrong first parameter', ['', PAGE], /first parameter must be PrimaryControl/],
  ['no control', [null, PAGE], /first parameter must be PrimaryControl/],
  ['no page', [form()], /second parameter must be the logical name/],
  ['a display name', [form(), 'My page'], /second parameter must be the logical name/],
  ['a size without a unit', [form(), PAGE, '', '600'], /"600" is not a size/],
  ['too much percent', [form(), PAGE, '', '120%'], /"120%" is not a size/],
  ['three sizes', [form(), PAGE, '', '1px x 2px x 3px'], /is not a size/],
  ['an unknown ending', [form(), PAGE, '', '', 'reload'], /"reload" must be "refresh", "list"/],
];

for (const [name, parameters, expected] of mistakes) {
  test(`${name} shows a message and opens nothing`, async () => {
    const [control, ...rest] = parameters;
    await actions.openSideDialog(control, ...rest);
    assert.equal(log.length, 1);
    assert.match((log[0] as string[]).join(' '), expected);
    assert.equal((log[0] as string[])[0], 'error');
  });
}

test('two selected rows ask the user to select one', async () => {
  await actions.openSideDialog(grid(ID, ID), PAGE);
  assert.deepEqual(log, [['message', 'Select one row and try again.']]);
});

test('a page that never opened is reported and nothing is refreshed', async () => {
  step = 10;
  await actions.openSideDialog(form(), PAGE);
  assert.equal(log.length, 2);
  assert.match((log[1] as string[])[1], /"contoso_approve_ab12c" did not open.*in this app/);
});

test('a refusal of the app is shown', async () => {
  setClientApi({
    Navigation: {
      navigateTo: () => Promise.reject(new Error('Page not found')),
      openErrorDialog: ({ message }: { message: string }) => {
        log.push(message);
        return Promise.resolve();
      },
    },
  });
  await actions.openSideDialog(form(), PAGE);
  assert.deepEqual(log, ['Command Actions, openSideDialog: Page not found']);
});

test('the catalog describes exactly the functions that exist', () => {
  const catalog = JSON.parse(readFileSync('command-actions/catalog.json', 'utf8')) as {
    actions: { name: string }[];
  };
  assert.deepEqual(
    catalog.actions.map((action) => action.name).sort(),
    Object.keys(actions).sort(),
  );
});
