// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react';

import { Grommet, Page, PageContent, PageHeader, Paragraph } from 'grommet';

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
  title: 'Internal HPE/Page/Custom Themed/PageHeader padding',
  component: Page,
};

export default meta;
type Story = StoryObj<typeof Page>;

export const PageHeaderSpacing: Story = {
  render: () => (
    <Grommet theme={hpePageSpacingTheme}>
      <Page background="background-back">
        <PageHeader
          size="large"
          title="PageHeader without vertical padding"
          subtitle="The outer Page owns the spacing."
        />
        <PageContent
          background={{ fill: 'horizontal', color: 'background-front' }}
        >
          <Paragraph>
            PageHeader no longer adds its own top and bottom padding; the Page
            theme provides consistent vertical spacing.
          </Paragraph>
        </PageContent>
      </Page>
    </Grommet>
  ),
};
