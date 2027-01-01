// Bundles the script modules, each into one script for a Dataverse web resource, and the blocks.
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';

const MODULES = [
  { folder: 'form-actions', script: 'formactions.js', name: 'FormActions', title: 'Form Actions' },
  {
    folder: 'command-actions',
    script: 'commandactions.js',
    name: 'CommandActions',
    title: 'Command Actions',
  },
];

const SHARED = { bundle: true, minify: true, target: 'es2020', legalComments: 'none' };

const SOURCE = 'https://github.com/PowerThomas/model-driven-toolkit';

for (const { folder, script, name, title } of MODULES) {
  await build({
    ...SHARED,
    entryPoints: [`${folder}/index.ts`],
    outfile: `out/${folder}/${script}`,
    format: 'iife',
    globalName: `ModelDrivenToolkit.${name}`,
    banner: { js: `// Model-Driven Toolkit, ${title}. ${SOURCE}` },
  });
}

/** A block is one page without other files, so it works in every environment and offline. */
async function blockPage(name, title) {
  const { outputFiles } = await build({
    ...SHARED,
    stdin: {
      contents: `import './base.css'; import './${name}.css'; import './${name}.ts';`,
      resolveDir: 'form-blocks/blocks',
    },
    outdir: 'out/form-blocks',
    format: 'iife',
    loader: { '.svg': 'text' },
    write: false,
  });
  const text = (extension) => outputFiles.find((file) => file.path.endsWith(extension)).text.trim();
  return `<!doctype html>
<!-- Model-Driven Toolkit, Form Blocks. ${SOURCE} -->
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>${text('.css')}</style>
</head>
<body>
<script>${text('.js')}</script>
</body>
</html>
`;
}

mkdirSync('out/form-blocks', { recursive: true });
writeFileSync('out/form-blocks/messagebar.html', await blockPage('message-bar', 'Message Bar'));
writeFileSync('out/form-blocks/emptystate.html', await blockPage('empty-state', 'Empty State'));
writeFileSync('out/form-blocks/stepper.html', await blockPage('stepper', 'Stepper'));
writeFileSync('out/form-blocks/accordion.html', await blockPage('accordion', 'Accordion'));
writeFileSync('out/form-blocks/tablist.html', await blockPage('tab-list', 'Tab List'));
writeFileSync('out/form-blocks/progressbar.html', await blockPage('progress-bar', 'Progress Bar'));
writeFileSync('out/form-blocks/keyfigures.html', await blockPage('key-figures', 'Key Figures'));
writeFileSync('out/form-blocks/divider.html', await blockPage('divider', 'Divider'));
