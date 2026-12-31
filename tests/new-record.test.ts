import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { PageDialog } from '../PageDialog';
import { mount, Raw, setClientApi } from './helpers';

const ACCOUNT = '11111111-1111-1111-1111-111111111111';
const USER = '22222222-2222-2222-2222-222222222222';
const TABLE = 'contoso_request';

const FORM = {
  RequestId: '',
  PageType: 'entityrecord',
  PageName: '',
  TableName: TABLE,
  RecordId: '',
  FormId: '',
  OpenAs: 'side',
  Title: '',
  DialogWidth: 0,
  DialogWidthUnit: 'px',
  DialogHeight: 0,
  DialogHeightUnit: 'px',
  WebResourceData: '',
  DefaultValues: '',
  ParentTableName: '',
  ParentRecordId: '',
  TabName: '',
};
const QUICK = { ...FORM, PageType: 'quickcreate' };

const OPTIONS = {
  1: { text: 'One time', value: 1 },
  2: { text: 'Contract', value: 2 },
};
const COLUMNS = new Map<string, object>([
  ['contoso_name', { AttributeTypeName: 'string' }],
  ['contoso_amount', { AttributeTypeName: 'decimal' }],
  ['contoso_type', { AttributeTypeName: 'picklist', OptionSet: OPTIONS }],
  ['contoso_skills', { AttributeTypeName: 'multiselectpicklist', OptionSet: OPTIONS }],
  ['contoso_urgent', { AttributeTypeName: 'boolean' }],
  ['contoso_start', { AttributeTypeName: 'datetime' }],
  ['contoso_account', { AttributeTypeName: 'lookup', Targets: ['account'] }],
  // The app gives the tables of these columns in another place, or not at all.
  [
    'contoso_customer',
    {
      AttributeTypeName: 'customer',
      attributeDescriptor: { Targets: ['account', 'contact'] },
    },
  ],
  ['ownerid', { AttributeTypeName: 'owner' }],
  ['contoso_secret', { AttributeTypeName: 'lookup' }],
  ['contoso_photo', { AttributeTypeName: 'image' }],
]);

afterEach(() => {
  setClientApi(undefined);
});

function app(result?: unknown, hasQuickCreate = true) {
  const opened: { how: string; page: Raw; values?: Raw }[] = [];
  const names = new Map([
    [ACCOUNT, { name: 'Contoso' }],
    [USER, { fullname: 'Sam' }],
  ]);
  setClientApi({
    Navigation: {
      navigateTo: (page: Raw) => {
        opened.push({ how: 'dialog', page });
        return Promise.resolve(result);
      },
      openForm: (page: Raw, values?: Raw) => {
        opened.push({ how: 'quick', page, values });
        return Promise.resolve(result);
      },
    },
    Utility: {
      getEntityMetadata: (table: string) =>
        table === 'contoso_unknown'
          ? Promise.reject(new Error('not found'))
          : Promise.resolve({
              IsQuickCreateEnabled: hasQuickCreate,
              PrimaryNameAttribute: table === 'systemuser' ? 'fullname' : 'name',
              Attributes: { get: (name: string) => COLUMNS.get(name) },
            }),
      getGlobalContext: () => ({ userSettings: { userId: `{${USER}}` } }),
    },
    WebApi: {
      retrieveRecord: (_table: string, id: string) =>
        names.has(id) ? Promise.resolve(names.get(id)) : Promise.reject(new Error('404')),
    },
  });
  return opened;
}

async function open(defaults: Raw, values: Raw = {}) {
  const host = mount(new PageDialog(), defaults);
  await host.update({ ...values, RequestId: 'go' });
  return host.outputs();
}

test('a new record gets a value for every type of column', async () => {
  const opened = app();
  const lines = [
    'contoso_name = A = B // Note',
    'contoso_amount = 12.50',
    'contoso_type = 2 // Contract',
    'contoso_skills = 1; 2',
    'contoso_urgent = true',
    'contoso_start = 2027-01-31',
    `contoso_account = {${ACCOUNT}}`,
    `contoso_customer = account: ${ACCOUNT}`,
    'ownerid = me',
    '',
  ];
  const outputs = await open(FORM, { DefaultValues: lines.join('\r\n'), TabName: 'tab_general' });
  assert.equal(outputs.ErrorMessage, '');
  assert.deepEqual(opened[0].page, {
    pageType: 'entityrecord',
    entityName: TABLE,
    tabName: 'tab_general',
    data: {
      contoso_name: 'A = B',
      contoso_amount: 12.5,
      contoso_type: 2,
      contoso_skills: [1, 2],
      contoso_urgent: true,
      // Without a time, a browser west of Greenwich would show the day before.
      contoso_start: '2027-01-31T00:00:00',
      contoso_account: ACCOUNT,
      contoso_accountname: 'Contoso',
      contoso_customer: ACCOUNT,
      contoso_customername: 'Contoso',
      contoso_customertype: 'account',
      ownerid: USER,
      owneridname: 'Sam',
      owneridtype: 'systemuser',
    },
  });
});

test('a line without a value fills in nothing, also with a note', async () => {
  const opened = app();
  await open(FORM, { DefaultValues: 'contoso_name =\ncontoso_account = // Supplier' });
  assert.deepEqual(opened[0].page, { pageType: 'entityrecord', entityName: TABLE });
});

test('a lookup works when the app does not tell its tables', async () => {
  const opened = app();
  await open(QUICK, { DefaultValues: `contoso_secret = account: ${ACCOUNT}` });
  assert.deepEqual(opened[0].values, {
    contoso_secret: ACCOUNT,
    contoso_secretname: 'Contoso',
    contoso_secrettype: 'account',
  });
});

