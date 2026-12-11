// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import { hpe } from 'grommet-theme-hpe';
import type { ThemeType } from 'grommet/themes';
import { deepMerge } from 'grommet/utils';

export const hpePageSpacingTheme: ThemeType = deepMerge(hpe, {
  page: {
    container: {
      pad: { top: 'large', bottom: 'large' },
    },
  },
  pageHeader: {
    pad: { top: 'none', bottom: 'none' },
    size: {
      small: {
        pad: { top: 'none', bottom: 'none' },
      },
      large: {
        pad: { top: 'none', bottom: 'none' },
      },
    },
  },
});
