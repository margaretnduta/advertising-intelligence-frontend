import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { getAllEmployees, getEmployeeById } from '../../api/employees.api';
import { AppShell } from '../../components/layout/AppShell';
import type { Employee } from '../../types';
import { useSyncRefresh } from '../../utils/dataSync';
import { EmployeeAccountPage } from '../employee/EmployeeAccountPage';
import { EmployeeCallArchivePage } from '../employee/EmployeeCallArchivePage';
import { EmployeeDashboardPage } from '../employee/EmployeeDashboardPage';
import { EmployeeWorkQueuePage } from '../employee/EmployeeWorkQueuePage';

interface AdminEmployeeOutletContext {
  employee: Employee | null;
  employeeId: string;
  setEmployee: React.Dispatch<React.SetStateAction<Employee | null>>;
}

export function AdminEmployeeWorkspaceShell() {
  const { id } = useParams<{ id: string }>();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<unknown>(null);

  const loadEmployeeProfile = useCallback(async () => {
    if (!id) return;
    setProfileLoading(true);
    setProfileError(null);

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

      setEmployee(resolvedEmployee);
    } catch (err) {
      setProfileError(err);
    } finally {
      setProfileLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEmployeeProfile();
  }, [loadEmployeeProfile]);

  useSyncRefresh(
    ['employees', 'employee_dashboard', 'employee_queue', 'employee_archive', 'distribution'],
    loadEmployeeProfile
  );

  return (
    <AppShell
      employeeScope={{
        employeeId: id || '',
        employee,
        loading: profileLoading,
        error: profileError,
        onRetry: loadEmployeeProfile,
        outletContext: {
          employee,
          employeeId: id || '',
          setEmployee,
        } satisfies AdminEmployeeOutletContext,
      }}
    />
  );
}

export function AdminEmployeeDashboardPage() {
  const { employee, employeeId, setEmployee } =
    useOutletContext<AdminEmployeeOutletContext>();

  return (
    <EmployeeDashboardPage
      employeeId={employeeId}
      employeeName={employee?.name}
      workQueuePath={`/admin/employees/${employeeId}/work-queue`}
      onEmployeeLoaded={setEmployee}
    />
  );
}

export function AdminEmployeeWorkQueuePage() {
  const { employee, employeeId } =
    useOutletContext<AdminEmployeeOutletContext>();

  return (
    <EmployeeWorkQueuePage
      employeeId={employeeId}
      employeeName={employee?.name}
    />
  );
}

export function AdminEmployeeCallArchivePage() {
  const { employee, employeeId } =
    useOutletContext<AdminEmployeeOutletContext>();

  return (
    <EmployeeCallArchivePage
      employeeId={employeeId}
      employeeName={employee?.name}
    />
  );
}

export function AdminEmployeeAccountPage() {
  const { employee } = useOutletContext<AdminEmployeeOutletContext>();

  return <EmployeeAccountPage employee={employee} isAdminView />;
}
