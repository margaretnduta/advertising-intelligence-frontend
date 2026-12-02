import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  AtSign,
  Calendar,
  ClipboardCheck,
  KeyRound,
  LayoutDashboard,
  Mail,
  Shield,
  UserCheck,
  UserX,
} from 'lucide-react';
import { ApiError, toUserFriendlyErrorMessage } from '../../api/client';
import {
  getAdminEmployeeWorkQueue,
  getAllEmployees,
  getEmployeeById,
  updateEmployeeStatus,
} from '../../api/employees.api';
import { ChangeEmployeePasswordModal } from '../../components/modals/ChangeEmployeePasswordModal';
import { ConfirmStatusModal } from '../../components/modals/ConfirmStatusModal';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/shared/StatePanels';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { AdminEmployeeQueueItem, Employee } from '../../types';
import { emitDataChange, useSyncRefresh } from '../../utils/dataSync';
import {
  formatAmount,
  formatNairobiDate,
  formatNairobiDateTime,
  formatNumber,
  getInitials,
} from '../../utils/formatters';

export function EmployeeDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [assignments, setAssignments] = useState<AdminEmployeeQueueItem[]>([]);
  const [assignmentsTotal, setAssignmentsTotal] = useState<number | null>(null);
  const [assignmentsError, setAssignmentsError] = useState<unknown>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const requestSeqRef = useRef(0);

  const loadEmployeeDetails = useCallback(async () => {
    if (!id) return;
    const requestId = ++requestSeqRef.current;
    setLoading(true);
    setError(null);
    setAssignmentsError(null);

    try {
      let resolvedEmployee: Employee | null = null;
      try {
        resolvedEmployee = await getEmployeeById(id);
      } catch (singleErr) {
        if (singleErr instanceof ApiError && singleErr.isIntegrationPending) {
          const allEmployees = await getAllEmployees();
          resolvedEmployee =
            allEmployees.find((item) => String(item.id) === String(id)) || null;
          if (!resolvedEmployee) {
            throw new ApiError(`Employee #${id} was not found.`, { status: 404 });
          }
        } else {
          throw singleErr;
        }
      }

      if (requestId !== requestSeqRef.current) return;
      setEmployee(resolvedEmployee);

      try {
        const workQueueRes = await getAdminEmployeeWorkQueue(id, {
          per_page: 20,
        });
        if (requestId !== requestSeqRef.current) return;
        setAssignments(workQueueRes.data);
        setAssignmentsTotal(workQueueRes.meta.total ?? workQueueRes.data.length);
      } catch (assignErr) {
        if (requestId !== requestSeqRef.current) return;
        setAssignments([]);
        setAssignmentsTotal(null);
        setAssignmentsError(assignErr);
      }
    } catch (err) {
      if (requestId !== requestSeqRef.current) return;
      setError(err);
    } finally {
      if (requestId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    loadEmployeeDetails();
  }, [loadEmployeeDetails]);

  useSyncRefresh(
    ['employees', 'assignments', 'employee_queue', 'employee_archive', 'distribution'],
    loadEmployeeDetails
  );

  const isActive = employee
    ? employee.is_active ?? employee.status === 'active'
    : false;
  const isSelf = Boolean(currentUser && employee && employee.id === currentUser.id);

  const handleConfirmToggle = async () => {
    if (!employee || toggling) return;
    if (isActive && isSelf) {
      setToggleError('You cannot deactivate your own account.');
      return;
    }

    const nextActive = !isActive;
    setToggling(true);
    setToggleError(null);

    try {
      const updated = await updateEmployeeStatus(employee.id, nextActive);
      setEmployee((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              is_active: updated.is_active ?? nextActive,
              status: nextActive ? 'active' : 'inactive',
            }
          : null
      );
      showToast({
        variant: 'success',
        title: `Employee ${nextActive ? 'activated' : 'deactivated'}`,
        description: `${employee.name} is now ${nextActive ? 'active' : 'inactive'}.`,
      });
      setConfirmModalOpen(false);
      emitDataChange('employee_updated');
    } catch (err) {
      setToggleError(
        toUserFriendlyErrorMessage(
          err,
          'Unable to update employee account status. Please try again.'
        )
      );
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/employees"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-medium text-[#17243A] hover:bg-[#F4F7FF] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Employees</span>
          </Link>
        </div>

        {employee && (
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <Link
              to={`/admin/employees/${employee.id}/dashboard`}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#3979EF] text-white text-[13px] font-semibold tracking-wide hover:bg-[#2C67D6] transition-colors whitespace-nowrap"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>VIEW DASHBOARD</span>
            </Link>

            <button
              type="button"
              onClick={() => setPasswordModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#E5EAF2] bg-white text-[13px] font-semibold tracking-wide text-[#17243A] hover:bg-[#F4F7FF] transition-colors whitespace-nowrap cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#3979EF]" />
              <span>CHANGE PASSWORD</span>
            </button>

            <button
              type="button"
              disabled={isActive && isSelf}
              title={
                isActive && isSelf
                  ? 'You cannot deactivate your own account'
                  : undefined
              }
              onClick={() => {
                setToggleError(null);
                setConfirmModalOpen(true);
              }}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-[13px] font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-[#DC5656]/25 bg-white text-[#DC5656] hover:bg-[#FEF2F2]'
                  : 'border-[#16A36A]/25 bg-white text-[#16A36A] hover:bg-[#ECFDF5]'
              }`}
            >
              {isActive ? (
                <>
                  <UserX className="w-4 h-4" />
                  <span>Deactivate Employee</span>
                </>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Activate Employee</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-[#E5EAF2] p-6">
          <TableSkeleton rows={5} columns={3} />
        </div>
      ) : Boolean(error) ? (
        <ErrorState
          error={error}
          onRetry={loadEmployeeDetails}
        />
      ) : !employee ? (
        <EmptyState
          title="Employee not found"
          description="The requested employee profile could not be located."
        />
      ) : (
        <>
          <section className="bg-white rounded-2xl border border-[#E5EAF2] p-6 shadow-[0_2px_10px_rgba(23,36,58,0.03)]">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-[#E5EAF2]">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-14 h-14 rounded-full bg-[#3979EF] text-white font-display text-[18px] font-semibold flex items-center justify-center shrink-0">
                  {getInitials(employee.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-[21px] font-semibold text-[#17243A] truncate">
                      {employee.name}
                    </h2>
                    <StatusBadge status={isActive ? 'active' : 'inactive'} />
                  </div>
                  <p className="font-mono text-[13px] text-[#718096] mt-0.5 truncate">
                    {employee.username || employee.email || `Employee #${employee.id}`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  to={`/admin/employees/${employee.id}/dashboard`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#3979EF]/30 bg-[#F4F7FF] text-[#3979EF] text-[12.5px] font-semibold tracking-wide hover:bg-[#3979EF] hover:text-white transition-colors whitespace-nowrap"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>VIEW DASHBOARD</span>
                </Link>

                <div className="bg-[#F4F7FF] rounded-xl border border-[#E5EAF2] px-5 py-3 shrink-0">
                  <span className="block text-[11.5px] font-medium text-[#718096]">
                    Pending Workload
                  </span>
                  <span className="font-display text-[24px] font-semibold text-[#17243A] tabular-nums">
                    {formatNumber(
                      employee.pending_assignments_count ??
                        assignmentsTotal ??
                        assignments.length
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 pt-5 text-[13.5px]">
              <div className="flex items-start gap-3">
                <AtSign className="w-4 h-4 text-[#3979EF] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[12px] text-[#718096]">Username</span>
                  <span className="font-mono font-medium text-[#17243A] break-all">
                    {employee.username || '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#3979EF] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <span className="block text-[12px] text-[#718096]">Email Address</span>
                  <span className="font-medium text-[#17243A] break-all">
                    {employee.email || 'Not provided'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Shield className="w-4 h-4 text-[#3979EF] mt-0.5 shrink-0" />
                <div>
                  <span className="block text-[12px] text-[#718096]">Account Role</span>
                  <span className="font-medium text-[#17243A] capitalize">
                    {employee.role || 'Employee'}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-[#3979EF] mt-0.5 shrink-0" />
                <div>
                  <span className="block text-[12px] text-[#718096]">Date Created</span>
                  <span className="font-medium text-[#17243A] tabular-nums">
                    {formatNairobiDate(employee.created_at)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ClipboardCheck className="w-4 h-4 text-[#3979EF] mt-0.5 shrink-0" />
                <div>
                  <span className="block text-[12px] text-[#718096]">Distribution</span>
                  <span className="font-medium text-[#17243A]">
                    {isActive ? 'Eligible for allocation' : 'Paused (Inactive)'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E5EAF2] shadow-[0_2px_10px_rgba(23,36,58,0.03)] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5EAF2] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[#17243A]">
                  Assignment Information
                </h3>
                <p className="text-[12.5px] text-[#718096] mt-0.5">
                  Current assigned intelligence records held by this employee
                </p>
              </div>
              <Link
                to={`/admin/employees/${employee.id}/work-queue`}
                className="text-[13px] font-medium text-[#3979EF] hover:text-[#2C67D6] whitespace-nowrap"
              >
                Open Work Queue
              </Link>
            </div>

            {Boolean(assignmentsError) ? (
              <div className="p-5">
                <ErrorState error={assignmentsError} onRetry={loadEmployeeDetails} />
              </div>
            ) : assignments.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="w-5 h-5" />}
                title="No pending assignments"
                description="This employee currently has no pending records assigned."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5EAF2] bg-[#F4F7FF]/60 text-[12px] font-semibold text-[#718096]">
                      <th className="py-3 px-5">Record</th>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Assigned At (EAT)</th>
                      <th className="py-3 px-5">Call / Queue Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF2] text-[13.5px]">
                    {assignments.map((item) => {
                      const statusValue =
                        item.call_outcome || item.call_status || 'pending';
                      return (
                        <tr
                          key={item.assignment_id}
                          className="hover:bg-[#F4F7FF]/50 transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-[#17243A]">
                              {item.name || `Record #${item.record_id}`}
                            </p>
                            {item.phone && (
                              <p className="font-mono text-[12px] text-[#718096] tabular-nums">
                                {item.phone}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[12.5px] text-[#526075] tabular-nums">
                            {item.ref_no || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-medium text-[#17243A] tabular-nums">
                            {formatAmount(item.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-[#526075] tabular-nums whitespace-nowrap">
                            {formatNairobiDateTime(item.assigned_at || item.work_date)}
                          </td>
                          <td className="py-3.5 px-5">
                            <StatusBadge status={statusValue} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmStatusModal
        employee={confirmModalOpen ? employee : null}
        nextActive={!isActive}
        submitting={toggling}
        error={toggleError}
        onCancel={() => {
          if (!toggling) {
            setConfirmModalOpen(false);
            setToggleError(null);
          }
        }}
        onConfirm={handleConfirmToggle}
      />

      <ChangeEmployeePasswordModal
        employee={passwordModalOpen ? employee : null}
        onClose={() => setPasswordModalOpen(false)}
        onSuccess={(updatedEmployee) => {
          setPasswordModalOpen(false);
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
