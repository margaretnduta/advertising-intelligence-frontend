import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Settings, UserCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/formatters';

interface TopBarProps {
  title: string;
  breadcrumb: string;
  onOpenMobileMenu: () => void;
  employeeAccountPath?: string;
}

export function TopBar({
  title,
  breadcrumb,
  onOpenMobileMenu,
  employeeAccountPath,
}: TopBarProps) {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate('/login', { replace: true });
  };

  const isEmployeeShell = Boolean(employeeAccountPath);
  const settingsPath = isEmployeeShell
    ? employeeAccountPath!
    : isAdmin
      ? '/admin/settings/distribution'
      : '/employee/account';
  const settingsLabel = isEmployeeShell
    ? 'My Account'
    : isAdmin
      ? 'Distribution Settings'
      : 'My Account';
  const accountPath = isEmployeeShell
    ? employeeAccountPath!
    : isAdmin
      ? '/admin/account'
      : '/employee/account';
  const accountLabel = isEmployeeShell
    ? 'My Account'
    : isAdmin
      ? 'Account'
      : 'My Account';

  return (
    <header className="sticky top-0 z-30 bg-header-wash backdrop-blur-md border-b border-[#E5EAF2] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="md:hidden p-2 -ml-1 rounded-xl text-[#17243A] bg-white/80 border border-[#E5EAF2] hover:bg-white transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] font-medium text-[#718096] leading-none mb-1 truncate">
            {breadcrumb}
          </p>
          <h1 className="font-display text-[19px] sm:text-[21px] font-semibold text-[#17243A] leading-tight truncate">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <Link
          to={settingsPath}
          title={settingsLabel}
          aria-label={settingsLabel}
          className="w-9 h-9 rounded-full bg-white border border-[#E5EAF2] text-[#526075] hover:text-[#17243A] hover:border-[#CFD9EA] flex items-center justify-center transition-colors"
        >
          <Settings className="w-4 h-4" />
        </Link>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white border border-[#E5EAF2] hover:border-[#CFD9EA] transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-[#3979EF] text-white text-[12px] font-semibold flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </div>
            <span className="hidden sm:inline text-[13px] font-medium text-[#17243A] max-w-[140px] truncate">
              {user?.name || 'User'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#718096]" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_10px_30px_rgba(23,36,58,0.1)] py-2 z-40"
            >
              <div className="px-4 py-2.5 border-b border-[#E5EAF2]">
                <p className="text-[13.5px] font-semibold text-[#17243A] truncate">
                  {user?.name}
                </p>
                <p className="text-[12px] text-[#718096] truncate">
                  {user?.username || user?.email || '—'}
                </p>
                <p className="text-[11px] font-medium text-[#3979EF] mt-1 capitalize">
                  {isAdmin ? 'Administrator' : 'Employee'}
                </p>
              </div>

              <div className="py-1">
                <Link
                  to={accountPath}
                  onClick={() => setMenuOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 px-4 py-2 text-[13px] text-[#17243A] hover:bg-[#F4F7FF] transition-colors"
                >
                  <UserCircle className="w-4 h-4 text-[#718096]" />
                  <span>{accountLabel}</span>
                </Link>
                {isAdmin && !isEmployeeShell && (
                  <Link
                    to="/admin/settings/distribution"
                    onClick={() => setMenuOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 px-4 py-2 text-[13px] text-[#17243A] hover:bg-[#F4F7FF] transition-colors"
                  >
                    <Settings className="w-4 h-4 text-[#718096]" />
                    <span>Distribution Settings</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  role="menuitem"
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-[13px] text-[#DC5656] hover:bg-[#FEF2F2] transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
