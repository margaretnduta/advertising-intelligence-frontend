import React, { useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { Employee } from '../../types';
import { ADMIN_NAV_ITEMS, EMPLOYEE_NAV_ITEMS } from '../../utils/navigation';
import { ErrorState, TableSkeleton } from '../shared/StatePanels';
import { Sidebar } from '../sidebar/Sidebar';
import { TopBar } from '../header/TopBar';

export interface AppShellEmployeeScope {
  employeeId: string;
  employee: Employee | null;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  outletContext?: unknown;
}

interface AppShellProps {
  employeeScope?: AppShellEmployeeScope;
}

export function AppShell({ employeeScope }: AppShellProps) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = useMemo(() => {
    if (employeeScope) {
      return EMPLOYEE_NAV_ITEMS.map((item) => ({
        ...item,
        path: item.path.replace(
          /^\/employee\//,
          `/admin/employees/${employeeScope.employeeId}/`
        ),
      }));
    }

    return isAdmin ? ADMIN_NAV_ITEMS : EMPLOYEE_NAV_ITEMS;
  }, [employeeScope, isAdmin]);

  const activeMeta = useMemo(() => {
    if (!employeeScope) {
      if (isAdmin && /^\/admin\/employees\/[^/]+\/dashboard/.test(location.pathname)) {
        return {
          label: 'Employee Dashboard',
          breadcrumb: 'Operations / Employees / Dashboard',
        };
      }

      if (isAdmin && /^\/admin\/employees\/[^/]+/.test(location.pathname)) {
        return {
          label: 'Employee Details',
          breadcrumb: 'Operations / Employees / Details',
        };
      }
    }

    const matched = navItems.find((item) =>
      location.pathname.startsWith(item.path)
    );
    return (
      matched || {
        label: navItems[0]?.label || 'Dashboard',
        breadcrumb: navItems[0]?.breadcrumb || 'Advertising Intelligence',
      }
    );
  }, [employeeScope, isAdmin, navItems, location.pathname]);

  const employeeAccountPath = employeeScope
    ? `/admin/employees/${employeeScope.employeeId}/account`
    : undefined;

  return (
    <div className="min-h-screen bg-[#EDF3FF] text-[#17243A] flex">
      <Sidebar
        items={navItems}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          title={activeMeta.label}
          breadcrumb={activeMeta.breadcrumb}
          onOpenMobileMenu={() => setMobileOpen(true)}
          employeeAccountPath={employeeAccountPath}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {employeeScope && (
            <div
              role="region"
              aria-label="Administrator viewing indicator"
              className="mb-6 rounded-xl border border-[#3979EF]/25 bg-white px-4 py-2.5 shadow-[0_2px_8px_rgba(23,36,58,0.03)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#3979EF]/10 text-[#3979EF] text-[12px] font-semibold tracking-wide uppercase">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    ADMINISTRATOR VIEWING:{' '}
                    {employeeScope.employee?.name ||
                      (employeeScope.loading
                        ? 'Loading...'
                        : `Employee #${employeeScope.employeeId}`)}
                  </span>
                </span>
              </div>

              <Link
                to="/admin/employees"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-[#F4F7FF] text-[12.5px] font-semibold text-[#17243A] hover:bg-[#EDF3FF] transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Employees</span>
              </Link>
            </div>
          )}

          {employeeScope?.loading ? (
            <div className="bg-white rounded-2xl border border-[#E5EAF2] p-6">
              <TableSkeleton rows={4} columns={4} />
            </div>
          ) : employeeScope?.error ? (
            <ErrorState
              error={employeeScope.error}
              onRetry={employeeScope.onRetry}
            />
          ) : (
            <Outlet context={employeeScope?.outletContext} />
          )}
        </main>
      </div>
    </div>
  );
}
