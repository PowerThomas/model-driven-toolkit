// The solution and the text files of a template are two ways to get the same page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';

const END = 0x06054b50;

/** Reads one file from a zip. */
function unzip(archive, wanted) {
  let end = archive.length - 22;
  while (archive.readUInt32LE(end) !== END) {
    end -= 1;
  }
  let entry = archive.readUInt32LE(end + 16);
  for (let left = archive.readUInt16LE(end + 10); left > 0; left -= 1) {
    const nameLength = archive.readUInt16LE(entry + 28);
    const name = archive.toString('utf8', entry + 46, entry + 46 + nameLength);
    if (name.replaceAll('\\', '/') === wanted) {
      const local = archive.readUInt32LE(entry + 42);
      const start =
        local + 30 + archive.readUInt16LE(local + 26) + archive.readUInt16LE(local + 28);
      const data = archive.subarray(start, start + archive.readUInt32LE(entry + 20));
      return (archive.readUInt16LE(entry + 10) === 0 ? data : inflateRawSync(data)).toString();
    }
    entry += 46 + nameLength + archive.readUInt16LE(entry + 30) + archive.readUInt16LE(entry + 32);
  }
  throw new Error(`${wanted} is not in the archive.`);
}

const lines = (text) =>
  text
    .replaceAll('\r', '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');

test('the Approval page in the solution has the same formulas as the text file', () => {
  const page = readFileSync(
    'page-templates/solution/src/CanvasApps/mdt_approval_ced2e_DocumentUri.msapp',
  );
  const app = lines(unzip(page, 'Src/App.pa.yaml'));
  const start = app.findIndex((line) => line.startsWith('Formulas:')) + 1;
  const end = app.findIndex((line) => line.startsWith('Theme:'));
  const [first, ...rest] = app.slice(start, end);
  const formulas = lines(readFileSync('page-templates/approval/1-formulas.txt', 'utf8'));
  assert.deepEqual([first.replace(/^=/, ''), ...rest], formulas);
});

test('the Approval page in the solution has the same controls as the text file', () => {
  const page = readFileSync(
    'page-templates/solution/src/CanvasApps/mdt_approval_ced2e_DocumentUri.msapp',
  );
  const controls = (text) => lines(text).filter((line) => /^- \w+:$/.test(line));
  assert.deepEqual(
    controls(unzip(page, 'Src/Approval.pa.yaml')),
    controls(readFileSync('page-templates/approval/2-screen.yaml', 'utf8')),
  );
});

test('the solution contains the page of every template', () => {
  const solution = readFileSync('page-templates/solution/src/Other/Solution.xml', 'utf8');
  const page = readFileSync(
    'page-templates/solution/src/CanvasApps/mdt_approval_ced2e.meta.xml',
    'utf8',
  );
  assert.ok(solution.includes('type="300" schemaName="mdt_approval_ced2e"'));
  assert.ok(page.includes('<Name>mdt_approval_ced2e</Name>'));
});
