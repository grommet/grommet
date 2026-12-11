// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import del from 'del';
import fs from 'fs-extra';
import { simpleGit } from 'simple-git';

jest.mock('del', () => jest.fn());
jest.mock('fs-extra', () => ({ copy: jest.fn() }));
jest.mock('simple-git', () => ({ simpleGit: jest.fn() }));

describe('stable release scripts', () => {
  const originalCI = process.env.CI;
  const originalToken = process.env.GH_TOKEN;

  afterEach(() => {
    if (originalCI === undefined) delete process.env.CI;
    else process.env.CI = originalCI;
    if (originalToken === undefined) delete process.env.GH_TOKEN;
    else process.env.GH_TOKEN = originalToken;
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  test.each([
    ['stable', () => import('../release-stable'), 'stable', 'stable updated'],
    [
      'styled-components-beta-stable',
      () => import('../release-styled-components-beta-stable'),
      'styled-components-beta-stable',
      'styled-components-beta-stable updated',
    ],
  ])(
    'uses the supported git API for %s',
    async (name, load, branch, message) => {
      expect(typeof jest.requireActual('simple-git').simpleGit).toBe(
        'function',
      );
      process.env.CI = 'true';
      process.env.GH_TOKEN = 'test-token';
      del.mockResolvedValue([]);
      fs.copy.mockResolvedValue();
      const git = {
        clone: jest.fn().mockResolvedValue(),
        checkout: jest.fn().mockResolvedValue(),
        add: jest.fn().mockResolvedValue(),
        commit: jest.fn().mockResolvedValue(),
        push: jest.fn().mockResolvedValue(),
      };
      simpleGit.mockReturnValue(git);
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});

      await jest.isolateModulesAsync(async () => {
        await load();
      });
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });

      expect(error).not.toHaveBeenCalled();
      expect(git.clone).toHaveBeenCalledTimes(1);
      expect(git.checkout).toHaveBeenCalledWith(branch);
      expect(fs.copy).toHaveBeenCalledTimes(1);
      expect(git.add).toHaveBeenCalledWith(['--all', '.']);
      expect(git.commit).toHaveBeenCalledWith(message);
      expect(git.push).toHaveBeenCalledWith('origin', branch);
    },
  );
});
