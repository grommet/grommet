// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import { Grommet, Heading, Page, PageContent, Paragraph } from 'grommet';

import { hpe } from 'grommet-theme-hpe';
import type { ThemeType } from 'grommet/themes';
import { deepMerge } from 'grommet/utils';

const hpePageSpacingTheme: ThemeType = deepMerge(hpe, {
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
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Heading level={2}>First section</Heading>
          <Paragraph>
            The outer Page provides the top and bottom spacing.
          </Paragraph>
        </PageContent>
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Heading level={2}>Second section</Heading>
          <Paragraph>
            There is no additional Page-level spacing between content sections.
          </Paragraph>
        </PageContent>
      </Page>
    </Grommet>
  ),
};
