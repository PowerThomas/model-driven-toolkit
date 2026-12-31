import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { BusyOverlay } from '../BusyOverlay';
import { FileSaver } from '../FileSaver';
import { PageDialog } from '../PageDialog';
import { RecordPicker } from '../RecordPicker';
import { mount, setClientApi, tick } from './helpers';

const ID = 'abcdef11-2222-3333-4444-555555555555';
const DIALOG = {
  RequestId: '',
  PageType: 'custom',
  PageName: 'contoso_details',
  TableName: '',
  RecordId: '',
  FormId: '',
  WebResourceData: '',
  OpenAs: 'side',
  Title: 'Details',
  DialogWidth: 450,
  DialogWidthUnit: 'px',
  DialogHeight: 0,
  DialogHeightUnit: 'px',
  DefaultValues: '',
  ParentTableName: '',
  ParentRecordId: '',
  TabName: '',
};

afterEach(() => {
  setClientApi(undefined);
});

/** A navigateTo that stays open until the test closes the dialog. */
function dialogHost() {
  const calls: unknown[][] = [];
  const closers: { resolve: (value?: unknown) => void; reject: (error: unknown) => void }[] = [];
  setClientApi({
    Navigation: {
      navigateTo: (...args: unknown[]) => {
        calls.push(args);
        return new Promise((resolve, reject) => closers.push({ resolve, reject }));
      },
    },
  });
  return { calls, closers };
}

test('a dialog opens once per request and reports when it closes', async () => {
  const { calls, closers } = dialogHost();
  const host = mount(new PageDialog(), DIALOG);
  await host.update({ Title: 'Changed' });
  assert.equal(calls.length, 0);

  await host.update({ RequestId: 'one' });
  await host.update({ RequestId: 'one', Title: 'Changed while open' });
  assert.deepEqual(calls, [
    [
      { pageType: 'custom', name: 'contoso_details' },
      { target: 2, position: 2, title: 'Details', width: { value: 450, unit: 'px' } },
    ],
  ]);
  assert.equal(host.log.length, 0);

  closers[0].resolve();
  await tick();
  assert.equal(host.log.length, 1);
  assert.equal(host.log[0].event, 'OnCompleted');
  // The event handler must see the finished result, not the previous one.
  assert.equal(host.log[0].outputs.CompletedRequestId, 'one');
  assert.equal(host.log[0].outputs.Status, 'Completed');
});

test('a saved record is returned and cleared by the next result', async () => {
  const { closers } = dialogHost();
  const host = mount(new PageDialog(), {
    ...DIALOG,
    PageType: 'entityrecord',
    TableName: 'account',
  });
  await host.update({ RequestId: 'one' });
  closers[0].resolve({
    savedEntityReference: [{ id: `{${ID.toUpperCase()}}`, name: 'Contoso', entityType: 'account' }],
  });
  await tick();
  assert.equal(host.outputs().SavedRecordId, ID);
  assert.equal(host.outputs().SavedRecordTable, 'account');

  await host.update({ RequestId: 'two' });
  closers[1].reject({ message: 'Page not found' });
  await tick();
  assert.equal(host.log[1].event, 'OnFailed');
  assert.equal(host.outputs().ErrorCode, 'HOST_ERROR');
  assert.equal(host.outputs().ErrorMessage, 'Page not found');
  assert.equal(host.outputs().SavedRecordId, '');
});

test('a value from a generative page becomes text', async () => {
  const cases: [unknown, string][] = [
    [{ returnValue: { action: 'approved', count: 2 } }, '{"action":"approved","count":2}'],
    [{ returnValue: 'approved' }, 'approved'],
    [{ returnValue: false }, 'false'],
    [{ returnValue: 0 }, '0'],
    [{ returnValue: null }, ''],
    [{}, ''],
    [undefined, ''],
  ];
  for (const [result, expected] of cases) {
    const { closers } = dialogHost();
    const host = mount(new PageDialog(), { ...DIALOG, PageType: 'generative', PageName: ID });
    await host.update({ RequestId: 'one' });
    closers[0].resolve(result);
    await tick();
    assert.equal(host.log[0].event, 'OnCompleted');
    assert.equal(host.log[0].outputs.ResultText, expected);
  }
});

test('an answer is cleared by the next dialog without an answer', async () => {
  const { closers } = dialogHost();
  const host = mount(new PageDialog(), { ...DIALOG, PageType: 'generative', PageName: ID });
  await host.update({ RequestId: 'one' });
  closers[0].resolve({ returnValue: 'approved' });
  await tick();
  await host.update({ RequestId: 'two' });
  closers[1].resolve();
  await tick();
  assert.equal(host.log[1].outputs.CompletedRequestId, 'two');
  assert.equal(host.log[1].outputs.ResultText, '');
});

