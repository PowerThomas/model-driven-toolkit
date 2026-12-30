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

const TEMPLATES = [
  {
    name: 'Approval',
    id: 'mdt_approval_ced2e',
    page: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_approval_ced2e_DocumentUri.msapp',
    ),
    meta: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_approval_ced2e.meta.xml',
      'utf8',
    ),
    solution: readFileSync('page-templates/solution/src/Other/Solution.xml', 'utf8'),
    formulas: readFileSync('page-templates/approval/1-formulas.txt', 'utf8'),
    screen: readFileSync('page-templates/approval/2-screen.yaml', 'utf8'),
    control: undefined,
  },
  {
    name: 'Approval with answer',
    id: 'mdt_approvalwithanswer_76873',
    page: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_approvalwithanswer_76873_DocumentUri.msapp',
    ),
    meta: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_approvalwithanswer_76873.meta.xml',
      'utf8',
    ),
    solution: readFileSync('page-templates/solution/src/Other/Solution.xml', 'utf8'),
    formulas: readFileSync('page-templates/approval-with-answer/1-formulas.txt', 'utf8'),
    screen: readFileSync('page-templates/approval-with-answer/2-screen.yaml', 'utf8'),
    control: 'mdt_ModelDrivenToolkit.DialogResult',
  },
  {
    name: 'Steps',
    screenName: 'Steps page',
    id: 'mdt_stepswizard_0948d',
    page: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_stepswizard_0948d_DocumentUri.msapp',
    ),
    meta: readFileSync(
      'page-templates/solution/src/CanvasApps/mdt_stepswizard_0948d.meta.xml',
      'utf8',
    ),
    solution: readFileSync('page-templates/solution/src/Other/Solution.xml', 'utf8'),
    formulas: readFileSync('page-templates/steps/1-formulas.txt', 'utf8'),
    screen: readFileSync('page-templates/steps/2-screen.yaml', 'utf8'),
    control: undefined,
  },
];

const controls = (text) => lines(text).filter((line) => /^- \w+:$/.test(line));

const corners = (text) => lines(text).filter((line) => line.startsWith('Radius'));

for (const template of TEMPLATES) {
  const { name, screenName = name, id, page, meta, solution, formulas, screen, control } = template;

  test(`the page ${name} in the solution has the same formulas as the text file`, () => {
    const app = lines(unzip(page, 'Src/App.pa.yaml'));
    const start = app.findIndex((line) => line.startsWith('Formulas:')) + 1;
    const end = app.findIndex((line) => line.startsWith('Theme:'));
    const [first, ...rest] = app.slice(start, end);
    assert.deepEqual([first.replace(/^=/, ''), ...rest], lines(formulas));
  });

  test(`the page ${name} in the solution has the same controls as the text file`, () => {
    const source = unzip(page, `Src/${screenName}.pa.yaml`);
    assert.deepEqual(controls(source), controls(screen));
    assert.deepEqual(corners(source), corners(screen));
  });

  test(`the solution contains the page ${name} and names what it needs`, () => {
    assert.ok(solution.includes(`type="300" schemaName="${id}"`));
    assert.ok(meta.includes(`<Name>${id}</Name>`));
    assert.equal(
      solution.includes(`<Dependent type="300" schemaName="${id}"`),
      control !== undefined,
    );
    if (control) {
      assert.ok(solution.includes(`<Required type="66" schemaName="${control}"`));
      assert.ok(screen.includes(`ComponentName: ${control}`));
    }
  });

  test(`the page ${name} does not contain the address of an environment`, () => {
    const addresses = unzip(page, 'Properties.json').match(/[\w-]+\.crm\d*\.dynamics\.com/g) ?? [];
    assert.deepEqual(
      addresses.filter((address) => address !== 'contoso.crm.dynamics.com'),
      [],
    );
  });

  test(`the page ${name} is not connected to a table`, () => {
    assert.ok(meta.includes('<ConnectionReferences>{}</ConnectionReferences>'));
    const start = meta.indexOf('<CdsDependencies>') + '<CdsDependencies>'.length;
    const needed = JSON.parse(meta.slice(start, meta.indexOf('</CdsDependencies>')));
    assert.deepEqual(
      needed.cdsdependencies.map((dependency) => dependency.logicalname),
      control ? [control] : [],
    );
    const sources = JSON.parse(unzip(page, 'References/DataSources.json')).DataSources;
    assert.deepEqual(
      sources.filter((source) => source.IsSampleData !== true),
      [],
    );
  });
}
