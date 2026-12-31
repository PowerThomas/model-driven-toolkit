import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { AppNotification } from '../AppNotification';
import { mount, Raw, setClientApi, tick } from './helpers';

const RECORD = '3f2504e0-4f89-11d3-9a0c-0305e82c3301';
const DEFAULTS = {
  RequestId: '',
  Operation: 'show',
  Level: 'information',
  Message: 'Import finished',
  SecondsVisible: 0,
  CanClose: true,
  ActionText: '',
  PageName: '',
  TableName: '',
  RecordId: '',
};

interface Shown {
  level: number;
  message: string;
  showCloseButton: boolean;
  action?: { actionLabel: string; eventHandler: () => void };
}

/** The notification area of an app. */
function app(extra: Raw = {}) {
  const visible = new Map<string, Shown>();
  const opened: unknown[] = [];
  let count = 0;
  setClientApi({
    App: {
      addGlobalNotification: (notification: Shown) => {
        count += 1;
        visible.set(`id-${count}`, notification);
        return Promise.resolve(`id-${count}`);
      },
      clearGlobalNotification: (id: string) => {
        if (!visible.delete(id)) {
          return Promise.reject(new Error('Unknown notification'));
        }
        return Promise.resolve();
      },
    },
    Navigation: {
      navigateTo: (page: unknown) => {
        opened.push(page);
        return Promise.resolve();
      },
      ...extra,
    },
  });
  return { visible, opened, messages: () => [...visible.values()].map(({ message }) => message) };
}

async function request(values: Raw = {}) {
  const host = mount(new AppNotification(), DEFAULTS);
  await host.update({ ...values, RequestId: 'one' });
  return host;
}

/** The storage of one browser tab. */
function useStorage(get: () => unknown): void {
  Object.defineProperty(globalThis, 'sessionStorage', { get, configurable: true });
}

beforeEach(() => {
  const items = new Map<string, string>();
  const storage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  };
  useStorage(() => storage);
});

afterEach(() => {
  setClientApi(undefined);
  Reflect.deleteProperty(globalThis, 'sessionStorage');
});

test('a message has a level and a close button', async () => {
  const { visible } = app();
  const host = await request({ Level: 'success' });
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(
    [...visible.values()],
    [{ type: 2, level: 1, message: 'Import finished', showCloseButton: true }],
  );
  for (const [level, number] of [
    ['error', 2],
    ['warning', 3],
    ['information', 4],
  ]) {
    await request({ Level: level, CanClose: false });
    const [shown] = visible.values();
    assert.deepEqual([shown.level, shown.showCloseButton], [number, false]);
  }
});

test('a new message replaces the previous one, also from another page', async () => {
  const { messages } = app();
  await request({ Message: 'First' });
  await request({ Message: 'Second' });
  assert.deepEqual(messages(), ['Second']);
});

test('Clear removes the message, and does nothing when there is none', async () => {
  const { messages } = app();
  await request();
  await request({ Operation: 'clear' });
  assert.deepEqual(messages(), []);
  const host = await request({ Operation: 'clear', Message: '' });
  assert.equal(host.outputs().Status, 'Completed');
});

test('a message that the user closed does not block the next one', async () => {
  const { visible, messages } = app();
  await request({ Message: 'First' });
  visible.clear();
  const host = await request({ Message: 'Second' });
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(messages(), ['Second']);
});

test('a message can go away by itself, also after its page closed', async () => {
  const { messages } = app();
  const control = mount(new AppNotification(), DEFAULTS);
  await control.update({ RequestId: 'one', SecondsVisible: 0.02 });
  assert.deepEqual(messages(), ['Import finished']);
  await tick(40);
  assert.deepEqual(messages(), []);
});

test('the timer of an old message does not remove a new one', async () => {
  const { messages } = app();
  await request({ Message: 'First', SecondsVisible: 0.02 });
  await request({ Message: 'Second' });
  await tick(40);
  assert.deepEqual(messages(), ['Second']);
});

test('an action opens a record or a custom page, and removes the message', async () => {
  const { visible, opened, messages } = app();
  await request({ ActionText: 'Open result', TableName: 'account', RecordId: RECORD });
  assert.equal([...visible.values()][0].action?.actionLabel, 'Open result');
  [...visible.values()][0].action?.eventHandler();
  await tick();
  assert.deepEqual(messages(), []);
  await request({ ActionText: 'Open', PageName: 'contoso_orders_ab12c' });
  [...visible.values()][0].action?.eventHandler();
  await tick();
  assert.deepEqual(opened, [
    { pageType: 'entityrecord', entityName: 'account', entityId: RECORD },
    { pageType: 'custom', name: 'contoso_orders_ab12c' },
  ]);
});

test('an action that fails tells the user', async () => {
  const errors: unknown[] = [];
  const { visible } = app({
    navigateTo: () => Promise.reject(new Error('No access')),
    openErrorDialog: (error: unknown) => {
      errors.push(error);
      return Promise.resolve();
    },
  });
  await request({ ActionText: 'Open', PageName: 'contoso_orders_ab12c' });
  [...visible.values()][0].action?.eventHandler();
  await tick();
  assert.deepEqual(errors, [{ message: 'No access' }]);
});

test('a mistake names the property, and the previous message stays', async () => {
  const { messages } = app();
  await request({ Message: 'First' });
  const mistakes: [Raw, RegExp][] = [
    [{ Message: ' ' }, /Message is required/],
    [{ SecondsVisible: -1 }, /SecondsVisible must be a positive number/],
    [{ ActionText: 'Open' }, /ActionText needs a PageName, or a TableName and a RecordId/],
    [{ ActionText: 'Open', TableName: 'account' }, /RecordId is required/],
    [{ PageName: 'contoso_orders_ab12c' }, /Fill in ActionText too/],
  ];
  for (const [values, message] of mistakes) {
    const host = await request(values);
    assert.equal(host.outputs().ErrorCode, 'INVALID_REQUEST');
    assert.match(host.outputs().ErrorMessage, message);
  }
  assert.deepEqual(messages(), ['First']);
});

test('a message is shown when the browser blocks storage', async () => {
  useStorage(() => {
    throw new Error('Blocked');
  });
  const { messages } = app();
  const host = await request();
  assert.equal(host.outputs().Status, 'Completed');
  assert.deepEqual(messages(), ['Import finished']);
});

test('without the notification area of an app, the request fails', async () => {
  setClientApi(undefined);
  const host = await request();
  assert.equal(host.outputs().IsAvailable, false);
  assert.equal(host.outputs().ErrorCode, 'CAPABILITY_UNAVAILABLE');
});