test('a second request during an open dialog is refused, not queued', async () => {
  const { calls, closers } = dialogHost();
  const host = mount(new PageDialog(), DIALOG);
  await host.update({ RequestId: 'one' });
  await host.update({ RequestId: 'two' });
  assert.equal(calls.length, 1);
  assert.equal(host.log[0].outputs.ErrorCode, 'BUSY');
  assert.equal(host.log[0].outputs.CompletedRequestId, 'two');
  closers[0].resolve();
  await tick();
  assert.equal(host.log[1].outputs.CompletedRequestId, 'one');
});

test('results after the control is removed are ignored', async () => {
  const { closers } = dialogHost();
  const control = new PageDialog();
  const host = mount(control, DIALOG);
  await host.update({ RequestId: 'one' });
  control.destroy();
  closers[0].resolve();
  await tick();
  assert.equal(host.log.length, 0);
});

test('a control reports its first outputs, also when it is unavailable', async () => {
  const dialog = mount(new PageDialog(), DIALOG);
  const overlay = mount(new BusyOverlay(), { IsBusy: false, Message: '', MaxSeconds: 0 });
  await tick();
  assert.equal(dialog.reported()?.Status, 'Idle');
  assert.equal(overlay.reported()?.IsAvailable, false);
});

test('without host access the control says so and fails closed', async () => {
  const host = mount(new PageDialog(), DIALOG);
  assert.equal(host.outputs().IsAvailable, false);
  await host.update({ RequestId: 'one' });
  assert.equal(host.log[0].event, 'OnFailed');
  assert.equal(host.log[0].outputs.ErrorCode, 'CAPABILITY_UNAVAILABLE');
});

test('the record picker returns the selection and handles cancel', async () => {
  const calls: unknown[] = [];
  const results: unknown[] = [
    [
      { id: `{${ID.toUpperCase()}}`, name: 'Contoso', entityType: 'account' },
      { id: ID, name: 'Fabrikam', entityType: 'contact' },
    ],
    undefined,
  ];
  const utils = {
    lookupObjects: (options: unknown) => {
      calls.push(options);
      return Promise.resolve(results.shift());
    },
  };
  const inputs = {
    RequestId: '',
    Tables: 'account; contact',
    DefaultTable: 'account',
    DefaultViewId: '',
    ViewIds: '',
    AllowMultiple: true,
    Filter: '',
    SearchText: '',
    HideRecentRecords: false,
  };
  const host = mount(new RecordPicker(), inputs, { utils });
  await host.update({ RequestId: 'one' });
  assert.deepEqual(calls[0], {
    allowMultiSelect: true,
    entityTypes: ['account', 'contact'],
    defaultEntityType: 'account',
  });
  assert.equal(host.outputs().SelectedCount, 2);
  assert.equal(host.outputs().SelectedId, ID);
  assert.equal(host.outputs().SelectedIds, `${ID};${ID}`);
  assert.equal(host.outputs().SelectedTables, 'account;contact');

  await host.update({ RequestId: 'two' });
  assert.equal(host.outputs().Status, 'Completed');
  assert.equal(host.outputs().SelectedCount, 0);

  await host.update({ RequestId: 'three', Tables: '' });
  assert.equal(host.outputs().ErrorCode, 'INVALID_REQUEST');
});

/** A Client API with a lookup window and the columns of two tables. */
function lookupHost() {
  const calls: Record<string, unknown>[] = [];
  const columns = new Map<string, unknown>([
    ['contact.parentcustomerid', { AttributeTypeName: 'customer' }],
    ['contact.contactid', { AttributeTypeName: 'uniqueidentifier' }],
    ['contact.birthdate', { AttributeTypeName: 'datetime' }],
    ['contact.photo', { AttributeTypeName: 'image' }],
    ['contact.creditlimit', { AttributeTypeName: 'money' }],
    [
      'contact.skills',
      {
        AttributeTypeName: 'multiselectpicklist',
        OptionSet: { 1: { text: 'Fluent', value: 1 }, 2: { text: 'Power Fx', value: 2 } },
      },
    ],
    [
      'contact.statecode',
      { AttributeTypeName: 'state', OptionSet: { 0: { text: 'Active', value: 0 } } },
    ],
    ['account.name', { AttributeTypeName: 'string' }],
  ]);
  const utility = {
    lookupObjects: (options: Record<string, unknown>) => {
      calls.push(options);
      return Promise.resolve([]);
    },
    getEntityMetadata: (table: string) =>
      Promise.resolve({ Attributes: { get: (name: string) => columns.get(`${table}.${name}`) } }),
  };
  setClientApi({ Utility: utility });
  const inputs = {
    RequestId: '',
    Tables: 'contact;account',
    DefaultTable: '',
    DefaultViewId: '',
    ViewIds: '',
    AllowMultiple: false,
    Filter: '',
    SearchText: '',
    HideRecentRecords: false,
  };
  const pcf = {
    lookupObjects: () => {
      throw new Error('the PCF method does not document filters');
    },
  };
  return { calls, utility, host: mount(new RecordPicker(), inputs, { utils: pcf }) };
}

