export type UserRole = 'admin' | 'administrator' | 'employee';

export interface User {
  id: number;
  name: string;
  username?: string | null;
  email?: string | null;
  role: UserRole;
  is_active?: boolean;
  status?: 'active' | 'inactive';
  created_at?: string;
  updated_at?: string;
}

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface Employee {
  id: number;
  name: string;
  username?: string | null;
  email?: string | null;
  role?: UserRole;
  is_active: boolean;
  status?: 'active' | 'inactive';
  pending_assignments_count?: number;
  created_at: string;
  updated_at?: string;
}

export interface CreateEmployeePayload {
  name: string;
  username: string;
  password: string;
  password_confirmation: string;
  email?: string;
}

export interface UpdateEmployeeStatusPayload {
  is_active: boolean;
  status?: 'active' | 'inactive';
}

export interface CallAttemptEntry {
  id?: number | string;
  outcome?: string | null;
  notes?: string | null;
  attempted_at?: string | null;
  performed_by?: number | null;
  performed_by_name?: string | null;
}

export interface IntelligenceRecord {
  id: number | string;
  name?: string | null;
  phone?: string | null;
  transaction_timestamp?: string | null;
  amount?: number | string | null;
  ref_no?: string | null;
  sent_on?: string | null;
  status?: string | null;
  amount_group?: string | null;
  source_type?: string | null;
  cluster?: string | null;
  source_status?: string | null;
  import_date?: string | null;
  assignment_status?: 'unassigned' | 'assigned' | 'marketed' | string | null;
  assigned_employee?: {
    id: number;
    name: string;
    email?: string;
  } | null;
  ingestion_run_id?: number | string | null;
  created_at?: string | null;
  call_status?: string | null;
  call_outcome?: string | null;
  call_notes?: string | null;
  callback_at?: string | null;
  last_attempted_at?: string | null;
  attempt_count?: number | null;
  call_attempts?: CallAttemptEntry[] | null;
}

export interface EmployeeWorkloadSummary {
  employee_id: number;
  employee_name: string;
  email?: string;
  pending_count: number;
  active_queue_count?: number;
  completed_today_count?: number | null;
  queue_error?: string | null;
  is_active: boolean;
  latest_assigned_at?: string | null;
}

export interface AssignmentItem {
  id: number | string;
  record_id: number | string;
  employee_id: number | null;
  employee_name?: string | null;
  assignment_status: 'pending' | 'marketed' | 'unassigned' | string;
  assigned_at?: string | null;
  work_date?: string | null;
  call_status?: string | null;
  call_outcome?: string | null;
  call_notes?: string | null;
  callback_at?: string | null;
  last_attempted_at?: string | null;
  attempt_count?: number | null;
  record?: IntelligenceRecord | null;
}

export interface AssignmentsOverview {
  workloads: EmployeeWorkloadSummary[];
  assignments: PaginatedResponse<AssignmentItem>;
  unassigned_count: number;
}

export type IngestionStatus = 'received' | 'processing' | 'completed' | 'failed';

export interface IngestionRun {
  id: number | string;
  run_id?: string;
  source_system: string;
  status: IngestionStatus | string;
  started_at: string;
  completed_at?: string | null;
  records_received: number;
  records_created: number;
  records_updated: number;
  records_skipped: number;
  error_details?: string | null;
}

export interface MarketingActivityPoint {
  date: string;
  label?: string;
  count: number;
}

export interface MarketingActivityRecord {
  id: number | string;
  employee_id: number;
  employee_name: string;
  record_id: number | string;
  record_name?: string | null;
  record_phone?: string | null;
  record_ref_no?: string | null;
  record_amount?: number | string | null;
  marketed_at: string;
  work_date?: string | null;
}

export interface EmployeeSafeRecord {
  id: number | string;
  name?: string | null;
  phone?: string | null;
  call_status?: string | null;
  call_outcome?: string | null;
  call_notes?: string | null;
  callback_at?: string | null;
  last_attempted_at?: string | null;
  attempt_count?: number | null;
  call_attempts?: CallAttemptEntry[] | null;
}

export interface EmployeeAssignmentItem {
  id: number | string;
  record_id: number | string;
  employee_id: number | null;
  employee_name?: string | null;
  assignment_status: 'pending' | 'marketed' | 'unassigned' | string;
  assigned_at?: string | null;
  work_date?: string | null;
  call_status?: string | null;
  call_outcome?: string | null;
  call_notes?: string | null;
  callback_at?: string | null;
  last_attempted_at?: string | null;
  attempt_count?: number | null;
  call_attempts?: CallAttemptEntry[] | null;
  record?: EmployeeSafeRecord | null;
}

