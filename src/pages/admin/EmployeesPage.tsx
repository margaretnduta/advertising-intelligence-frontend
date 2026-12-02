import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  KeyRound,
  LayoutDashboard,
  Search,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { toUserFriendlyErrorMessage } from '../../api/client';
import { getEmployees, updateEmployeeStatus } from '../../api/employees.api';
import { AddEmployeeModal } from '../../components/modals/AddEmployeeModal';
import { ChangeEmployeePasswordModal } from '../../components/modals/ChangeEmployeePasswordModal';
import { ConfirmStatusModal } from '../../components/modals/ConfirmStatusModal';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { Pagination } from '../../components/tables/Pagination';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import type { Employee, PaginationMeta } from '../../types';
import { emitDataChange, useSyncRefresh } from '../../utils/dataSync';
import { formatNairobiDate, formatNumber, getInitials } from '../../utils/formatters';

export function EmployeesPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
  });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newlyCreatedEmployee, setNewlyCreatedEmployee] = useState<Employee | null>(null);

  const [pendingToggleEmployee, setPendingToggleEmployee] = useState<Employee | null>(null);
  const [pendingNextActive, setPendingNextActive] = useState<boolean>(true);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [passwordTargetEmployee, setPasswordTargetEmployee] = useState<Employee | null>(null);

  const requestSeqRef = useRef(0);

  const fetchEmployees = useCallback(async () => {
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getEmployees({
        search: debouncedSearch || undefined,
        status: statusFilter,
        page,
        per_page: 15,
      });
      if (requestId !== requestSeqRef.current) return;
      setEmployees(result.data);
      setMeta(result.meta);
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const syncSourceId = useSyncRefresh(
    ['employees', 'assignments', 'distribution', 'employee_queue'],
    fetchEmployees
  );

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  const openStatusConfirmation = (emp: Employee) => {
    const currentlyActive = emp.is_active ?? emp.status === 'active';
    if (currentlyActive && currentUser && emp.id === currentUser.id) {
      showToast({
        variant: 'warning',
        title: 'Action not permitted',
        description: 'You cannot deactivate your own administrator account.',
      });
      return;
    }
    setToggleError(null);
    setPendingNextActive(!currentlyActive);
    setPendingToggleEmployee(emp);
  };

  const handleConfirmToggle = async () => {
    if (!pendingToggleEmployee || toggling) return;
    if (!pendingNextActive && currentUser && pendingToggleEmployee.id === currentUser.id) {
      setToggleError('You cannot deactivate your own account.');
      return;
    }

    setToggling(true);
    setToggleError(null);

    try {
      const updated = await updateEmployeeStatus(
        pendingToggleEmployee.id,
        pendingNextActive
      );
      setEmployees((prev) =>
        prev.map((item) =>
          item.id === pendingToggleEmployee.id
            ? {
                ...item,
                ...updated,
                is_active: updated.is_active ?? pendingNextActive,
                status: pendingNextActive ? 'active' : 'inactive',
              }
            : item
        )
      );
      showToast({
        variant: 'success',
        title: `Employee ${pendingNextActive ? 'activated' : 'deactivated'}`,
        description: `${pendingToggleEmployee.name} is now ${pendingNextActive ? 'active' : 'inactive'}.`,
      });
      setPendingToggleEmployee(null);
      emitDataChange('employee_updated', syncSourceId);
      void fetchEmployees();
    } catch (err) {
      setToggleError(
        toUserFriendlyErrorMessage(
          err,
          'Unable to update employee status. Please try again.'
        )
      );
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-[20px] font-semibold text-[#17243A]">
            Employee Management
          </h2>
          <p className="text-[13.5px] text-[#718096] mt-0.5">
            Provision employee accounts with usernames, inspect pending queue capacity, and manage distribution eligibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold tracking-wide hover:bg-[#2C67D6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>ADD EMPLOYEE</span>
        </button>
      </div>

      {/* Secure Credential Handoff Notice after account creation */}
      {newlyCreatedEmployee && (
        <div className="rounded-2xl border border-[#16A36A]/25 bg-[#ECFDF5]/80 px-5 py-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#16A36A] shrink-0 mt-0.5" />
            <div>
              <p className="text-[13.5px] font-semibold text-[#17243A]">
                Employee account created for {newlyCreatedEmployee.name}
              </p>
              <p className="text-[13px] text-[#526075] mt-1">
                Username:{' '}
                <span className="font-mono font-semibold text-[#17243A]">
                  {newlyCreatedEmployee.username || '—'}
                </span>
                . Securely communicate the initial login credentials to the employee directly; passwords are not retained or displayed after submission.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setNewlyCreatedEmployee(null)}
            aria-label="Dismiss account creation notice"
            className="p-1 rounded-lg text-[#718096] hover:text-[#17243A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EAF2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, username, or email..."
              aria-label="Search employees by name, username, or email"
              className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#E5EAF2] bg-[#F4F7FF]/50 text-[13.5px] text-[#17243A] placeholder:text-[#718096] focus:outline-none focus:bg-white focus:border-[#3979EF] focus:ring-2 focus:ring-[#3979EF]/15 transition-all"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F4F7FF] rounded-xl border border-[#E5EAF2] self-start sm:self-auto">
            {(['all', 'active', 'inactive'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#17243A] shadow-xs border border-[#E5EAF2]'
                    : 'text-[#718096] hover:text-[#17243A]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} columns={7} />
        ) : error ? (
          <div className="p-5">
            <ErrorState
              error={error}
              onRetry={fetchEmployees}
            />
          </div>
        ) : employees.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No employees found"
            description={
              debouncedSearch || statusFilter !== 'all'
                ? 'No employee accounts match your current search or status filter.'
                : 'No employee accounts have been created yet. Create an employee account to get started.'
            }
            action={
              !debouncedSearch && statusFilter === 'all' ? (
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold hover:bg-[#2C67D6] transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>ADD EMPLOYEE</span>
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                    <th className="py-3 px-5">Full name</th>
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Account status</th>
                    <th className="py-3 px-4 text-right">Pending assignments</th>
                    <th className="py-3 px-4">Account creation date</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                  {employees.map((emp) => {
                    const active = emp.is_active ?? emp.status === 'active';
                    const isSelf = Boolean(currentUser && emp.id === currentUser.id);

                    return (
                      <tr
                        key={emp.id}
                        className="hover:bg-[#F4F7FF]/50 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <Link
                            to={`/admin/employees/${emp.id}`}
                            className="flex items-center gap-3 min-w-[170px] group"
                          >
                            <div className="w-8 h-8 rounded-full bg-[#EDF3FF] border border-[#E5EAF2] text-[#3979EF] text-[12px] font-semibold flex items-center justify-center shrink-0">
                              {getInitials(emp.name)}
                            </div>
                            <span className="font-medium text-[#17243A] group-hover:text-[#3979EF] transition-colors truncate">
                              {emp.name}
                            </span>
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[13px] text-[#17243A]">
                          {emp.username || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-[#526075]">
                          {emp.email || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={active ? 'active' : 'inactive'} />
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-[#17243A] tabular-nums">
                          {formatNumber(emp.pending_assignments_count ?? 0)}
                        </td>
                        <td className="py-3.5 px-4 text-[#718096] tabular-nums whitespace-nowrap">
                          {formatNairobiDate(emp.created_at)}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap xl:flex-nowrap">
                            <Link
                              to={`/admin/employees/${emp.id}/dashboard`}
                              aria-label={`View dashboard for ${emp.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#3979EF]/30 bg-[#F4F7FF] text-[11.5px] font-semibold tracking-wide text-[#3979EF] hover:bg-[#3979EF] hover:text-white transition-colors whitespace-nowrap"
                            >
                              <LayoutDashboard className="w-3.5 h-3.5" />
                              <span>VIEW DASHBOARD</span>
                            </Link>
                            <Link
                              to={`/admin/employees/${emp.id}`}
                              aria-label={`View ${emp.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[12px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#718096]" />
                              <span>View</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setPasswordTargetEmployee(emp)}
                              aria-label={`Change password for ${emp.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5EAF2] bg-white text-[11.5px] font-semibold tracking-wide text-[#17243A] hover:bg-[#F4F7FF] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-[#3979EF]" />
                              <span>CHANGE PASSWORD</span>
                            </button>
                            <button
                              type="button"
                              disabled={active && isSelf}
                              title={
                                active && isSelf
                                  ? 'You cannot deactivate your own account'
                                  : undefined
                              }
                              onClick={() => openStatusConfirmation(emp)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[12px] font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                                active
                                  ? 'border-[#DC5656]/25 bg-white text-[#DC5656] hover:bg-[#FEF2F2]'
                                  : 'border-[#16A36A]/25 bg-white text-[#16A36A] hover:bg-[#ECFDF5]'
                              }`}
                            >
                              {active ? (
                                <UserX className="w-3.5 h-3.5" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5" />
                              )}
                              <span>{active ? 'Deactivate' : 'Activate'}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </div>

      <AddEmployeeModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={(created) => {
          setAddModalOpen(false);
          setNewlyCreatedEmployee(created);
          showToast({
            variant: 'success',
            title: 'Employee account created',
            description: `Username "${created.username || created.name}" is ready. Securely share the initial credentials with the employee.`,
          });
          fetchEmployees();
          emitDataChange('employee_updated', syncSourceId);
        }}
      />

      <ConfirmStatusModal
        employee={pendingToggleEmployee}
        nextActive={pendingNextActive}
        submitting={toggling}
        error={toggleError}
        onCancel={() => {
          if (!toggling) {
            setPendingToggleEmployee(null);
            setToggleError(null);
          }
        }}
        onConfirm={handleConfirmToggle}
      />

      <ChangeEmployeePasswordModal
        employee={passwordTargetEmployee}
        onClose={() => setPasswordTargetEmployee(null)}
        onSuccess={(updatedEmployee) => {
          setPasswordTargetEmployee(null);
          showToast({
            variant: 'success',
            title: 'Employee password updated',
            description: `Password updated for ${updatedEmployee.name} (${updatedEmployee.username || updatedEmployee.email || `#${updatedEmployee.id}`}). Securely share the new credential with the employee.`,
          });
        }}
      />
    </div>
  );
}
