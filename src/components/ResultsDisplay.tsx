/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, Download, RefreshCcw, Database, Search } from 'lucide-react';
import { type SearchResult } from '../types';
import { exportToExcel } from '../utils/excelExport';

interface ResultsDisplayProps {
  results: SearchResult[];
  onReset: () => void;
}

// Columns to show in the UI as requested by user
const DISPLAY_COLUMNS = [
  { key: 'اللوحة', label: 'اللوحة' },
  { key: 'النوع', label: 'النوع' },
  { key: 'الملاحظة', label: 'الملاحظة' },
  { key: 'الشارع', label: 'الشارع' },
  { key: 'الحي', label: 'الحي' },
  { key: 'التاريخ', label: 'التاريخ' },
  { key: 'اسم المندوب', label: 'اسم المندوب' }
];

export function ResultsDisplay({ results, onReset }: ResultsDisplayProps) {
  // Hide non-found plates as requested
  const found = results.filter(r => r.found);

  const handleExport = () => {
    const foundData = found.map(r => {
      if (!r.data) return {};
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { normalized_plate, ...rest } = r.data;
      return rest;
    });
    exportToExcel(foundData, []); // Don't export not found
  };

  // Function to find data by Arabic or English key
  const getValue = (data: any, colLabel: string) => {
    if (!data) return '-';
    
    // Direct match
    if (data[colLabel] !== undefined) return String(data[colLabel]);

    // Common synonyms/translations
    const synonyms: Record<string, string[]> = {
      'اللوحة': ['plate', 'plate number', 'رقم اللوحة', 'اللوحه'],
      'النوع': ['type', 'car type', 'نوع السيارة', 'النوع'],
      'الملاحظة': ['notes', 'note', 'ملاحظات', 'الملاحظه', 'ملاحظه'],
      'الشارع': ['street', 'street name', 'اسم الشارع', 'الشارع'],
      'الحي': ['district', 'area', 'حي', 'الحي'],
      'التاريخ': ['date', 'search date', 'تاريخ', 'التاريخ'],
      'اسم المندوب': ['rep', 'representative', 'name', 'اسم المندوب', 'مندوب']
    };

    const possibleKeys = synonyms[colLabel] || [];
    for (const key of possibleKeys) {
      if (data[key] !== undefined) return String(data[key]);
      // Case insensitive check
      const foundKey = Object.keys(data).find(k => k.toLowerCase() === key.toLowerCase());
      if (foundKey) return String(data[foundKey]);
    }

    return '-';
  };

  return (
    <div className="space-y-6" dir="rtl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-2xl flex items-center justify-between">
          <div className="text-right">
            <div className="flex items-center gap-3 text-emerald-600 mb-2">
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-semibold text-lg">تم العثور على السيارات</span>
            </div>
            <p className="text-4xl font-bold text-emerald-700">{found.length}</p>
          </div>
          <div className="p-4 bg-white/50 rounded-xl border border-emerald-200">
            <Database className="w-8 h-8 text-emerald-500 opacity-50" />
          </div>
        </div>
        
        <div className="flex flex-col gap-2">
          <button
            onClick={handleExport}
            className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all h-14"
          >
            <Download className="w-5 h-5" />
            تصدير النتائج (Excel)
          </button>
          <button
            onClick={onReset}
            className="flex-1 flex items-center justify-center gap-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl transition-all h-14"
          >
            <RefreshCcw className="w-5 h-5" />
            بحث جديد
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 text-right">
          <h3 className="font-bold text-slate-800 text-lg">بيانات السيارات المطابقة</h3>
        </div>

        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-right border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
              <tr>
                {DISPLAY_COLUMNS.map(col => (
                  <th key={col.key} className="px-6 py-4 text-sm font-bold text-slate-600 tracking-wider text-right">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {found.map((item, idx) => (
                <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                  {DISPLAY_COLUMNS.map(col => (
                    <td key={col.key} className="px-6 py-4 text-sm text-slate-700 font-medium">
                      {getValue(item.data, col.label)}
                    </td>
                  ))}
                </tr>
              ))}
              {found.length === 0 && (
                <tr>
                  <td colSpan={DISPLAY_COLUMNS.length} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-4 text-slate-400">
                      <Search className="w-12 h-12 opacity-20" />
                      <p className="text-lg">لم يتم العثور على أي نتائج مطابقة</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
