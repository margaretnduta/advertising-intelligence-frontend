import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../types';

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  const { current_page, last_page, total, from, to } = meta;

  if (total === 0) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-[#E5EAF2] bg-white rounded-b-2xl">
      <p className="text-[12.5px] text-[#718096] tabular-nums">
        Showing{' '}
        <span className="font-medium text-[#17243A]">{from ?? 1}</span> to{' '}
        <span className="font-medium text-[#17243A]">{to ?? total}</span> of{' '}
        <span className="font-medium text-[#17243A]">{total}</span> entries
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={current_page <= 1}
          onClick={() => onPageChange(current_page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <span className="px-2.5 text-[12.5px] font-medium text-[#718096] tabular-nums">
          Page {current_page} of {Math.max(1, last_page)}
        </span>

        <button
          type="button"
          disabled={current_page >= last_page}
          onClick={() => onPageChange(current_page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12.5px] font-medium text-[#17243A] hover:bg-[#F4F7FF] disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
