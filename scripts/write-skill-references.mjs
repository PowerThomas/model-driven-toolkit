import { writeFileSync } from 'node:fs';
import {
  controlsReference,
  formActionsReference,
  readCatalog,
  readControls,
} from './skill-references.mjs';

writeFileSync(
  'skills/model-driven-toolkit/references/form-actions.md',
  formActionsReference(readCatalog()),
);
writeFileSync(
  'skills/model-driven-toolkit/references/controls.md',
  controlsReference(readControls()),
);
