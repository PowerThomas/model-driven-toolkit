// Bundles Form Actions into one script for a Dataverse web resource.
import { build } from 'esbuild';

await build({
  entryPoints: ['form-actions/index.ts'],
  outfile: 'out/form-actions/formactions.js',
  bundle: true,
  minify: true,
  format: 'iife',
  globalName: 'ModelDrivenToolkit.FormActions',
  target: 'es2020',
  legalComments: 'none',
  banner: {
    js: '// Model-Driven Toolkit, Form Actions. https://github.com/PowerThomas/model-driven-toolkit',
  },
});
