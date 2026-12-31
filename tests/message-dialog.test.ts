import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { MessageDialog } from '../MessageDialog';
import { mount, Raw, setClientApi, tick } from './helpers';

const MESSAGE = {
  RequestId: '',
  DialogType: 'message',
  Message: 'Your order is sent.',
  Title: '',
  ButtonText: '',
  DialogWidth: 0,
  Details: '',
};
const ERROR = { ...MESSAGE, DialogType: 'error', Message: 'The order could not be sent.' };

afterEach(() => {
  setClientApi(undefined);
});

/** Dialogs that stay open until the test closes them. */
function app() {
  const opened: unknown[][] = [];
  const close: (() => void)[] = [];
  const open =
    (kind: string) =>
    (...values: unknown[]) => {
      opened.push([kind, ...values]);
      return new Promise((resolve) => {
        close.push(() => {
          resolve({});
        });
      });
    };
  setClientApi({ Navigation: { openAlertDialog: open('alert'), openErrorDialog: open('error') } });
  return { opened, close };
}

async function open(defaults: Raw, values: Raw = {}) {
  const host = mount(new MessageDialog(), defaults);
  await host.update({ ...values, RequestId: 'one' });
  return host;
}

test('a message completes once, when the user closes it', async () => {
  const { opened, close } = app();
  const host = await open(MESSAGE);
  assert.equal(host.outputs().IsAvailable, true);
  assert.equal(host.outputs().Status, 'Idle');
  close[0]();
  await tick();
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(
    host.log.map(({ event }) => event),
    ['OnCompleted'],
  );
  assert.deepEqual(opened, [['alert', { text: 'Your order is sent.' }, undefined]]);
});

test('a message can have a title, a button text and a width', async () => {
  const { opened } = app();
  await open(MESSAGE, { Title: 'Order sent', ButtonText: 'Got it', DialogWidth: 500 });
  const alert = {
    text: 'Your order is sent.',
    title: 'Order sent',
    confirmButtonLabel: 'Got it',
  };
  assert.deepEqual(opened, [['alert', alert, { width: 500 }]]);
});

test('an error can have details for the log file', async () => {
  const { opened, close } = app();
  const host = await open(ERROR, { Details: 'Flow run 123 failed.' });
  await open(ERROR);
  close[0]();
  await tick();
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(opened, [
    ['error', { message: 'The order could not be sent.', details: 'Flow run 123 failed.' }],
    ['error', { message: 'The order could not be sent.' }],
  ]);
});

test('a second request waits for the user to close the first dialog', async () => {
  const { opened } = app();
  const host = await open(MESSAGE);
  await host.update({ RequestId: 'two' });
  assert.equal(host.outputs().ErrorCode, 'BUSY');
  assert.equal(opened.length, 1);
});

test('the documented PCF method comes first, and the app only when PCF has a stub', async () => {
  const { opened } = app();
  const calls: unknown[] = [];
  const navigation = {
    openAlertDialog: (alert: unknown) => {
      calls.push(alert);
      return Promise.resolve();
    },
    openErrorDialog: () => {
      throw new Error('Method not implemented.');
    },
  };
  await mount(new MessageDialog(), MESSAGE, { navigation }).update({ RequestId: 'one' });
  await mount(new MessageDialog(), ERROR, { navigation }).update({ RequestId: 'one' });
  assert.deepEqual(calls, [{ text: 'Your order is sent.' }]);
  assert.deepEqual(opened, [['error', { message: 'The order could not be sent.' }]]);
});

const MISTAKES: [string, Raw, Raw, RegExp][] = [
  ['no message', MESSAGE, { Message: ' ' }, /^Message is required/],
  ['an error without a message', ERROR, { Message: '' }, /^Message is required/],
  ['a negative width', MESSAGE, { DialogWidth: -1 }, /DialogWidth must be a positive/],
  ['details on a message', MESSAGE, { Details: 'x' }, /Details only works with DialogType Error/],
  ['a title on an error', ERROR, { Title: 'x' }, /Title only works with DialogType Message/],
  ['a button text on an error', ERROR, { ButtonText: 'x' }, /ButtonText only works with/],
  ['a width on an error', ERROR, { DialogWidth: 500 }, /DialogWidth only works with/],
];

for (const [name, defaults, values, message] of MISTAKES) {
  test(`${name} gives an explanation and opens nothing`, async () => {
    const { opened } = app();
    const host = await open(defaults, values);
    assert.equal(host.outputs().ErrorCode, 'INVALID_REQUEST');
    assert.match(host.outputs().ErrorMessage, message);
    assert.equal(opened.length, 0);
  });
}

test('without the app around the page, it reports that dialogs are not available', async () => {
  for (const defaults of [MESSAGE, ERROR]) {
    const host = await open(defaults);
    assert.equal(host.outputs().IsAvailable, false);
    assert.equal(host.outputs().ErrorCode, 'CAPABILITY_UNAVAILABLE');
  }
});
