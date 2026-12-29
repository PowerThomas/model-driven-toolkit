// Bundles the script modules, each into one script for a Dataverse web resource.
import { build } from 'esbuild';

const MODULES = [
  { folder: 'form-actions', script: 'formactions.js', name: 'FormActions', title: 'Form Actions' },
  {
    folder: 'command-actions',
    script: 'commandactions.js',
    name: 'CommandActions',
    title: 'Command Actions',
  },
];

for (const { folder, script, name, title } of MODULES) {
  await build({
    entryPoints: [`${folder}/index.ts`],
    outfile: `out/${folder}/${script}`,
    bundle: true,
    minify: true,
    format: 'iife',
    globalName: `ModelDrivenToolkit.${name}`,
    target: 'es2020',
    legalComments: 'none',
    banner: {
      js: `// Model-Driven Toolkit, ${title}. https://github.com/PowerThomas/model-driven-toolkit`,
    },
  });
}
