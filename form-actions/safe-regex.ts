// A small regex that cannot make the browser hang. The regex of JavaScript tries every route one by
// one, so a mistake in an expression can take minutes. This one follows all routes at the same time
// and visits every place in the text once per part, so a long text only takes a little more time.
import { SettingError } from '../core/parameters';

/** The places in the text where the next part can start. */
type Places = ReadonlySet<number>;
type Part = (text: readonly string[], from: Places) => Places;
type Test = (sign: string) => boolean;

/** A repeat in a repeat in a repeat is slow, and no format needs it. */
const MAX_DEPTH = 2;
const MAX_COUNT = 1000;
const MAX_TEXT = 1000;

const CLASSES = new Map<string, Test>([
  ['d', (sign) => /\d/.test(sign)],
  ['w', (sign) => /\w/.test(sign)],
  ['s', (sign) => /\s/.test(sign)],
]);

const sign =
  (test: Test): Part =>
  (text, from) =>
    new Set(
      Array.from(from)
        .filter((place) => place < text.length && text.slice(place, place + 1).every(test))
        .map((place) => place + 1),
    );

const sequence =
  (parts: Part[]): Part =>
  (text, from) =>
    parts.reduce((places, part) => (places.size > 0 ? part(text, places) : places), from);

const choice =
  (options: Part[]): Part =>
  (text, from) =>
    new Set(options.flatMap((option) => Array.from(option(text, from))));

const isSame = (left: Places, right: Places) =>
  left.size === right.size && Array.from(left).every((place) => right.has(place));

const repeat =
  (part: Part, min: number, max: number): Part =>
  (text, from) => {
    let places = from;
    for (let count = 0; count < min; count += 1) {
      const next = part(text, places);
      if (isSame(next, places)) {
        break;
      }
      places = next;
    }
    const found = new Set(places);
    for (let count = min; count < max && places.size > 0; count += 1) {
      places = new Set(Array.from(part(text, places)).filter((place) => !found.has(place)));
      places.forEach((place) => found.add(place));
    }
    return found;
  };

class Reader {
  private readonly signs: string[];
  private place = 0;

  constructor(private readonly source: string) {
    this.signs = Array.from(source);
  }

  read(): Part {
    this.take('^');
    const { part } = this.choice();
    if (this.place < this.signs.length) {
      this.fail(`there is a "${this.next()}" too many`);
    }
    return part;
  }

  private fail(reason: string): never {
    throw new SettingError(`the regex "${this.source}" does not work: ${reason}.`);
  }

  private peek(): string {
    return this.signs.slice(this.place, this.place + 1).join('');
  }

  private next(): string {
    const value = this.peek();
    this.place += 1;
    return value;
  }

  private take(value: string): boolean {
    const isNext = this.peek() === value;
    this.place += isNext ? 1 : 0;
    return isNext;
  }

  private choice(): { part: Part; depth: number } {
    const options = [this.sequence()];
    while (this.take('|')) {
      options.push(this.sequence());
    }
    return {
      part: choice(options.map(({ part }) => part)),
      depth: Math.max(...options.map(({ depth }) => depth)),
    };
  }

  private sequence(): { part: Part; depth: number } {
    const parts: Part[] = [];
    let depth = 0;
    while (this.place < this.signs.length && !['|', ')'].includes(this.peek())) {
      if (this.peek() === '$' && this.place === this.signs.length - 1) {
        this.next();
        break;
      }
      const item = this.repeated();
      parts.push(item.part);
      depth = Math.max(depth, item.depth);
    }
    return { part: sequence(parts), depth };
  }

  private repeated(): { part: Part; depth: number } {
    const item = this.single();
    const count = this.count();
    if (!count) {
      return item;
    }
    if (['*', '+', '?', '{'].includes(this.peek())) {
      this.fail(`"${this.peek()}" cannot follow another repeat`);
    }
    const [min, max] = count;
    const depth = item.depth + (max > 1 ? 1 : 0);
    if (depth > MAX_DEPTH) {
      this.fail('there are too many repeats inside each other');
    }
    return { part: repeat(item.part, min, max), depth };
  }