test('a date can have a time', async () => {
  const opened = app();
  await open(QUICK, { DefaultValues: 'contoso_start = 2027-01-31 14:30' });
  assert.deepEqual(opened[0].values, { contoso_start: '2027-01-31T14:30' });
});

test('a parent record gives its name, on both kinds of form', async () => {
  const opened = app();
  const parent = { ParentTableName: 'account', ParentRecordId: ACCOUNT };
  await open(FORM, parent);
  await open(QUICK, parent);
  const createFromEntity = { entityType: 'account', id: ACCOUNT, name: 'Contoso' };
  assert.deepEqual(opened, [
    { how: 'dialog', page: { pageType: 'entityrecord', entityName: TABLE, createFromEntity } },
    {
      how: 'quick',
      page: { entityName: TABLE, useQuickCreateForm: true, createFromEntity },
      values: undefined,
    },
  ]);
});

test('quick create returns every saved record', async () => {
  app({
    savedEntityReference: [
      { entityType: TABLE, id: `{${ACCOUNT.toUpperCase()}}`, name: 'First' },
      { entityType: TABLE, id: USER, name: 'Second' },
    ],
  });
  const outputs = await open(QUICK);
  assert.equal(outputs.Status, 'Completed');
  assert.equal(outputs.SavedRecordId, ACCOUNT);
  assert.equal(outputs.SavedRecordName, 'First');
  assert.equal(outputs.SavedRecordTable, TABLE);
  assert.equal(outputs.SavedRecordIds, `${ACCOUNT};${USER}`);
});

test('cancel in quick create completes without a record', async () => {
  app({ savedEntityReference: null });
  const outputs = await open(QUICK);
  assert.equal(outputs.Status, 'Completed');
  assert.equal(outputs.SavedRecordId, '');
  assert.equal(outputs.SavedRecordIds, '');
});

test('a table without quick create never opens the full form', async () => {
  const opened = app(undefined, false);
  const outputs = await open(QUICK);
  assert.equal(outputs.ErrorCode, 'INVALID_REQUEST');
  assert.match(outputs.ErrorMessage, /does not allow quick create.*Advanced options/);
  assert.equal(opened.length, 0);
});

const MISTAKES: [string, Raw, RegExp][] = [
  ['no equals sign', { DefaultValues: 'contoso_name Contoso' }, /logical name of a column, "="/],
  ['a wrong column', { DefaultValues: 'contoso_nope = 1' }, /has no column "contoso_nope"/],
  ['a wrong choice', { DefaultValues: 'contoso_type = 9' }, /not a choice.*1 \/\/ One time/],
  ['one wrong choice', { DefaultValues: 'contoso_skills = 1; 9' }, /"9" is not a choice/],
  ['a decimal comma', { DefaultValues: 'contoso_amount = 12,50' }, /does not fit the number/],
  ['a wrong yes/no', { DefaultValues: 'contoso_urgent = maybe' }, /Use 1 or 0/],
  ['a wrong date', { DefaultValues: 'contoso_start = 2027-02-31' }, /is not a date/],
  ['a local date', { DefaultValues: 'contoso_start = 31-1-2027' }, /Write 2027-01-31/],
  ['a type without defaults', { DefaultValues: 'contoso_photo = x' }, /type that does not work/],
  ['a name for a lookup', { DefaultValues: 'contoso_account = Contoso' }, /ID of a record/],
  ['no table', { DefaultValues: `contoso_customer = ${ACCOUNT}` }, /"account: <ID>"/],
  [
    'a lookup without known tables',
    { DefaultValues: `contoso_secret = ${ACCOUNT}` },
    /"account: <ID>"/,
  ],
  ['a wrong table', { DefaultValues: `contoso_customer = lead: ${ACCOUNT}` }, /account, contact/],
  [
    'an unknown record',
    { DefaultValues: 'contoso_account = 33333333-3333-3333-3333-333333333333' },
    /DefaultValues, .*no record with the ID/,
  ],
  [
    'an unknown parent',
    { ParentTableName: 'account', ParentRecordId: '33333333-3333-3333-3333-333333333333' },
    /ParentRecordId: there is no record/,
  ],
  ['a parent without an ID', { ParentTableName: 'account' }, /ParentRecordId is required/],
  ['a parent without a table', { ParentRecordId: ACCOUNT }, /ParentTableName is required/],
  [
    'an existing record',
    { RecordId: ACCOUNT, DefaultValues: 'contoso_name = x' },
    /only works for a new record/,
  ],
  [
    'another page type',
    { PageType: 'custom', PageName: 'contoso_page', DefaultValues: 'contoso_name = x' },
    /only works with PageType Table form or Quick/,
  ],
  ['a tab on quick create', { PageType: 'quickcreate', TabName: 'tab' }, /TabName only works/],
  ['no table name', { PageType: 'quickcreate', TableName: '' }, /TableName is required/],
  [
    'an existing record in quick create',
    { PageType: 'quickcreate', RecordId: ACCOUNT },
    /only makes a new record/,
  ],
  [
    'an unknown table in quick create',
    { PageType: 'quickcreate', TableName: 'contoso_unknown' },
    /cannot read the table/,
  ],
  [
    'an unknown table',
    { TableName: 'contoso_unknown', DefaultValues: 'contoso_name = x' },
    /cannot read the columns of the table/,
  ],
];

for (const [name, values, message] of MISTAKES) {
  test(`${name} gives a message and opens nothing`, async () => {
    const opened = app();
    const outputs = await open(FORM, values);
    assert.equal(outputs.ErrorCode, 'INVALID_REQUEST');
    assert.match(outputs.ErrorMessage, message);
    assert.equal(opened.length, 0);
  });
}
