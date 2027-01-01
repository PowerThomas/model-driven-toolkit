// The page of the Divider. It does not need the form.
import { readDivider } from '../divider';
import { language, parameter } from './page';

const line = document.createElement('div');
line.className = 'divider';
const text = readDivider(parameter('data'), language());
if (text) {
  const words = document.createElement('span');
  words.textContent = text;
  line.append(words);
} else {
  line.setAttribute('role', 'separator');
}
document.body.replaceChildren(line);
