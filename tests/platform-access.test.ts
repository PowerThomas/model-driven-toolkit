import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { resolvePlatform } from '../core/host/platform-access';
import { buildFile } from '../core/file-content';
import { setClientApi } from './helpers';

const file = buildFile('SGVsbG8=', 'hello.txt', '');
const page = { pageType: 'dashboard' } as const;
const dialog = { target: 2, position: 1 } as const;

afterEach(() => {
  setClientApi(undefined);
});

test('nothing is reported as available without a host', () => {
  assert.ok(Object.values(resolvePlatform({})).every((member) => member === undefined));
});

test('dialogs prefer the Client API and stay bound to their owner', async () => {
  const navigation = {
    name: 'pcf',
    navigateTo() {
      return Promise.resolve(this.name);
    },
  };
  assert.equal(await resolvePlatform({ navigation }).navigateTo?.(page, dialog), 'pcf');
  setClientApi({ Navigation: { ...navigation, name: 'client' } });
  assert.equal(await resolvePlatform({ navigation }).navigateTo?.(page, dialog), 'client');
});

test('a documented PCF method falls back only when it is a stub', async () => {
  let clientCalls = 0;
  setClientApi({
    Navigation: {
      openFile: () => {
        clientCalls += 1;
        return Promise.resolve();
      },
    },
  });
  const using = (message?: string) =>
    resolvePlatform({
      navigation: {
        openFile: () => (message ? Promise.reject(new Error(message)) : Promise.resolve()),
      },
    }).openFile?.(file, { openMode: 2 });

  await using();
  assert.equal(clientCalls, 0);
  await using('Method not implemented.');
  assert.equal(clientCalls, 1);
  await assert.rejects(Promise.resolve(using('Access denied')), /Access denied/);
  assert.equal(clientCalls, 1);
});
