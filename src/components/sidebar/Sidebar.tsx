import React, { useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { NavItem } from '../../utils/navigation';
import { BrandLogo } from '../layout/BrandLogo';

interface SidebarProps {
  items: NavItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  items,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [navSearch, setNavSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.label.toLowerCase().includes(q));
  }, [items, navSearch]);

  const mainItems = filteredItems.filter((item) => item.section === 'main');
  const settingsItems = filteredItems.filter((item) => item.section === 'settings');

  const renderNavContent = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full bg-sidebar-wash border-r border-[#E5EAF2]">
        {/* Brand Row */}
        <div
          className={`flex items-center ${
            isCompact ? 'justify-center px-3' : 'justify-between px-5'
          } h-16 shrink-0`}
        >
          <BrandLogo collapsed={isCompact} />
          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-white/70 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            !isCompact && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="hidden lg:inline-flex p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-white/80 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {/* Expand button when collapsed */}
        {isCompact && !isMobile && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              className="p-1.5 rounded-lg text-[#718096] hover:text-[#17243A] hover:bg-white/80 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Search */}
        {!isCompact && (
          <div className="px-4 pt-1 pb-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Search menu..."
                aria-label="Search navigation"
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-white/90 border border-[#E5EAF2] text-[13px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 transition-all"
              />
            </div>
          </div>
        )}

        {/* Scrollable Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="flex-1 overflow-y-auto px-3 space-y-6 pb-4"
        >
          {mainItems.length > 0 && (
            <div>
              {!isCompact && (
                <p className="px-2.5 mb-2 text-[11px] font-medium tracking-wider uppercase text-[#718096]">
                  Menu
                </p>
              )}
              <ul className="space-y-1">
                {mainItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={() => {
                          if (isMobile) onCloseMobile();
                        }}
                        title={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl text-[13.5px] transition-all duration-150 ${
                            isCompact ? 'justify-center p-2.5' : 'px-3 py-2.5'
                          } ${
                            isActive
                              ? 'bg-white text-[#17243A] font-semibold shadow-[0_2px_8px_rgba(23,36,58,0.05)] border border-[#E5EAF2]'
                              : 'text-[#526075] hover:text-[#17243A] hover:bg-white/60 border border-transparent'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`w-[18px] h-[18px] shrink-0 ${
                                isActive ? 'text-[#3979EF]' : 'text-[#718096]'
                              }`}
                            />
                            {!isCompact && (
                              <span className="truncate whitespace-nowrap">{item.label}</span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {settingsItems.length > 0 && (
            <div className="pt-2 border-t border-[#E5EAF2]/80">
              {!isCompact && (
                <p className="px-2.5 mb-2 text-[11px] font-medium tracking-wider uppercase text-[#718096]">
                  Settings
                </p>
              )}
              <ul className="space-y-1">
                {settingsItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={() => {
                          if (isMobile) onCloseMobile();
                        }}
                        title={isCompact ? item.label : undefined}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl text-[13.5px] transition-all duration-150 ${
                            isCompact ? 'justify-center p-2.5' : 'px-3 py-2.5'
                          } ${
                            isActive
                              ? 'bg-white text-[#17243A] font-semibold shadow-[0_2px_8px_rgba(23,36,58,0.05)] border border-[#E5EAF2]'
                              : 'text-[#526075] hover:text-[#17243A] hover:bg-white/60 border border-transparent'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`w-[18px] h-[18px] shrink-0 ${
                                isActive ? 'text-[#3979EF]' : 'text-[#718096]'
                              }`}
                            />
                            {!isCompact && (
                              <span className="truncate whitespace-nowrap">{item.label}</span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {filteredItems.length === 0 && !isCompact && (
            <p className="px-3 py-4 text-xs text-[#718096] text-center">
              No navigation items match "{navSearch}".
            </p>
          )}
        </nav>
      </div>
    );
  };

  return (
    <>
      {/* Desktop & Tablet Fixed Sidebar */}
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#17243A]/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 shadow-xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
