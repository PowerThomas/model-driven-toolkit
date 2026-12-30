import { LookupOptions, Platform, RecordReference } from '../core/host/platform';
import { list, logicalName, plainId, text } from '../core/inputs';
import { invalid, unavailable } from '../core/operation-error';
import { RequestControl } from '../core/request-control';
import { FilterLine, readFilter, toFilters } from './filter';
import { IInputs } from './generated/ManifestTypes';
import { checkViews, viewIds } from './views';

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
  const [defaultViewId] = viewIds(inputs.DefaultViewId.raw, 'DefaultViewId');
  const views = viewIds(inputs.ViewIds.raw, 'ViewIds');
  return {
    allowMultiSelect: inputs.AllowMultiple.raw,
    entityTypes,
    ...(defaultEntityType && { defaultEntityType }),
    ...(defaultViewId && { defaultViewId }),
    ...(views.length > 0 && { viewIds: views }),
  };
}

interface Extras {
  lines: FilterLine[];
  searchText: string | undefined;
  hideRecent: boolean;
}

/** A recent record can be one that the filter leaves out, so a filter also hides the recent records. */
async function openWithExtras(
  platform: Platform,
  options: LookupOptions,
  { lines, searchText, hideRecent }: Extras,
) {
  if (!platform.lookupWithExtras) {
    throw unavailable('A lookup window with Filter, SearchText or HideRecentRecords');
  }
  return platform.lookupWithExtras({
    ...options,
    ...(lines.length > 0 && { filters: await toFilters(lines) }),
    ...(searchText && { searchText }),
    disableMru: hideRecent || lines.length > 0,
  });
}

function openLookup(platform: Platform, options: LookupOptions, extras: Extras) {
  if (extras.lines.length > 0 || extras.searchText || extras.hideRecent) {
    return openWithExtras(platform, options, extras);
  }
  if (!platform.lookupObjects) {
    throw unavailable('The lookup window');
  }
  return platform.lookupObjects(options);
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
    const extras = {
      lines: readFilter(inputs.Filter.raw, options.entityTypes),
      searchText: text(inputs.SearchText.raw),
      hideRecent: inputs.HideRecentRecords.raw,
    };
    const { defaultViewId = [], viewIds: views = [] } = options;
    await checkViews([defaultViewId, views].flat(), options.entityTypes);
    const records = (await openLookup(platform, options, extras)) ?? [];
    const ids = records.map((record) => plainId(record.id));
    // The user can close the lookup without a choice, so there may be no first record.
    const chosen: readonly (RecordReference | undefined)[] = records;
    const [first] = chosen;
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
