/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Upload } from 'lucide-react';
import { motion } from 'motion/react';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
  progress: number;
  label: string;
}

export function FileUploader({ onFileSelect, isLoading, progress, label }: FileUploaderProps) {
  const [isDragging, setIsDragging] = React.useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => setIsDragging(false);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  return (
    <div className="w-full" dir="rtl">
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={`relative group cursor-pointer border-2 border-dashed rounded-2xl p-8 transition-all duration-300 ${
          isDragging 
            ? 'border-blue-500 bg-blue-50/50 scale-[0.99]' 
            : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50/50'
        } ${isLoading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleFileChange}
          className="absolute inset-0 opacity-0 cursor-pointer"
          disabled={isLoading}
        />
        
        <div className="flex flex-col items-center justify-center space-y-4 text-center">
          <div className={`p-4 rounded-full transition-colors ${isDragging ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-500'}`}>
            {isLoading ? (
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            ) : (
              <Upload className="w-8 h-8" />
            )}
          </div>
          
          <div className="space-y-1">
            <p className="text-lg font-medium text-slate-900">{label}</p>
            <p className="text-sm text-slate-500">
              يدعم ملفات Excel (.xlsx, .xls) أو CSV
            </p>
            <p className="text-[10px] text-slate-400 mt-2">
              الملفات الكبيرة قد تستغرق بضع ثوانٍ للمعالجة محلياً
            </p>
          </div>
        </div>

        {isLoading && progress > 0 && (
          <div className="mt-6 w-full max-w-xs mx-auto">
            <div className="flex justify-between mb-1 text-xs font-medium text-blue-600">
              <span>جاري المعالجة...</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                className="bg-blue-500 h-full rounded-full"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
