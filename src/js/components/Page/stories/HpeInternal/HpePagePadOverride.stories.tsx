// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import { Box, Grommet, Heading, Page, PageContent, Paragraph } from 'grommet';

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

const hpePageSpacingTheme: ThemeType = deepMerge(hpe, {
  page: {
    container: {
      pad: { top: 'large', bottom: 'large' },
    },
    wide: pageContentSpacing,
    full: pageContentSpacing,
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

const meta: Meta<typeof Page> = {
  title: 'Internal HPE/Page/Custom Themed/Page pad override',
  component: Page,
};

export default meta;
type Story = StoryObj<typeof Page>;

export const PagePadOverride: Story = {
  render: () => (
    <Grommet theme={hpePageSpacingTheme}>
      <Page background="background-back">
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Heading level={2}>Default theme padding</Heading>
          <Paragraph>
            This Page uses the HPE theme&apos;s top and bottom padding.
          </Paragraph>
        </PageContent>
      </Page>
      <Page kind="full" pad="none" background="background-back">
        <PageContent pad="none" background="background-front">
          <Box
            align="center"
            background="light-2"
            height="small"
            justify="center"
          >
            <Heading level={2}>Map page with Page pad=&quot;none&quot;</Heading>
          </Box>
        </PageContent>
      </Page>
    </Grommet>
  ),
};
