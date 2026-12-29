import folder from '../icons/folder_open_24_regular.svg';
import { readEmptyState } from '../block-text';
import { language, messageOf, parameter } from './page';
import { showText } from './show-text';

try {
  showText('empty-state', folder, readEmptyState(parameter('data'), language()));
} catch (reason) {
  const body = [messageOf(reason)];
  showText('empty-state', folder, { title: 'Empty State', body, untilSaved: false });
}