test('a filter has its own conditions for every table', async () => {
  const { calls, host } = lookupHost();
  const Filter = [
    `contact.parentcustomerid = {${ID}}; ${ID} // Two customers`,
    'contact.statecode=0 // Active',
    '',
    `contact.contactid <> ${ID}; me`,
    'account.name = A&B "Best" <NL> = 1',
  ].join('\r\n');
  await host.update({ RequestId: 'one', Filter });
  assert.equal(host.outputs().ErrorMessage, '');
  assert.deepEqual(calls, [
    {
      allowMultiSelect: false,
      entityTypes: ['contact', 'account'],
      filters: [
        {
          entityLogicalName: 'contact',
          filterXml:
            '<filter type="and">' +
            `<filter type="or"><condition attribute="parentcustomerid" operator="eq" value="{${ID}}" />` +
            `<condition attribute="parentcustomerid" operator="eq" value="${ID}" /></filter>` +
            '<filter type="or"><condition attribute="statecode" operator="eq" value="0" /></filter>' +
            `<filter type="and"><condition attribute="contactid" operator="ne" value="${ID}" />` +
            '<condition attribute="contactid" operator="ne-userid" /></filter></filter>',
        },
        {
          entityLogicalName: 'account',
          filterXml:
            '<filter type="and"><filter type="or"><condition attribute="name" operator="eq" ' +
            'value="A&amp;B &quot;Best&quot; &lt;NL> = 1" /></filter></filter>',
        },
      ],
      disableMru: true,
    },
  ]);
});

test('search text and hidden recent records work without a filter', async () => {
  const { calls, host } = lookupHost();
  await host.update({ RequestId: 'one', SearchText: ' de ' });
  await host.update({ RequestId: 'two', HideRecentRecords: true });
  const options = { allowMultiSelect: false, entityTypes: ['contact', 'account'] };
  assert.deepEqual(calls, [
    { ...options, searchText: 'de', disableMru: false },
    { ...options, disableMru: true },
  ]);
});

test('a view is a GUID with an optional note, never a name', async () => {
  const { calls, host } = lookupHost();
  await host.update({
    RequestId: 'one',
    HideRecentRecords: true,
    DefaultViewId: `{${ID}} // Active Accounts, my region`,
    ViewIds: `${ID} // Active Accounts; ${ID}\n${ID},${ID} // Two others`,
  });
  assert.equal(host.outputs().ErrorMessage, '');
  assert.equal(calls[0].defaultViewId, ID);
  assert.deepEqual(calls[0].viewIds, [ID, ID, ID, ID]);
  await host.update({ RequestId: 'two', DefaultViewId: 'Active Accounts' });
  assert.equal(host.outputs().ErrorCode, 'INVALID_REQUEST');
  assert.match(host.outputs().ErrorMessage, /^DefaultViewId: "Active Accounts" is not.*"viewid="/);
  await host.update({ RequestId: 'three', ViewIds: `${ID}; Active Accounts` });
  assert.match(host.outputs().ErrorMessage, /^ViewIds: "Active Accounts" is not the GUID/);
});

