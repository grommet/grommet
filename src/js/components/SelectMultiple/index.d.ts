// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { BasicSelectProps } from '../Select';

export interface SelectMultipleProps extends BasicSelectProps {
  defaultValue?: (string | number | object)[];
  help?: string | React.ReactNode;
  limit?: number;
  value?: (string | number | object)[];
  showDoneButton?: boolean | 'header';
  showSelectedInline?: boolean;
  optionsPresentation?: 'drop' | 'inline';
  sortSelectedOnClose?: boolean;
  messages?: {
    clearAll?: string;
    clearAllA11y?: string;
    done?: string;
    multiple?: string; // kept for backwards compatibility, but summarizedValue should be used instead
    open?: string;
    optionNotSelected?: string;
    optionSelected?: string;
    optionsA11y?: string;
    search?: string;
    selectAll?: string;
    selectAllA11y?: string;
    selectDrop?: string;
    selected?: string;
    selectedOfTotal?: string;
    selectedOptions?: string;
    showMore?: string;
    summarizedValue?: string;
  };
}

// Try without Omit<> to see where we define our own attributes for overrides
// value, name, id, onChange, placeholder
export interface SelectMultipleExtendedProps
  extends SelectMultipleProps,
    Omit<
      React.DetailedHTMLProps<
        React.InputHTMLAttributes<HTMLInputElement>,
        HTMLInputElement
      >,
      keyof SelectMultipleProps
    > {}

declare const SelectMultiple: React.FC<SelectMultipleExtendedProps>;

export { SelectMultiple };
