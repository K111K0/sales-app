export enum SectionId {
  DASHBOARD = 'dashboard',
  PERFORMANCE = 'performance',
  ORDER_FULFILLMENT = 'order_fulfillment',
  NEW_KPI_SCHEME = 'new_kpi_scheme',
  OFFERINGS = 'offerings',
  TARGETS = 'targets',
  ANALYTICS = 'analytics',
  PRODUCTSCATALOG = 'products_catalog',
  ABOUT = 'about',
  INTRO = 'intro',
  POLICIES = 'policies',
  WORKFLOW = 'workflow',
  SALES_TEAM = 'sales_team',
  ORG_CHART = 'org_chart',
  BNPL_VAULT = 'bnpl_vault',
  QUOTATION_GENERATOR = 'quotation_generator',
  ORDERS_TABLE = 'orders_table',
  CUSTOMER_ASSIGNMENTS = 'customer_assignments',
  USERS_ACTIVITY = 'users_activity',
  ROLES_PERMISSIONS = 'roles_permissions',
  CONTROL_CENTER = 'control_center',
}

export enum PermissionAction {
  VIEW = 'can_view',
  CREATE = 'can_create',
  EDIT = 'can_edit',
  DELETE = 'can_delete',
  APPROVE = 'can_approve',
}

export enum ModuleCategory {
  SALES = 'sales',
  ADMIN = 'admin',
  MONITORING = 'monitoring',
  SETTINGS = 'settings',
}

export interface AdminRole {
  id: string;
  code: string;
  name: string;
  description?: string;
  is_system_role: boolean;
  hierarchy_level: number;
  is_active: boolean;
  created_at: string;
  created_by?: string;
}

export interface AdminModule {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: ModuleCategory;
  icon?: string;
  route?: string;
  requires_approval: boolean;
  is_active: boolean;
  created_at: string;
}

export interface RoleModulePermission {
  id: string;
  role_id: string;
  module_id: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  created_at: string;
}

export interface UserModulePermission {
  id: string;
  user_id: string;
  module_id: string;
  can_view?: boolean;
  can_create?: boolean;
  can_edit?: boolean;
  can_delete?: boolean;
  can_approve?: boolean;
  reason?: string;
  granted_by?: string;
  expires_at?: string;
  created_at: string;
}

export interface PermissionAuditLog {
  id: string;
  created_at: string;
  action_type: 'grant' | 'revoke' | 'modify' | 'expire';
  target_type: string;
  target_id: string;
  user_id?: string;
  module_id?: string;
  role_id?: string;
  old_value?: unknown;
  new_value?: unknown;
  modified_by?: string;
  reason?: string;
}

export interface PermissionSet {
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canApprove: boolean;
  expiresAt?: Date;
  isExpired: boolean;
}

export interface UserPermissions {
  userId: string;
  modules: Map<string, PermissionSet>;
  roles: AdminRole[];
  hierarchyLevel: number;
}

export interface AuditLogEntry {
  id: string;
  created_at: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action_type: string;
  component: string;
  payload: unknown;
}

export interface BNPLDocument {
  id: string;
  type: 'CONTRACT' | 'PACKING_SLIP' | 'INVOICE' | 'ID_COPY' | 'CHECKS';
  name: string;
  status: 'SIGNED' | 'PENDING' | 'VERIFIED' | 'MISSING' | 'REJECTED';
  uploadDate?: Date;
  url?: string;
  required: boolean;
  fileSize?: string;
  pages?: number;
  signedBy?: string;
  signedDate?: Date;
}

export interface BNPLPayment {
  id: string;
  amount: number;
  date: Date;
  status: 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL';
  reference?: string;
  notes?: string;
}

export interface BNPLOrder {
  id: string;
  orderRecordId?: string;
  orderNumber?: string;
  customerId?: string;
  customerName: string;
  totalAmount: number;
  salesRep: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DEFAULTED' | 'PENDING_DOCS' | 'UNDER_REVIEW';
  startDate: Date;
  dueDate: Date;
  documents: BNPLDocument[];
  payments: BNPLPayment[];
  notes?: string;
  riskScore?: number;
}

export interface ProductsCatalog {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  vendor: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  vendor: string;
  stock: number;
}

export interface KpiData {
  name: string;
  target: number;
  achieved: number;
}

export interface SalesMember {
  id: string;
  user: string;
  role: string;
  visits: number;
  calls: number;
  revenue: number;
  performance: number;
  avatar: string;
}

export interface PeriodStats {
  calls: number;
  visits: number;
  revenue: number;
}

export interface AgentMultiPeriodProfile {
  email: string;
  user: string;
  role: string;
  monthlyTargets: {
    calls: number;
    visits: number;
    revenue: number;
  };
  today: PeriodStats;
  yesterday: PeriodStats;
  last6WorkingDays: PeriodStats;
  monthToDate: PeriodStats;
  lastActive?: Date;
}

export interface WorkflowStep {
  id: number;
  title: string;
  description: string;
  status: 'completed' | 'current' | 'pending';
  assignee: string;
}

export interface OrgNode {
  name: string;
  role: string;
  children?: OrgNode[];
}

export interface PolicyCard {
  id: string;
  title: string;
  summary: string;
  category: 'compliance' | 'hr' | 'operational';
}

export interface PnblDocument {
  id: string;
  type: 'CONTRACT' | 'PACKING_SLIP' | 'INVOICE' | 'ID_COPY' | 'CHECKS';
  name: string;
  status: 'SIGNED' | 'PENDING' | 'VERIFIED' | 'MISSING' | 'REJECTED';
  uploadDate?: Date;
  url?: string;
  required: boolean;
  fileSize?: string;
  pages?: number;
  signedBy?: string;
  signedDate?: Date;
}

export interface PnblPayment {
  id: string;
  amount: number;
  date: Date;
  status: 'PAID' | 'PENDING' | 'OVERDUE' | 'PARTIAL';
  reference?: string;
  notes?: string;
}

export interface PnblOrder {
  id: string;
  customerName: string;
  totalAmount: number;
  salesRep: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DEFAULTED' | 'PENDING_DOCS' | 'UNDER_REVIEW';
  startDate: Date;
  dueDate: Date;
  documents: PnblDocument[];
  payments: PnblPayment[];
  notes?: string;
  riskScore?: number;
}

export interface NavItem {
  id: SectionId;
  label: string;
  icon: unknown;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  selectedUser: string;
}
