import type { Theme } from '@fluentui/react-components';
import * as React from 'react';
import { ThemedButtons } from './Buttons';
import { IInputs, IOutputs } from './generated/ManifestTypes';
import {
  ChoiceProperty,
  isMultipleChoice,
  readOptions,
  readSelection,
  withKnownColors,
} from './selection';

/** Shows all options of a choice or choices column as buttons. */
export class ChoiceButtons implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private selection: number[] = [];
  private isMultiple = false;
  private readonly colors = new Map<number, string>();
  private notifyOutputChanged: () => void = () => undefined;

  public init(_context: ComponentFramework.Context<IInputs>, notifyOutputChanged: () => void) {
    this.notifyOutputChanged = notifyOutputChanged;
  }

  public updateView({
    parameters: { Choice, Layout, ButtonWidth, Colors },
    mode,
    fluentDesignLanguage,
  }: ComponentFramework.Context<IInputs>): React.ReactElement {
    // The column can be a choice or choices, so the generated type is too general.
    const choice = Choice as unknown as ChoiceProperty;
    this.selection = readSelection(choice.raw);
    this.isMultiple = isMultipleChoice(choice);
    return React.createElement(ThemedButtons, {
      label: mode.label,
      options:
        Colors.raw === 'theme'
          ? readOptions(choice, false)
          : withKnownColors(readOptions(choice, true), this.colors),
      selection: this.selection,
      isMultiple: this.isMultiple,
      isRequired: (choice.attributes?.RequiredLevel ?? 0) > 0,
      isDisabled: mode.isControlDisabled || choice.security?.editable === false,
      isHidden: choice.security?.readable === false,
      isVertical: Layout.raw === 'vertical',
      isFullWidth: ButtonWidth.raw === 'full',
      theme: fluentDesignLanguage?.tokenTheme as Theme | undefined,
      onChange: (selection) => {
        this.selection = selection;
        this.notifyOutputChanged();
      },
    });
  }

  public getOutputs(): IOutputs {
    const value = this.isMultiple ? this.selection : this.selection[0];
    return { Choice: value } as unknown as IOutputs;
  }

  public destroy(): void {
    // The host removes the control.
  }
}