  private count(): [number, number] | undefined {
    if (this.take('*')) {
      return [0, Infinity];
    }
    if (this.take('+')) {
      return [1, Infinity];
    }
    if (this.take('?')) {
      return [0, 1];
    }
    if (!this.take('{')) {
      return undefined;
    }
    return this.exactCount();
  }

  /** "{4}", "{2,}" or "{2,4}". */
  private exactCount(): [number, number] {
    const rest = this.signs.slice(this.place);
    const text = rest.slice(0, Math.max(rest.indexOf('}'), 0)).join('');
    if (!/^(?:\d+|\d+,\d*)$/.test(text)) {
      this.fail('write a repeat as {4}, {2,} or {2,4}');
    }
    this.place += text.length + 1;
    const [least, most = least] = text.split(',');
    const min = Number(least);
    const max = most === '' ? Infinity : Number(most);
    if (max < min) {
      this.fail(`in {${text}} the first number is higher than the second`);
    }
    if (min > MAX_COUNT || (max > MAX_COUNT && max !== Infinity)) {
      this.fail(`a repeat can be at most ${String(MAX_COUNT)}`);
    }
    return [min, max];
  }

  private single(): { part: Part; depth: number } {
    const value = this.next();
    if (value === '(') {
      return this.group();
    }
    return { part: sign(this.test(value)), depth: 0 };
  }

  private test(value: string): Test {
    switch (value) {
      case '[':
        return this.set();
      case '\\':
        return this.escaped();
      case '.':
        return (other) => other !== '\n';
      case '*':
      case '+':
      case '?':
      case '{':
        return this.fail(`there is nothing before "${value}" to repeat`);
      case '^':
      case '$':
        return this.fail(`"${value}" is not needed, because the whole text must fit`);
      default:
        return (other) => other === value;
    }
  }

  private group(): { part: Part; depth: number } {
    if (this.take('?') && !this.take(':')) {
      this.fail('"(?" is only possible as "(?:"');
    }
    const inside = this.choice();
    if (!this.take(')')) {
      this.fail('a ")" is missing');
    }
    return inside;
  }

  /** "\d", or a sign that normally has a meaning, such as "\.". */
  private escaped(): Test {
    const value = this.next();
    const known = CLASSES.get(value.toLowerCase());
    if (known) {
      return value === value.toLowerCase() ? known : (other) => !known(other);
    }
    if (value === '' || /[a-z\d]/i.test(value)) {
      this.fail(`"\\${value}" is not possible`);
    }
    return (other) => other === value;
  }

  private set(): Test {
    const isNot = this.take('^');
    const tests: Test[] = [];
    while (this.peek() !== ']') {
      if (this.place >= this.signs.length) {
        this.fail('a "]" is missing');
      }
      tests.push(this.range());
    }
    this.next();
    return (other) => tests.some((test) => test(other)) !== isNot;
  }

  private range(): Test {
    const first = this.next();
    const from = first === '\\' ? this.peek() : first;
    const test: Test = first === '\\' ? this.escaped() : (other) => other === first;
    const [dash, last] = this.signs.slice(this.place, this.place + 2);
    if (dash !== '-' || last === ']') {
      return test;
    }
    this.place += 2;
    const to = last === '\\' ? this.next() : last;
    if (!to || to < from || (first === '\\' && CLASSES.has(from.toLowerCase()))) {
      this.fail(`"${from}-${to}" is not a range`);
    }
    return (other) => other >= from && other <= to;
  }
}

/** Whether the whole text fits. */
export function safeRegex(source: string): (text: string) => boolean {
  const part = new Reader(source).read();
  return (text) => {
    const signs = Array.from(text);
    return signs.length <= MAX_TEXT && part(signs, new Set([0])).has(signs.length);
  };
}
