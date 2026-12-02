import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { AdminAccountPage } from '../pages/admin/AdminAccountPage';
import {
  AdminEmployeeAccountPage,
  AdminEmployeeCallArchivePage,
  AdminEmployeeDashboardPage,
  AdminEmployeeWorkQueuePage,
  AdminEmployeeWorkspaceShell,
} from '../pages/admin/AdminEmployeeDashboardPage';
import { AssignmentsPage } from '../pages/admin/AssignmentsPage';
import { AuditLogsPage } from '../pages/admin/AuditLogsPage';
import { DistributionSettingsPage } from '../pages/admin/DistributionSettingsPage';
import { EmployeeDetailsPage } from '../pages/admin/EmployeeDetailsPage';
import { EmployeesPage } from '../pages/admin/EmployeesPage';
import { IngestionRunsPage } from '../pages/admin/IngestionRunsPage';
import { IntelligenceRecordsPage } from '../pages/admin/IntelligenceRecordsPage';
import { MarketedArchivePage } from '../pages/admin/MarketedArchivePage';
import { MarketingActivityPage } from '../pages/admin/MarketingActivityPage';
import { OverviewPage } from '../pages/admin/OverviewPage';
import { Sports369ImportDistributionPage } from '../pages/admin/Sports369ImportDistributionPage';
import { EmployeeAccountPage } from '../pages/employee/EmployeeAccountPage';
import { EmployeeCallArchivePage } from '../pages/employee/EmployeeCallArchivePage';
import { EmployeeDashboardPage } from '../pages/employee/EmployeeDashboardPage';
import { EmployeeWorkQueuePage } from '../pages/employee/EmployeeWorkQueuePage';
import { ProtectedRoute } from './ProtectedRoute';

function RootRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Navigate
      to={isAdmin ? '/admin/dashboard' : '/employee/dashboard'}
      replace
    />
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      {/* Administrator Routes */}
      <Route element={<ProtectedRoute allowedRole="admin" />}>
        {/* Full-screen Employee Layout operated by Administrator */}
        <Route element={<AdminEmployeeWorkspaceShell />}>
          <Route
            path="/admin/employees/:id/dashboard"
            element={<AdminEmployeeDashboardPage />}
          />
          <Route
            path="/admin/employees/:id/work-queue"
            element={<AdminEmployeeWorkQueuePage />}
          />
          <Route
            path="/admin/employees/:id/call-archive"
            element={<AdminEmployeeCallArchivePage />}
          />
          <Route
            path="/admin/employees/:id/account"
            element={<AdminEmployeeAccountPage />}
          />
        </Route>

        {/* Standard Administrator Layout */}
        <Route element={<AppShell />}>
          <Route path="/admin/dashboard" element={<OverviewPage />} />
          <Route
            path="/admin/overview"
            element={<Navigate to="/admin/dashboard" replace />}
          />
          <Route path="/admin/records" element={<IntelligenceRecordsPage />} />
          <Route
            path="/admin/intelligence-records"
            element={<Navigate to="/admin/records" replace />}
          />
          <Route path="/admin/employees" element={<EmployeesPage />} />
          <Route path="/admin/employees/:id" element={<EmployeeDetailsPage />} />
          <Route path="/admin/assignments" element={<AssignmentsPage />} />
          <Route
            path="/admin/import-distribution"
            element={<Sports369ImportDistributionPage />}
          />
          <Route path="/admin/ingestion-runs" element={<IngestionRunsPage />} />
          <Route
            path="/admin/marketing-activity"
            element={<MarketingActivityPage />}
          />
          <Route
            path="/admin/marketed-archive"
            element={<MarketedArchivePage />}
          />
          <Route
            path="/admin/settings/distribution"
            element={<DistributionSettingsPage />}
          />
          <Route
            path="/admin/distribution-settings"
            element={<Navigate to="/admin/settings/distribution" replace />}
          />
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} />
          <Route path="/admin/account" element={<AdminAccountPage />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
      </Route>

      {/* Employee Routes */}
      <Route element={<ProtectedRoute allowedRole="employee" />}>
        <Route element={<AppShell />}>
          <Route path="/employee/dashboard" element={<EmployeeDashboardPage />} />
          <Route
            path="/employee/work-queue"
            element={<EmployeeWorkQueuePage />}
          />
          <Route
            path="/employee/call-archive"
            element={<EmployeeCallArchivePage />}
          />
          <Route path="/employee/account" element={<EmployeeAccountPage />} />
          <Route
            path="/employee"
            element={<Navigate to="/employee/dashboard" replace />}
          />
        </Route>
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
