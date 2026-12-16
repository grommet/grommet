// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
const path = require('path');

const hpeInternalStories =
  process.env.GROMMET_HPE_STORYBOOK === 'true'
    ? ['../src/js/components/Page/stories/HpeInternal/*.stories.tsx']
    : [];

module.exports = {
  addons: [
    '@storybook/addon-a11y',
    'storybook-dark-mode',
    {
      name: '@storybook/addon-docs',
      options: {
        csfPluginOptions: null,
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [],
          },
        },
      },
    },
    '@storybook/addon-webpack5-compiler-babel',
    '@chromatic-com/storybook',
  ],
  stories: [
    '../src/js/all/**/stories/*.stories.@(ts|tsx|js|jsx)',
    '../src/js/all/stories/typescript/*.stories.tsx',
    '../src/js/components/**/stories/typescript/*.stories.tsx',
    '../src/js/components/**/stories/*.stories.@(ts|tsx|js|jsx)',
    '../src/js/components/**/stories/CustomThemed/*.stories.@(ts|tsx|js|jsx)',
    '../src/js/components/**/*stories.js',
    '../src/js/contexts/**/*stories.js',
    '../src/js/contexts/**/stories/*.stories.@(ts|tsx|js|jsx)',
    ...hpeInternalStories,
  ],

  staticDirs: ['./public'],

  framework: {
    name: '@storybook/react-webpack5',
    options: {
      strictMode: true,
    },
  },

  typescript: {
    reactDocgen: 'react-docgen-typescript',
  },

  webpackFinal: async (config) => {
    config.module.rules.push({
      test: /\.stories\.[jt]sx?$/,
      exclude: [/node_modules/, /\.d\.ts$/],
      enforce: 'pre',
      use: [
        {
          loader: path.resolve(__dirname, './storySourceLoader.js'),
        },
      ],
    });

    return config;
  },
};
