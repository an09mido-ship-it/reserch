/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from 'xlsx';

export function exportToExcel(found: any[], notFound: string[], fileName: string = 'reconciliation_results.xlsx') {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Found
  if (found.length > 0) {
    const wsFound = XLSX.utils.json_to_sheet(found);
    XLSX.utils.book_append_sheet(wb, wsFound, 'Found');
  }

  // Sheet 2: Not Found
  if (notFound.length > 0) {
    const wsNotFound = XLSX.utils.json_to_sheet(notFound.map(p => ({ 'Plate Number': p })));
    XLSX.utils.book_append_sheet(wb, wsNotFound, 'Not Found');
  }

  XLSX.writeFile(wb, fileName);
}
