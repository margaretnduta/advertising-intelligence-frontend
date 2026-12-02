import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FolderOpen,
  Loader2,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  formatFileSize,
  validateSports369CsvFile,
} from '../../api/sports369Import.api';
import type { Sports369ImportSummary } from '../../types';
import { formatNumber } from '../../utils/formatters';

interface Sports369CsvUploadCardProps {
  uploading: boolean;
  uploadProgress: number | null;
  uploadError: string | null;
  uploadSuccessMessage: string | null;
  importSummary: Sports369ImportSummary | null;
  lastImportedFileName: string | null;
  onUpload: (file: File) => Promise<void>;
  onClearFeedback: () => void;
}

export function Sports369CsvUploadCard({
  uploading,
  uploadProgress,
  uploadError,
  uploadSuccessMessage,
  importSummary,
  lastImportedFileName,
  onUpload,
  onClearFeedback,
}: Sports369CsvUploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileValidationError, setFileValidationError] = useState<string | null>(null);

  const handleSelectFile = (file: File | null) => {
    onClearFeedback();
    if (!file) {
      setSelectedFile(null);
      setFileValidationError(null);
      return;
    }

    const validation = validateSports369CsvFile(file);
    if (!validation.valid) {
      setSelectedFile(null);
      setFileValidationError(validation.error || 'Invalid CSV file selected.');
      return;
    }

    setFileValidationError(null);
    setSelectedFile(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    handleSelectFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!uploading) {
      setDragActive(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploading) return;

    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleSelectFile(dropped);
  };

  const handleRemoveFile = () => {
    if (uploading) return;
    setSelectedFile(null);
    setFileValidationError(null);
    onClearFeedback();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleTriggerBrowse = () => {
    if (uploading) return;
    fileInputRef.current?.click();
  };

  const handleSubmitImport = async () => {
    if (!selectedFile || uploading) return;
    const validation = validateSports369CsvFile(selectedFile);
    if (!validation.valid) {
      setFileValidationError(validation.error || 'Invalid CSV file selected.');
      return;
    }
    await onUpload(selectedFile);
  };

  const combinedError = fileValidationError || uploadError;

  const summaryItems = importSummary
    ? [
        {
          label: 'Rows received',
          description: 'Total CSV rows processed',
          value: importSummary.rows_received,
          tone: 'text-[#17243A]',
        },
        {
          label: 'Imported',
          description: 'Successfully imported records',
          value: importSummary.imported,
          tone: 'text-[#3979EF]',
        },
        {
          label: 'Duplicates',
          description: 'Existing records skipped',
          value: importSummary.duplicates,
          tone: 'text-[#B45309]',
        },
        {
          label: 'Invalid',
          description: 'Rejected due to invalid data',
          value: importSummary.invalid,
          tone: 'text-[#DC5656]',
        },
        {
          label: 'Ready',
          description: 'Eligible for distribution',
          value: importSummary.ready,
          tone: 'text-[#16A36A]',
        },
      ]
    : null;

  return (
    <section className="bg-white rounded-2xl border border-[#E5EAF2] p-5 sm:p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-[16px] font-semibold text-[#17243A]">
            Upload Sports369 CSV Batch
          </h3>
          <p className="text-[13px] text-[#718096] mt-0.5">
            Each uploaded CSV creates a standalone import batch. Importing validates and stores records without starting distribution.
          </p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv,application/csv"
        onChange={handleInputChange}
        disabled={uploading}
        className="sr-only"
        aria-label="Select Sports369 CSV file"
      />

      {/* Drag & Drop Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
          dragActive
            ? 'border-[#3979EF] bg-[#EDF3FF]/70'
            : 'border-[#CFD9EA] bg-[#F4F7FF]/55 hover:border-[#3979EF]/60'
        } ${uploading ? 'opacity-70 pointer-events-none' : ''}`}
      >
        <div className="w-11 h-11 rounded-2xl bg-white border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center mx-auto mb-3.5 shadow-xs">
          <UploadCloud className="w-5 h-5" />
        </div>

        <p className="text-[14px] font-medium text-[#17243A]">
          Drag and drop your Sports369 CSV file here
        </p>
        <p className="text-[12.5px] text-[#718096] mt-1">
          Supports standard <span className="font-mono text-[#17243A]">.csv</span> files up to 25 MB
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleTriggerBrowse}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-4 h-4 text-[#3979EF]" />
            <span>{selectedFile ? 'Replace File' : 'Browse Files'}</span>
          </button>
        </div>
      </div>

      {/* Selected File Row */}
      {selectedFile && (
        <div className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/60 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white border border-[#E5EAF2] text-[#3979EF] flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#17243A] truncate">
                {selectedFile.name}
              </p>
              <p className="text-[12px] text-[#718096] tabular-nums">
                {formatFileSize(selectedFile.size)} · CSV ready for import
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTriggerBrowse}
              disabled={uploading}
              className="px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={handleRemoveFile}
              disabled={uploading}
              aria-label="Remove selected file"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#DC5656] hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
            <button
              type="button"
              onClick={handleSubmitImport}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UploadCloud className="w-4 h-4" />
              )}
              <span>{uploading ? 'Importing...' : 'Upload and Import'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Upload Progress State */}
      {uploading && (
        <div className="rounded-xl border border-[#3979EF]/25 bg-[#F4F7FF] p-4 space-y-2">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-medium text-[#17243A]">
              Uploading and validating CSV batch...
            </span>
            <span className="font-mono font-semibold text-[#3979EF] tabular-nums">
              {uploadProgress !== null ? `${Math.round(uploadProgress)}%` : 'Processing'}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white border border-[#E5EAF2] overflow-hidden">
            <div
              className="h-full bg-[#3979EF] transition-all duration-200"
              style={{
                width: `${uploadProgress !== null ? Math.max(8, Math.min(100, uploadProgress)) : 35}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Validation or Import Failure Feedback */}
      {combinedError && (
        <div
          role="alert"
          className="rounded-xl border border-[#DC5656]/25 bg-[#FEF2F2] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#B91C1C]"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{combinedError}</span>
        </div>
      )}

      {/* Import Success Feedback */}
      {uploadSuccessMessage && !combinedError && (
        <div
          role="status"
          className="rounded-xl border border-[#16A36A]/25 bg-[#ECFDF5] px-4 py-3 flex items-start gap-2.5 text-[13px] text-[#15803D]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{uploadSuccessMessage}</span>
        </div>
      )}

      {/* Import Summary (Rendered strictly from backend response) */}
      {summaryItems && (
        <div className="pt-2 border-t border-[#E5EAF2] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-[14px] font-semibold text-[#17243A]">
              Latest Import Summary
            </h4>
            {lastImportedFileName && (
              <span className="text-[12px] text-[#718096]">
                Batch file: <span className="font-medium text-[#17243A]">{lastImportedFileName}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {summaryItems.map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/60 p-3.5"
              >
                <span className="block text-[12px] font-medium text-[#718096]">
                  {metric.label}
                </span>
                <span
                  className={`block font-display text-[22px] font-semibold tabular-nums mt-1 ${metric.tone}`}
                >
                  {formatNumber(metric.value)}
                </span>
                <span className="block text-[11px] text-[#718096] mt-0.5">
                  {metric.description}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