test('a view that is not in this environment never opens the window', async () => {
  const { calls, utility, host } = lookupHost();
  const other = ID.replace('abcdef11', '00000011');
  const queries: string[] = [];
  const found = [{ savedqueryid: ID, returnedtypecode: 'contact' }];
  const answer = (table: string, query: string) => {
    queries.push(`${table} ${query}`);
    return Promise.resolve({ entities: found });
  };
  setClientApi({ Utility: utility, WebApi: { retrieveMultipleRecords: answer } });
  const update = (RequestId: string, values: object) =>
    host.update({ RequestId, HideRecentRecords: true, ...values });

  await update('one', { DefaultViewId: ID.toUpperCase(), ViewIds: `${ID};${ID}` });
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(queries, [
    `savedquery ?$select=savedqueryid,returnedtypecode&$filter=savedqueryid eq ${ID}`,
  ]);
  await update('two', { ViewIds: `${ID};${other}` });
  assert.match(host.outputs().ErrorMessage, /"00000011-.*" does not exist in this environment/);
  await update('three', { DefaultViewId: ID, Tables: 'account' });
  assert.match(host.outputs().ErrorMessage, /belongs to the table "contact"/);
  assert.equal(calls.length, 1);

  setClientApi({
    Utility: utility,
    WebApi: { retrieveMultipleRecords: () => Promise.reject(new Error('offline')) },
  });
  await update('four', { DefaultViewId: other });
  assert.equal(host.outputs().Status, 'Completed');
});

/** The day in the way of Dataverse, some days from today. */
function dayFromToday(days: number): string {
  const day = new Date();
  day.setDate(day.getDate() + days);
  const parts = [day.getFullYear(), day.getMonth() + 1, day.getDate()];
  return parts.map((part) => String(part).padStart(2, '0')).join('-');
}

const one = (column: string, operator: string, value?: string) =>
  `<condition attribute="${column}" operator="${operator}"${value === undefined ? '' : ` value="${value}"`} />`;

const any = (...conditions: string[]) => `<filter type="or">${conditions.join('')}</filter>`;

const COMPARISONS: [string, string][] = [
  ['account.name contains 50%_[x]', any(one('name', 'like', '%50[%][_][[]x]%'))],
  ['account.name STARTS WITH A; B', any(one('name', 'like', 'A%'), one('name', 'like', 'B%'))],
  ['account.name = me', any(one('name', 'eq', 'me'))],
  ['account.name is empty', one('name', 'null')],
  ['contact.photo IS  NOT EMPTY // Has a photo', one('photo', 'not-null')],
  ['contact.creditlimit>=1250.50', any(one('creditlimit', 'ge', '1250.50'))],
  ['contact.creditlimit > -5', any(one('creditlimit', 'gt', '-5'))],
  ['contact.creditlimit < 5', any(one('creditlimit', 'lt', '5'))],
  ['contact.creditlimit <= 5', any(one('creditlimit', 'le', '5'))],
  ['contact.birthdate = 2026-12-31', any(one('birthdate', 'on', '2026-12-31'))],
  ['contact.birthdate > 2026-12-31', any(one('birthdate', 'on-or-after', '2027-01-01'))],
  ['contact.birthdate < 2027-01-01', any(one('birthdate', 'on-or-before', '2026-12-31'))],
  ['contact.birthdate >= today - 30', any(one('birthdate', 'on-or-after', dayFromToday(-30)))],
  ['contact.birthdate <= today', any(one('birthdate', 'on-or-before', dayFromToday(0)))],
  [
    'contact.birthdate <> 2026-12-31',
    `<filter type="and">${any(
      one('birthdate', 'on-or-before', '2026-12-30'),
      one('birthdate', 'on-or-after', '2027-01-01'),
      one('birthdate', 'null'),
    )}</filter>`,
  ],
  [
    'contact.skills = 1; 2',
    '<condition attribute="skills" operator="contain-values"><value>1</value><value>2</value></condition>',
  ],
  [
    'contact.skills <> 2',
    '<condition attribute="skills" operator="not-contain-values"><value>2</value></condition>',
  ],
];

test('every comparison gives the right condition', async () => {
  const { calls, host } = lookupHost();
  for (const [index, [Filter, xml]] of COMPARISONS.entries()) {
    await host.update({ RequestId: String(index), Filter });
    assert.equal(host.outputs().ErrorMessage, '', Filter);
    const [call] = calls.slice(-1);
    const [{ filterXml }] = call.filters as { filterXml: string }[];
    assert.equal(filterXml, `<filter type="and">${xml}</filter>`, Filter);
  }
});

