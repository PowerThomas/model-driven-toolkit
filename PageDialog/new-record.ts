import { hasQuickCreate } from '../core/host/platform-access';
import { Platform, RecordReference } from '../core/host/platform';
import { guid, logicalName, required, text } from '../core/inputs';
import { invalid, unavailable } from '../core/operation-error';
import { SettingError } from '../core/parameters';
import { DefaultLine, FormValues, readDefaults, reference, toFormValues } from './default-values';
import { IInputs } from './generated/ManifestTypes';

/** What Page Dialog fills in on the form of a new record. */
export interface NewRecord {
  lines: DefaultLine[];
  parent?: { table: string; id: string };
}

const FORMS: ReadonlySet<string> = new Set(['entityrecord', 'quickcreate']);

/** A property that has no effect would be silent, so it is a mistake. */
function checkUse(inputs: IInputs): void {
  const isForm = FORMS.has(inputs.PageType.raw);
  const used = new Map([
    ['DefaultValues', inputs.DefaultValues.raw],
    ['ParentTableName', inputs.ParentTableName.raw],
    ['ParentRecordId', inputs.ParentRecordId.raw],
  ]);
  for (const [property, value] of used) {
    if (!text(value)) {
      continue;
    }
    if (!isForm) {
      throw invalid(`${property} only works with PageType Table form or Quick create form.`);
    }
    if (text(inputs.RecordId.raw)) {
      throw invalid(
        `${property} only works for a new record. Leave RecordId blank, or ${property}.`,
      );
    }
  }
  if (inputs.PageType.raw === 'quickcreate' && text(inputs.RecordId.raw)) {
    throw invalid('A quick create form only makes a new record. Leave RecordId blank.');
  }
  if (text(inputs.TabName.raw) && inputs.PageType.raw !== 'entityrecord') {
    throw invalid('TabName only works with PageType Table form.');
  }
}

function readParent(inputs: IInputs): NewRecord['parent'] {
  const table = logicalName(inputs.ParentTableName.raw, 'ParentTableName');
  const id = guid(inputs.ParentRecordId.raw, 'ParentRecordId');
  if (!table && !id) {
    return undefined;
  }
  return { table: required(table, 'ParentTableName'), id: required(id, 'ParentRecordId') };
}

/** Reads the inputs at once, because they can change while the control waits for the app. */
export function readNewRecord(inputs: IInputs): NewRecord {
  checkUse(inputs);
  return { lines: readDefaults(inputs.DefaultValues.raw), parent: readParent(inputs) };
}

async function parentReference({ table, id }: { table: string; id: string }) {
  try {
    return await reference(table, id);
  } catch (error) {
    throw error instanceof SettingError ? invalid(`ParentRecordId: ${error.message}`) : error;
  }
}

export async function formDefaults(
  table: string,
  { lines, parent }: NewRecord,
): Promise<{ values?: FormValues; createFromEntity?: RecordReference }> {
  const [values, createFromEntity] = await Promise.all([
    toFormValues(table, lines),
    parent && parentReference(parent),
  ]);
  return { ...(lines.length > 0 && { values }), ...(createFromEntity && { createFromEntity }) };
}

/** Without this check, the app opens the full form instead and the user loses the page. */
async function checkQuickCreate(table: string): Promise<void> {
  const isOn = await hasQuickCreate(table);
  if (isOn === undefined) {
    throw invalid(
      `The app cannot read the table "${table}". Check TableName, or try again when you are online.`,
    );
  }
  if (!isOn) {
    throw invalid(
      `The table "${table}" does not allow quick create. Open the table, select Properties > Advanced options and turn on "Leverage quick-create form if available". Or use PageType Table form.`,
    );
  }
}

export async function openQuickCreate(
  platform: Platform,
  table: string,
  record: NewRecord,
): Promise<unknown> {
  if (!platform.openForm) {
    throw unavailable('Opening a quick create form');
  }
  await checkQuickCreate(table);
  const { values, createFromEntity } = await formDefaults(table, record);
  return platform.openForm(
    {
      entityName: table,
      useQuickCreateForm: true,
      ...(createFromEntity && { createFromEntity }),
    },
    values,
  );
}
