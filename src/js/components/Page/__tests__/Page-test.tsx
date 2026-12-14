// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import '@testing-library/jest-dom';
import 'jest-styled-components';
import 'jest-axe/extend-expect';

import { Grommet } from '../../Grommet';
import { Page } from '..';
import { Paragraph } from '../../Paragraph';
import { PageContent } from '../../PageContent';
import { ResponsiveContext } from '../../../contexts/ResponsiveContext';
import { ThemeType } from '../../../themes';

const theme: ThemeType = {
  page: {
    container: {
      pad: { top: 'large', bottom: 'small' },
    },
    wide: {
      medium: {
        pad: { horizontal: 'xlarge' },
      },
    },
  },
};

describe('Page', () => {
  test('has no accessibility violations', async () => {
    const { container } = render(
      <Grommet>
        <Page>
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  test('default kind', () => {
    const { asFragment } = render(
      <Grommet>
        <Page>
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('renders default outside grommet wrapper', () => {
    const { asFragment } = render(
      <Page>
        <PageContent>
          <Paragraph>content</Paragraph>
        </PageContent>
      </Page>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('narrow', () => {
    const { asFragment } = render(
      <Grommet>
        <Page kind="narrow">
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('full', () => {
    const { asFragment } = render(
      <Grommet>
        <Page kind="full">
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('background fill', () => {
    const { asFragment } = render(
      <Grommet>
        <Page pad={{ vertical: 'small' }}>
          <PageContent background={{ color: 'light-2', fill: 'horizontal' }}>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('custom theme', () => {
    const customTheme = {
      page: {
        customKind: {
          alignSelf: 'start',
          width: {
            min: '200px',
            max: '500px',
          },
        },
      },
    };
    const { asFragment } = render(
      <Grommet theme={customTheme}>
        <Page>
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    expect(asFragment()).toMatchSnapshot();
  });

  test('applies container padding separately from PageContent layout', () => {
    const { container } = render(
      <Grommet theme={theme}>
        <ResponsiveContext.Provider value="medium">
          <Page>
            <PageContent>
              <Paragraph>content</Paragraph>
            </PageContent>
          </Page>
        </ResponsiveContext.Provider>
      </Grommet>,
    );

    const grommet = container.firstElementChild as HTMLElement;
    const page = grommet.firstElementChild as HTMLElement;
    const pageContent = page.firstElementChild as HTMLElement;

    expect(page).toHaveStyleRule('padding-top', '48px');
    expect(page).toHaveStyleRule('padding-bottom', '12px');
    expect(pageContent).toHaveStyleRule('padding-left', '96px');
  });

  test('Page pad overrides container theme padding', () => {
    const { container } = render(
      <Grommet theme={theme}>
        <Page pad="none">
          <PageContent>
            <Paragraph>content</Paragraph>
          </PageContent>
        </Page>
      </Grommet>,
    );

    const grommet = container.firstElementChild as HTMLElement;
    const page = grommet.firstElementChild as HTMLElement;

    expect(page).toHaveStyleRule('padding', '0px');
  });

  test('applies separate Page and PageContent theme gaps', () => {
    const gapTheme: ThemeType = {
      page: {
        container: { gap: 'medium' },
        wide: { medium: { gap: 'xlarge' } },
      },
    };

    render(
      <Grommet theme={gapTheme}>
        <ResponsiveContext.Provider value="medium">
          <Page role="region" aria-label="Page">
            <Paragraph>header</Paragraph>
            <PageContent role="region" aria-label="Content">
              <Paragraph>first section</Paragraph>
              <Paragraph>second section</Paragraph>
            </PageContent>
          </Page>
        </ResponsiveContext.Provider>
      </Grommet>,
    );

    expect(screen.getByText('header').nextElementSibling).toHaveStyleRule(
      'height',
      '24px',
    );
    expect(
      screen.getByText('first section').nextElementSibling,
    ).toHaveStyleRule('height', '96px');
  });
});
