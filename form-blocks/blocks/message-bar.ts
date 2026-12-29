import error from '../icons/diamond_dismiss_20_filled.svg';
import info from '../icons/info_20_filled.svg';
import success from '../icons/checkmark_circle_20_filled.svg';
import warning from '../icons/warning_20_filled.svg';
import { Intent, readMessageBar } from '../block-text';
import { language, messageOf, parameter } from './page';
import { showText } from './show-text';

/** The same icons as the message bar of Fluent. */
const ICONS = new Map<Intent, string>([
  ['info', info],
  ['success', success],
  ['warning', warning],
  ['error', error],
]);

try {
  const { intent, ...text } = readMessageBar(parameter('data'), language());
  showText(`message-bar ${intent}`, ICONS.get(intent) ?? info, text);
} catch (reason) {
  const body = [messageOf(reason)];
  showText('message-bar error', error, { title: 'Message Bar:', body, untilSaved: false });
}
