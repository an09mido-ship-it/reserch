/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Check, Info } from 'lucide-react';
import { motion } from 'motion/react';

interface ColumnConfirmationProps {
  headers: string[];
  detectedColumn: string | null;
  onConfirm: (column: string) => void;
}

export function ColumnConfirmation({ headers, detectedColumn, onConfirm }: ColumnConfirmationProps) {
  const [selected, setSelected] = React.useState(detectedColumn || headers[0]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm"
      dir="rtl"
    >
      <div className="flex items-start gap-4 mb-6">
        <div className="p-3 bg-blue-50 rounded-xl">
          <Info className="w-6 h-6 text-blue-600" />
        </div>
        <div className="text-right">
          <h2 className="text-xl font-bold text-slate-900">اختر عمود أرقام اللوحات</h2>
          <p className="text-slate-500 mt-1">
            لقد حددنا هذه الأعمدة في ملفك. يرجى تأكيد العمود الذي يحتوي على أرقام اللوحات.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 mb-8">
        {headers.map((header) => (
          <button
            key={header}
            onClick={() => setSelected(header)}
            className={`flex items-center justify-between p-4 rounded-xl border-2 text-right transition-all ${
              selected === header
                ? 'border-blue-500 bg-blue-50 text-blue-700 font-semibold'
                : 'border-slate-100 hover:border-slate-200 text-slate-600'
            }`}
          >
            <span className="truncate ml-2">{header}</span>
            {selected === header && <Check className="w-4 h-4 shrink-0" />}
          </button>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => onConfirm(selected)}
          className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-lg shadow-blue-200"
        >
          تأكيد وبناء الفهرس
        </button>
      </div>
    </motion.div>
  );
}
