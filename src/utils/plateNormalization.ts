/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function normalizePlate(plate: string | number): string {
  if (plate === null || plate === undefined) return '';
  
  let str = String(plate).trim();

  // Convert Hindi numerals to Arabic numerals
  const hindiNumerals = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  const arabicNumerals = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  
  for (let i = 0; i < 10; i++) {
    str = str.replace(hindiNumerals[i], arabicNumerals[i]);
  }

  // Normalize Arabic letters
  str = str
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');

  // Remove spaces and special characters
  str = str.replace(/[\s\-\.\_\/\\|]/g, '');

  return str.toLowerCase();
}
