// SPDX-FileCopyrightText: © Hewlett Packard Enterprise Development LP
// SPDX-License-Identifier: Apache-2.0
const SI_CONVERSION_FACTOR = 1000;
const IEC_CONVERSION_FACTOR = 1024;

const getCurrentOS = () => {
  const currentOS = ['Win', 'Linux', 'Mac'].find((v) => {
    if (typeof window !== 'undefined')
      return window?.navigator?.userAgent?.indexOf(v) >= 0;
    return undefined;
  });

  return currentOS;
};

const defaultFormat = (size) => {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const factor = SI_CONVERSION_FACTOR;
  let index = 0;
  let num = size;
  // compare the value as shown: 999,999 bytes is 1.0 MB, not 1000.0 KB
  while (Number(num.toFixed(1)) >= factor && index < units.length - 1) {
    num /= factor;
    index += 1;
  }
  return `${num.toFixed(1)} ${units[index]}`;
};

const windowsFormat = (size) => {
  const num = Math.ceil(size / IEC_CONVERSION_FACTOR);

  return `${Intl.NumberFormat().format(num)} KB`;
};

const makeFormatBytes = (OS) => (size) => {
  switch (OS) {
    case 'Win':
      return windowsFormat(size);
    default:
      return defaultFormat(size);
  }
};

const formatBytes = makeFormatBytes(getCurrentOS());

export { formatBytes };
