import React from 'react';

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className = '' }: BrandLogoProps) {
  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        className="w-9 h-9 rounded-xl bg-[#17243A] text-white flex items-center justify-center shrink-0 shadow-xs"
        aria-hidden="true"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="12" cy="5.5" r="2.25" fill="#FFFFFF" />
          <circle cx="6" cy="16.5" r="2.25" fill="#7FB0FF" />
          <circle cx="18" cy="16.5" r="2.25" fill="#FFFFFF" />
          <path
            d="M10.8 7.4L7.2 14.6M13.2 7.4L16.8 14.6M8.3 16.5H15.7"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="12" cy="13" r="1.5" fill="#3979EF" />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <span className="block font-display text-[15px] font-semibold tracking-tight text-[#17243A] leading-tight whitespace-nowrap truncate">
            Advertising Intelligence
          </span>
        </div>
      )}
    </div>
  );
}