export interface MarketedArchiveRecord {
  id: number | string;
  record_id: number | string;
  employee_id: number;
  employee_name: string;
  performed_by?: number | null;
  performed_by_name?: string | null;
  work_date: string;
  marketed_at: string;
  call_outcome?: string | null;
  call_notes?: string | null;
  last_attempted_at?: string | null;
  call_attempt_count?: number | null;
  call_attempts?: CallAttemptEntry[] | null;
  snapshot: IntelligenceRecord;
}

export interface DistributionSettings {
  automatic_distribution_enabled: boolean;
  assignment_strategy: string;
  timezone: string;
  daily_distribution_time: string;
  updated_at?: string | null;
}

export interface AutomaticDistributionResponse {
  automatic_distribution_enabled?: boolean;
  enabled?: boolean;
  message?: string;
  updated_at?: string | null;
}

export interface Sports369DistributionEmployeeSummary {
  employee_id?: number;
  employee_name?: string;
  name?: string;
  assigned_count?: number;
  pending_count?: number;
}

export interface Sports369DistributionRunResponse {
  message?: string;
  distributed_count?: number;
  assigned_count?: number;
  records_assigned?: number;
  skipped_count?: number;
  eligible_count?: number;
  remaining_unassigned_count?: number;
  work_date?: string;
  status?: string;
  summary?: Record<string, unknown> | null;
  details?: Record<string, unknown> | null;
  employees?: Sports369DistributionEmployeeSummary[];
  assignments?: Sports369DistributionEmployeeSummary[];
  [key: string]: unknown;
}

export interface AuditLogEntry {
  id: number | string;
  actor_name: string;
  actor_role?: string | null;
  action: string;
  entity_type: string;
  entity_identifier: string;
  created_at: string;
  details?: Record<string, unknown> | string | null;
}

export interface AdminOverviewData {
  metrics: {
    total_intelligence_records: number;
    pending_assignments: number;
    marketed_records: number;
    active_employees: number;
    comparisons?: {
      total_records_delta?: number | null;
      pending_delta?: number | null;
      marketed_delta?: number | null;
    };
  };
  activity_series: MarketingActivityPoint[];
  employee_workloads: EmployeeWorkloadSummary[];
  recent_ingestion_runs: IngestionRun[];
  marketing_activity_summary: MarketingActivityRecord[];
  unassigned_records: IntelligenceRecord[];
}

export interface EmployeeDashboardData {
  pending_assignments_count: number;
  completed_today_count?: number | null;
  recent_assignments: EmployeeAssignmentItem[];
}

export interface AdminEmployeeDashboardData {
  pending_assignments_count: number;
  completed_today_count?: number | null;
  recent_assignments: AssignmentItem[];
  employee?: Employee;
}

export interface UpdateEmployeePasswordPayload {
  password: string;
  password_confirmation: string;
}

export interface EmployeeQueueItem {
  assignment_id: number | string;
  record_id: number | string;
  assigned_at?: string | null;
  work_date?: string | null;
  name?: string | null;
  phone?: string | null;
  call_status?: string | null;
  call_outcome?: string | null;
  call_notes?: string | null;
  callback_at?: string | null;
  last_attempted_at?: string | null;
  attempt_count?: number | null;
  call_attempts?: CallAttemptEntry[] | null;
}

export interface AdminEmployeeQueueItem extends EmployeeQueueItem {
  assignment_status?: string | null;
  transaction_timestamp?: string | null;
  cluster?: string | null;
  amount?: number | string | null;
  ref_no?: string | null;
  sent_on?: string | null;
  status?: string | null;
  amount_group?: string | null;
  source_type?: string | null;
  source_status?: string | null;
  import_date?: string | null;
}

export interface AggregatedAssignmentRecord extends AdminEmployeeQueueItem {
  employee_id: number;
  employee_name: string;
  assignment_status: string;
}

export interface AggregatedAssignmentError {
  employee_id: number;
  employee_name: string;
  message: string;
}

export interface AggregatedAssignmentsOverview {
  workloads: EmployeeWorkloadSummary[];
  assignments: AggregatedAssignmentRecord[];
  active_employees_count: number;
  total_active_queue_count: number;
  total_pending_count: number;
  partial_errors: AggregatedAssignmentError[];
}

export interface RecordCallAttemptPayload {
  outcome: string;
  notes?: string;
  callback_at?: string;
}

export interface CallAttemptResponse {
  message?: string;
  call_attempt?: CallAttemptEntry;
  assignment?: Partial<EmployeeQueueItem>;
}