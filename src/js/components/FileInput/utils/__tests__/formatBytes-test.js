// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
import { formatBytes } from '../formatBytes';

test('formatBytes picks the unit that keeps the value under 1000', () => {
  expect(formatBytes(999)).toBe('999.0 B');
  expect(formatBytes(1500)).toBe('1.5 KB');
  expect(formatBytes(5000000)).toBe('5.0 MB');
});

test('formatBytes moves to the next unit when rounding reaches 1000', () => {
  expect(formatBytes(999.96)).toBe('1.0 KB');
  expect(formatBytes(999949)).toBe('999.9 KB');
  expect(formatBytes(999999)).toBe('1.0 MB');
  expect(formatBytes(999999999)).toBe('1.0 GB');
  expect(formatBytes(999999999999999)).toBe('1000.0 TB');
});
