import {
  Button,
  FluentProvider,
  makeStyles,
  mergeClasses,
  shorthands,
  Theme,
  tokens,
  webLightTheme,
} from '@fluentui/react-components';
import * as React from 'react';
import { equalColumns, Option, select, textOn } from './selection';

export interface ButtonsProps {
  label: string;
  options: Option[];
  selection: number[];
  isMultiple: boolean;
  isRequired: boolean;
  isDisabled: boolean;
  isVertical: boolean;
  isFullWidth: boolean;
  /** The user may not read the column. The platform then gives an empty value. */
  isHidden: boolean;
  /** The theme of the app. The mobile app does not give one. */
  theme?: Theme;
  onChange: (selection: number[]) => void;
}

const useStyles = makeStyles({
  group: {
    display: 'flex',
    flexWrap: 'wrap',
    width: '100%',
    rowGap: tokens.spacingVerticalS,
    columnGap: tokens.spacingHorizontalS,
  },
  /** Without the full width, all buttons are as wide as the longest one. */
  vertical: { flexDirection: 'column', alignItems: 'stretch', maxWidth: 'fit-content' },
  fullWidth: { maxWidth: 'none' },
  button: {
    justifyContent: 'flex-start',
    maxWidth: '100%',
    fontWeight: tokens.fontWeightRegular,
    // Large enough for a finger, on a phone or tablet.
    '@media (pointer: coarse)': { minHeight: '44px' },
  },
  /** Buttons that do not fit continue on the next row. Only a text wider than the field is cut off. */
  text: {
    overflowX: 'hidden',
    overflowY: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  grid: { display: 'grid' },
  centered: { justifyContent: 'center' },
  selected: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    ...shorthands.borderColor(tokens.colorBrandBackground),
    fontWeight: tokens.fontWeightSemibold,
    // Without these, the button looks like it is not selected while the mouse is on it.
    ':hover': {
      backgroundColor: tokens.colorBrandBackgroundHover,
      color: tokens.colorNeutralForegroundOnBrand,
      ...shorthands.borderColor(tokens.colorBrandBackgroundHover),
    },
    ':hover:active': {
      backgroundColor: tokens.colorBrandBackgroundPressed,
      color: tokens.colorNeutralForegroundOnBrand,
      ...shorthands.borderColor(tokens.colorBrandBackgroundPressed),
    },
  },
  themed: { width: '100%', backgroundColor: 'transparent' },
  dot: {
    display: 'inline-block',
    width: '10px',
    height: '10px',
    borderTopLeftRadius: tokens.borderRadiusCircular,
    borderTopRightRadius: tokens.borderRadiusCircular,
    borderBottomRightRadius: tokens.borderRadiusCircular,
    borderBottomLeftRadius: tokens.borderRadiusCircular,
  },
});

/** Checkmark 16 Filled of Fluent System Icons (MIT). */
const Checkmark = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
    <path d="M14.05 3.49c.28.3.27.77-.04 1.06l-7.93 7.47A.85.85 0 0 1 4.9 12L2.22 9.28a.75.75 0 1 1 1.06-1.06l2.24 2.27 7.47-7.04a.75.75 0 0 1 1.06.04" />
  </svg>
);

const STEPS = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1],
]);

/** The form needs a moment to give a new value back. */
const FORM_DELAY = 1000;

/**
 * Shows a new selection at once and builds the next one on it, so quick clicks are not lost.
 * After a moment the value of the form counts again, also when a script changed it.
 */
function useSelection(
  selection: number[],
  onChange: (selection: number[]) => void,
): [number[], (selection: number[]) => void] {
  const [pending, setPending] = React.useState<number[]>();
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setPending(undefined);
    }, FORM_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, [pending]);
  const change = (next: number[]) => {
    setPending(next);
    onChange(next);
  };
  return [pending ?? selection, change];
}

/** The mobile app does not put the theme around a control. Without it, buttons have no border and are too low. */
export function ThemedButtons(props: ButtonsProps) {
  const styles = useStyles();
  const probe = React.useRef<HTMLDivElement>(null);
  const [isThemeMissing, setIsThemeMissing] = React.useState(false);
  React.useLayoutEffect(() => {
    const element = probe.current;
    if (element && !getComputedStyle(element).getPropertyValue('--colorBrandBackground')) {
      setIsThemeMissing(true);
    }
  }, []);
  return isThemeMissing ? (
    <FluentProvider theme={props.theme ?? webLightTheme} className={styles.themed}>
      <Buttons {...props} />
    </FluentProvider>
  ) : (
    <div ref={probe} className={styles.themed}>
      <Buttons {...props} />
    </div>
  );
}

export function Buttons(props: ButtonsProps) {
  const { label, options, isMultiple, isDisabled, isVertical, isFullWidth, isHidden } = props;
  const [selection, change] = useSelection(props.selection, props.onChange);
  const styles = useStyles();
  const group = React.useRef<HTMLDivElement>(null);

  /** One choice works like radio buttons: the arrow keys move and select. */
  const move = (event: React.KeyboardEvent, index: number) => {
    const step = STEPS.get(event.key);
    if (isMultiple || !step) {
      return;
    }
    event.preventDefault();
    const next = (index + step + options.length) % options.length;
    change(options.slice(next, next + 1).map((option) => option.value));
    group.current?.querySelectorAll('button').item(next).focus();
  };

  // With one choice, Tab stops once: at the selected option, or else at the first one.
  const stop = Math.max(
    options.findIndex((option) => selection.includes(option.value)),
    0,
  );

  const isGrid = isFullWidth && !isVertical;

  if (isHidden) {
    return (
      <span role="group" aria-label={label}>
        ***
      </span>
    );
  }

  return (
    <div
      ref={group}
      {...(isMultiple
        ? { role: 'group' }
        : { role: 'radiogroup', 'aria-required': props.isRequired })}
      aria-label={label}
      className={mergeClasses(
        styles.group,
        isVertical && styles.vertical,
        isFullWidth && styles.fullWidth,
        isGrid && styles.grid,
      )}
      style={isGrid ? { gridTemplateColumns: equalColumns(options) } : undefined}
    >
      {options.map(({ value, label: text, color }, index) => {
        const isSelected = selection.includes(value);
        const dot = color ? (
          <span className={styles.dot} style={{ backgroundColor: color }} />
        ) : undefined;
        return (
          <Button
            key={value}
            disabled={isDisabled}
            title={text}
            icon={isSelected ? <Checkmark /> : dot}
            className={mergeClasses(
              styles.button,
              isGrid && styles.centered,
              isSelected && styles.selected,
            )}
            style={
              isSelected && color
                ? { backgroundColor: color, borderColor: color, color: textOn(color) }
                : undefined
            }
            {...(isMultiple
              ? { role: 'checkbox', 'aria-checked': isSelected }
              : { role: 'radio', 'aria-checked': isSelected, tabIndex: index === stop ? 0 : -1 })}
            onClick={() => {
              change(select(selection, value, props));
            }}
            onKeyDown={(event) => {
              move(event, index);
            }}
          >
            <span className={styles.text}>{text}</span>
          </Button>
        );
      })}
    </div>
  );
}
