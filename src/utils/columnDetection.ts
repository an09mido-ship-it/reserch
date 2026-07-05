/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const PLATE_KEYWORDS = [
  'رقم اللوحة',
  'اللوحة',
  'plate',
  'license',
  'vrm',
  'رقم السياره',
  'رقم المركبة',
  'لوحة رقم',
  'plate number',
  'registration',
];

export function detectPlateColumn(headers: string[]): string | null {
  for (const header of headers) {
    const lowerHeader = header.toLowerCase();
    if (PLATE_KEYWORDS.some(keyword => lowerHeader.includes(keyword.toLowerCase()))) {
      return header;
    }
  }
  return null;
}
