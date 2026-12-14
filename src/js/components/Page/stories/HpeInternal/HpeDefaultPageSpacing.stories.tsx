// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import {
  Box,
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
      pad: { top: 'large', bottom: 'large' },
      gap: 'xxlarge',
    },
    wide: pageContentSpacing,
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
};

const hpePageSpacingTheme: ThemeType = deepMerge(hpe, pageSpacingOverrides);

const meta: Meta<typeof Page> = {
  title: 'Internal HPE/Page/Custom Themed/Default padding',
  component: Page,
};

export default meta;
type Story = StoryObj<typeof Page>;

export const DefaultPageSpacing: Story = {
  render: () => (
    <Grommet theme={hpePageSpacingTheme}>
      <Page background="background-back">
        <PageContent>
          <PageHeader
            title="Page header"
            subtitle="The Page theme spaces page regions."
          />
        </PageContent>
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Box gap="small">
            <Heading level={2} margin="none">
              First section
            </Heading>
            <Paragraph margin="none">
              The Page container provides an xxlarge gap between page regions.
            </Paragraph>
            <Paragraph margin="none">
              Content containers within a section use a small gap.
            </Paragraph>
          </Box>
          <Box>
            <Heading level={2}>Second section</Heading>
            <Paragraph>
              PageContent provides an xlarge gap between content sections.
            </Paragraph>
          </Box>
        </PageContent>
      </Page>
    </Grommet>
  ),
};
