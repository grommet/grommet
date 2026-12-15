// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import {
  Grommet,
  Heading,
  Page,
  PageContent,
  PageHeader,
  Paragraph,
} from 'grommet';

import { hpe } from 'grommet-theme-hpe';
import type { ThemeType } from 'grommet/themes';
import { deepMerge } from 'grommet/utils';

const contentGap = { gap: 'xlarge' } as const;
const pageContentSpacing = {
  xsmall: contentGap,
  small: contentGap,
  medium: contentGap,
  large: contentGap,
  xlarge: contentGap,
};

const pageSpacingOverrides: ThemeType = {
  page: {
    container: {
      pad: { vertical: 'large' },
      gap: 'xlarge',
    },
    wide: pageContentSpacing,
  },
  pageHeader: {
    pad: { top: 'none', bottom: 'none' },
    size: {
      small: { pad: { top: 'none', bottom: 'none' } },
      large: { pad: { top: 'none', bottom: 'none' } },
    },
  },
};

const hpePageSpacingTheme: ThemeType = deepMerge(hpe, pageSpacingOverrides);

const meta: Meta<typeof Page> = {
  title: 'Internal HPE/Page/Custom Themed/Page container gap',
  component: Page,
};

export default meta;
type Story = StoryObj<typeof Page>;

export const PageContainerGap: Story = {
  render: () => (
    <Grommet theme={hpePageSpacingTheme}>
      <Page background="background-back">
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <PageHeader
            title="Page header"
            subtitle="The PageContent theme spaces its children."
          />
          <Paragraph margin="none">
            This section is spaced from the header by PageContent.
          </Paragraph>
        </PageContent>
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Heading level={2} margin="none">
            Second page region
          </Heading>
          <Paragraph margin="none">
            The Page container theme spaces this region from the first.
          </Paragraph>
        </PageContent>
      </Page>
    </Grommet>
  ),
};
