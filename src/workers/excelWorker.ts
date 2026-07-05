/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { normalizePlate } from '../utils/plateNormalization';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

self.onmessage = async (e: MessageEvent) => {
  const { file, type } = e.data;
  self.postMessage({ type: 'PROGRESS', payload: 0 });

  try {
    let data: any[] = [];
    let headers: string[] = [];

    if (type === 'xlsx' || type === 'xls') {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
      
      if (data.length > 0) {
        headers = Object.keys(data[0]);
      }
    } else if (type === 'csv') {
      const text = await file.text();
      const results = Papa.parse(text, { header: true, skipEmptyLines: true });
      data = results.data;
      headers = results.meta.fields || [];
    }

    self.postMessage({ type: 'SUCCESS', payload: { data, headers } });
  } catch (error) {
    self.postMessage({ type: 'ERROR', payload: error.message });
  }
};