const FILTER_MISTAKES: [string, RegExp][] = [
  ['contact.statecode', /^Filter, "contact.statecode": write a column, a comparison and a value/],
  ['= 1', /write a column/],
  ['account.name containsA', /write a column/],
  ['account.name > A', /">" does not work for the text column "account.name". Use =, <>, contains/],
  ['contact.creditlimit contains 1', /"contains" does not work for the number column/],
  ['contact.creditlimit > 1; 2', /">" needs one value/],
  ['contact.creditlimit > 1000,5', /"1000,5" is not a number.*"en-US"/],
  ['contact.birthdate = 31-12-2026', /is not a date.*"yyyy-mm-dd"/],
  ['contact.birthdate = 2026-02-31', /is not a date/],
  ['contact.skills = 9', /"9" is not a choice.*"1 \/\/ Fluent"/],
  ['contact.parentcustomerid = ', /value is empty.*If and IsBlank/],
  ['statecode = 0', /"contact\.statecode". The tables of this lookup are contact, account/],
  ['contact.nope = 1', /table "contact" has no column "nope"/],
  ['contact.photo = 1', /type that a filter cannot use/],
  ['contact.statecode = 7', /"7" is not a choice.*"0 \/\/ Active"/],
  ['contact.parentcustomerid = Contoso', /needs the ID of a row, so "Contoso" does not work/],
];

test('a mistake in a filter never opens the window and names the line', async () => {
  const { calls, host } = lookupHost();
  for (const [index, [Filter, message]] of FILTER_MISTAKES.entries()) {
    await host.update({ RequestId: String(index), Filter });
    assert.equal(host.outputs().ErrorCode, 'INVALID_REQUEST', Filter);
    assert.match(host.outputs().ErrorMessage, message);
  }
  assert.equal(calls.length, 0);
});

test('an unknown table is a mistake in the settings', async () => {
  const { calls, host } = lookupHost();
  setClientApi({
    Utility: {
      lookupObjects: (options: Record<string, unknown>) => {
        calls.push(options);
      },
      getEntityMetadata: () => Promise.reject(new Error('not found')),
    },
  });
  await host.update({ RequestId: 'one', Tables: 'contat', Filter: 'statecode = 0' });
  assert.match(host.outputs().ErrorMessage, /cannot read the columns of the table "contat"/);
  assert.equal(calls.length, 0);
});

test('without the Client API a filter fails instead of showing every record', async () => {
  const { host } = lookupHost();
  setClientApi(undefined);
  await host.update({ RequestId: 'one', Filter: 'contact.statecode = 0' });
  assert.equal(host.outputs().ErrorCode, 'CAPABILITY_UNAVAILABLE');
});

test('the file saver uses the documented PCF method', async () => {
  const calls: unknown[][] = [];
  const navigation = {
    openFile: (...args: unknown[]) => {
      calls.push(args);
      return Promise.resolve();
    },
  };
  const inputs = {
    RequestId: '',
    FileName: 'a.txt',
    Content: 'SGVsbG8=',
    MimeType: '',
    Mode: 'save',
  };
  const host = mount(new FileSaver(), inputs, { navigation });
  await host.update({ RequestId: 'one' });
  assert.deepEqual(calls[0][1], { openMode: 2 });
  assert.equal(host.outputs().Status, 'Completed');
});

function progressHost() {
  const calls: string[] = [];
  setClientApi({
    Utility: {
      showProgressIndicator: (message: string) => calls.push(`show ${message}`),
      closeProgressIndicator: () => calls.push('close'),
    },
  });
  return calls;
}

test('the busy overlay follows IsBusy and closes when removed', async () => {
  const calls = progressHost();
  const control = new BusyOverlay();
  const host = mount(control, { IsBusy: false, Message: '', MaxSeconds: 0 });
  await host.update({ IsBusy: true });
  await host.update({ IsBusy: true });
  await host.update({ IsBusy: true, Message: 'Saving' });
  await host.update({ IsBusy: false });
  await host.update({ IsBusy: false });
  assert.deepEqual(calls, ['show Loading...', 'show Saving', 'close']);
  await host.update({ IsBusy: true });
  control.destroy();
  assert.equal(calls[calls.length - 1], 'close');
});

test('a forgotten busy overlay closes itself and can be used again', async () => {
  const calls = progressHost();
  const control = new BusyOverlay();
  const host = mount(control, { IsBusy: false, Message: '', MaxSeconds: 0.001 });
  await host.update({ IsBusy: true });
  await tick();
  await host.update({ IsBusy: true });
  assert.deepEqual(calls, ['show Loading...', 'close']);
  assert.equal(host.outputs().HasTimedOut, true);
  assert.equal(host.log[0].event, 'OnTimeout');
  // The event handler must see the time-out, not the previous state.
  assert.equal(host.log[0].outputs.HasTimedOut, true);
  await host.update({ IsBusy: false });
  assert.equal(host.outputs().HasTimedOut, false);
  control.destroy();
});
