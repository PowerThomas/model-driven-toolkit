import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import {
  checkTypes,
  compareDocuments,
  DOCUMENTS,
  fingerprint,
  report,
  TYPE_CHECKS,
} from './platform-checks.mjs';

const { AbortSignal, console, fetch, process } = globalThis;
const run = promisify(execFile);

/** Reads the newest published type definitions without installing or running the package. */
async function readDefinitions(name) {
  const options = { cwd: 'platform-watch', maxBuffer: 64 * 1024 * 1024 };
  const pack = await run(
    'npm',
    ['pack', `${name}@latest`, '--ignore-scripts', '--silent'],
    options,
  );
  const archive = pack.stdout.trim();
  const content = await run('tar', ['-xzOf', archive, '--wildcards', '*.d.ts'], options);
  return content.stdout;
}

async function readDocument(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return fingerprint(await response.text());
}

/** Runs all reads and separates results from failures, so one bad page hides nothing. */
async function collect(names, read) {
  const results = await Promise.allSettled(names.map(read));
  const values = new Map();
  const failures = [];
  results.forEach((result, index) => {
    const name = names.at(index);
    if (result.status === 'fulfilled') {
      values.set(name, result.value);
    } else {
      failures.push(`${name} (${result.reason.message})`);
    }
  });
  return { values, failures };
}

await rm('platform-watch', { recursive: true, force: true });
await mkdir('platform-watch');
const packages = [...new Set(TYPE_CHECKS.map((check) => check.package))];
const types = await collect(packages, readDefinitions);
const documents = await collect(DOCUMENTS, readDocument);
const failures = [...types.failures, ...documents.failures];

if (process.argv.includes('--accept')) {
  if (failures.length > 0) {
    throw new Error(`Baseline not changed. Unreachable: ${failures.join(', ')}`);
  }
  const baseline = JSON.stringify(Object.fromEntries(documents.values), null, 2);
  await writeFile('scripts/platform-baseline.json', `${baseline}\n`);
  console.log(baseline);
} else {
  const baseline = JSON.parse(await readFile('scripts/platform-baseline.json', 'utf8'));
  const findings = [...checkTypes(types.values), ...compareDocuments(baseline, documents.values)];
  if (findings.length + failures.length > 0) {
    await writeFile('platform-watch/report.md', report(findings, failures));
  }
  console.log([...findings, ...failures].join('\n') || 'No platform changes found.');
}
