import { Platform } from '../core/host/platform';
import { guid, list, logicalName } from '../core/inputs';
import { invalid, unavailable } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { IInputs } from './generated/ManifestTypes';

const NO_SELECTION = {
  SelectedCount: 0,
  SelectedId: '',
  SelectedName: '',
  SelectedTable: '',
  SelectedIds: '',
  SelectedTables: '',
};

function buildLookup(inputs: IInputs) {
  const entityTypes = list(inputs.Tables.raw);
  if (entityTypes.length === 0) {
    throw invalid('Tables is required.');
  }
  for (const table of entityTypes) {
    logicalName(table, 'Tables');
  }
  const defaultEntityType = logicalName(inputs.DefaultTable.raw, 'DefaultTable');
  const defaultViewId = guid(inputs.DefaultViewId.raw, 'DefaultViewId');
  const viewIds = list(inputs.ViewIds.raw).map((id) => guid(id, 'ViewIds') ?? '');
  return {
    allowMultiSelect: inputs.AllowMultiple.raw,
    entityTypes,
    ...(defaultEntityType && { defaultEntityType }),
    ...(defaultViewId && { defaultViewId }),
    ...(viewIds.length > 0 && { viewIds }),
  };
}

export class RecordPicker extends RequestControl<IInputs, typeof NO_SELECTION> {
  protected emptyData() {
    return NO_SELECTION;
  }

  protected isAvailable(platform: Platform): boolean {
    return platform.lookupObjects !== undefined;
  }

  protected async execute(inputs: IInputs, platform: Platform) {
    const options = buildLookup(inputs);
    if (!platform.lookupObjects) {
      throw unavailable('The lookup window');
    }
    const records = (await platform.lookupObjects(options)) ?? [];
    const ids = records.map((record) => record.id.replace(/[{}]/g, '').toLowerCase());
    const [first] = records;
    const [firstId = ''] = ids;
    return {
      SelectedCount: records.length,
      SelectedId: firstId,
      SelectedName: first?.name ?? '',
      SelectedTable: first?.entityType ?? '',
      SelectedIds: ids.join(';'),
      SelectedTables: records.map((record) => record.entityType).join(';'),
    };
  }
}
