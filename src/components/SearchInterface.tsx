/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Search, FileUp } from 'lucide-react';
import { FileUploader } from './FileUploader';

interface SearchInterfaceProps {
  onManualSearch: (plates: string[]) => void;
  onFileSearch: (file: File) => void;
  isSearching: boolean;
}

export function SearchInterface({ onManualSearch, onFileSearch, isSearching }: SearchInterfaceProps) {
  const [tab, setTab] = React.useState<'manual' | 'file'>('manual');
  const [input, setInput] = React.useState('');

  const handleManualSearch = () => {
    const plates = input.split('\n').map(p => p.trim()).filter(p => p.length > 0);
    if (plates.length > 0) {
      onManualSearch(plates);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm" dir="rtl">
      <div className="flex border-b border-slate-100">
        <button
          onClick={() => setTab('manual')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 font-medium transition-colors ${
            tab === 'manual' ? 'bg-slate-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Search className="w-4 h-4" />
          إدخال يدوي
        </button>
        <button
          onClick={() => setTab('file')}
          className={`flex-1 flex items-center justify-center gap-2 py-4 font-medium transition-colors ${
            tab === 'file' ? 'bg-slate-50 text-blue-600 border-b-2 border-blue-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileUp className="w-4 h-4" />
          رفع ملف البحث
        </button>
      </div>

      <div className="p-6">
        {tab === 'manual' ? (
          <div className="space-y-4">
            <div className="text-right">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                قم بلصق أرقام اللوحات
              </label>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="أدخل لوحة واحدة في كل سطر..."
                className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none font-mono text-sm text-right"
              />
            </div>
            <button
              onClick={handleManualSearch}
              disabled={isSearching || !input.trim()}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all shadow-md"
            >
              {isSearching ? 'جاري البحث...' : 'بدء عملية المطابقة'}
            </button>
          </div>
        ) : (
          <FileUploader
            onFileSelect={onFileSearch}
            isLoading={isSearching}
            progress={0}
            label="رفع قائمة اللوحات المطلوب البحث عنها"
          />
        )}
      </div>
    </div>
  );
}
