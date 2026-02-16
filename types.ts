// ===== CORE DhyafaTech ManagementTYPES (from main app) =====

// --- ADDED FOR API COMPATIBILITY ---
// These types are required by services/api.ts and must match the data model.

// Notification type
export type Notification = {
  id: string;
  title: string;
  message: string;
  created_at: string;
  createdById: string;
  createdByName?: string;
  level: 'info' | 'success' | 'warning' | 'error';
  readBy: string[];
};

// AuditLog type
export type AuditLog = {
  id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action_type: string;
  component: string;
  payload: Record<string, unknown>;
  created_at: string;
};

// DashboardStats type (structure inferred from api.ts usage)
export type DashboardStats = {
  totalVisits: number;
  totalCalls: number;
  totalOrders?: number;
  totalQuotations?: number;
  activeUsers?: number;
  targetVisits: number;
  targetCalls: number;
  targetQuotations?: number;
  targetCompletion: number;
  callsCompletion: number;
  nearbyCount: number;
};

export enum UserRole {
  USER = 'user',
  SALES_TEAM = 'sales_team',
  ADMIN = 'admin',
  MANAGER = 'manager',
  FULL_ADMIN = 'full_admin',
  SUPERVISOR = 'supervisor',
  SALES_AGENT = 'sales_agent',
  TELESALES = 'telesales',
  SALES = 'sales_team'
}

export enum CustomerClass {
  A = 'A',
  B = 'B',
  C = 'C',
  D = 'D',
  E = 'E'
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Customer {
  id: string;
  name: string;
  district: string;
  area: string;
  phone: string;
  classType: CustomerClass;
  location: Coordinates;
  lastVisit?: string;
  distance?: number;
  assignee?: string | null;
  callAssignee?: string | null;
  assignmentSource?: 'assignee' | 'call_assignee' | 'none';
  isTarget?: boolean;
}

export enum DecisionMakerStatus {
  MET_DECISION_MAKER = 'met_decision_maker',
  MET_EMPLOYEE_ONLY = 'met_employee_only',
  NO_CONTACT = 'no_contact'
}

export enum InterestLevel {
  HIGH_IMMEDIATE = 'high_immediate',
  MEDIUM_CONSIDERING = 'medium_considering',
  LOW_INTEREST = 'low_interest',
  REJECTED = 'rejected',
  EMPLOYEE_COOPERATIVE = 'employee_cooperative',
  EMPLOYEE_UNCOOPERATIVE = 'employee_uncooperative',
  CLOSED_TEMPORARY = 'closed_temporary',
  CLOSED_PERMANENT = 'closed_permanent'
}

export enum NextAction {
  CREATE_ORDER_NOW = 'create_order_now',
  CONFIRM_DELIVERY = 'confirm_delivery',
  SEND_QUOTATION_NOW = 'send_quotation_now',
  FOLLOW_UP_24H = 'follow_up_24h',
  FOLLOW_UP_3D = 'follow_up_3d',
  SEND_QUOTATION_OPTIONAL = 'send_quotation_optional',
  FOLLOW_UP_1W = 'follow_up_1w',
  REASSESS_1M = 'reassess_1m',
  CLOSE_FILE = 'close_file',
  REOPEN_3M = 'reopen_3m',
  CALL_MANAGER_2H = 'call_manager_2h',
  LOG_CALL_RESULT = 'log_call_result',
  SECOND_VISIT = 'second_visit',
  FIND_ALTERNATIVE = 'find_alternative',
  RESCHEDULE_VISIT = 'reschedule_visit',
  CLOSE_PERMANENTLY = 'close_permanently'
}

export interface Visit {
  id: string;
  customerId: string;
  customerName: string;
  timestamp: string;
  decisionMakerStatus: DecisionMakerStatus;
  interestLevel: InterestLevel;
  nextAction: NextAction;
  notes: string;
  photoUrl?: string;
  location: Coordinates;
  durationSeconds?: number;
  followUpScheduled?: string;
  requiresUrgentAction?: boolean;
  rejectionReason?: string;
  managerPhoneNumber?: string;
  performedById?: string;
  performedBy?: string;
  outcome?: string;
}

export interface Call {
  id: string;
  customerId: string;
  customerName: string;
  timestamp: string;
  callStatus: string;
  callDurationSeconds?: number;
  callNotes?: string;
  nextAction?: string;
  requiresUrgentAction?: boolean;
  performedById?: string;
  performedBy?: string;
}

export interface UserState {
  location: Coordinates | null;
  isAuthenticated: boolean;
  name: string;
  email?: string;
  id?: string;
  role: UserRole;
  dailyOverridesUsed: number;
  lastOverrideDate: string | null;
  targetVisits: number;
  targetCalls: number;
  targetQuotations: number;
}

// ===== ADMIN DASHBOARD TYPES =====

export enum SectionId {
  DASHBOARD = 'dashboard',
  PERFORMANCE = 'performance',
  ORDER_FULFILLMENT = 'order_fulfillment',
  NEW_KPI_SCHEME = 'new_kpi_scheme',
  CONTROL_CENTER = 'control_center',
  CUSTOMER_ASSIGNMENTS = 'customer_assignments',
  TARGETS = 'targets',
  USERS_ACTIVITY = 'users_activity',
  ROLES_PERMISSIONS = 'roles_permissions',
  BNPL_VAULT = 'bnpl_vault',
  ORDERS_TABLE = 'orders_table',
  PRODUCTSCATALOG = 'products_catalog',
  QUOTATION_GENERATOR = 'quotation_generator',
  ABOUT = 'about',
  INTRO = 'intro',
  OFFERINGS = 'offerings',
  POLICIES = 'policies',
  WORKFLOW = 'workflow',
  SALES_TEAM = 'sales_team',
  ORG_CHART = 'org_chart',
  ANALYTICS = 'analytics',
}

// ===== RBAC TYPES (from admin schema) =====

export enum PermissionAction {
  VIEW = 'can_view',
  CREATE = 'can_create',
  EDIT = 'can_edit',
  DELETE = 'can_delete',
  APPROVE = 'can_approve'
}

export enum ModuleCategory {
  SALES = 'sales',
  ADMIN = 'admin',
  MONITORING = 'monitoring',
  SETTINGS = 'settings'
}

export interface AdminRole {
  id: string;
  code: string;
  name: string;
  description?: string;
  is_system_role: boolean;
  hierarchy_level: number; // 10-100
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
  old_value?: any;
  new_value?: any;
  modified_by?: string;
  reason?: string;
}

export interface UserPermissions {
  userId: string;
  modules: Map<string, PermissionSet>;
  roles: AdminRole[];
  hierarchyLevel: number;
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

// ===== AUDIT LOG (Admin Telemetry) =====

export interface AuditLogEntry {
  id: string;
  created_at: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action_type: string;
  component: string;
  payload: Record<string, unknown>;
}

// ===== LABEL HELPERS (from main DhyafaTech Managementapp) =====

export const DecisionMakerStatusLabels: Record<DecisionMakerStatus, string> = {
  [DecisionMakerStatus.MET_DECISION_MAKER]: 'Met Decision Maker',
  [DecisionMakerStatus.MET_EMPLOYEE_ONLY]: 'Met Employee Only',
  [DecisionMakerStatus.NO_CONTACT]: 'No Contact Made'
};

export const InterestLevelLabels: Record<InterestLevel, { label: string; color: string }> = {
  [InterestLevel.HIGH_IMMEDIATE]: { 
    label: 'High Interest - Immediate Order', 
    color: 'emerald' 
  },
  [InterestLevel.MEDIUM_CONSIDERING]: { 
    label: 'Medium Interest - Considering', 
    color: 'blue' 
  },
  [InterestLevel.LOW_INTEREST]: { 
    label: 'Low Interest', 
    color: 'yellow' 
  },
  [InterestLevel.REJECTED]: { 
    label: 'Rejected', 
    color: 'red' 
  },
  [InterestLevel.EMPLOYEE_COOPERATIVE]: { 
    label: 'Employee Cooperative', 
    color: 'green' 
  },
  [InterestLevel.EMPLOYEE_UNCOOPERATIVE]: { 
    label: 'Employee Uncooperative', 
    color: 'orange' 
  },
  [InterestLevel.CLOSED_TEMPORARY]: { 
    label: 'Closed Temporarily', 
    color: 'gray' 
  },
  [InterestLevel.CLOSED_PERMANENT]: { 
    label: 'Closed Permanently', 
    color: 'slate' 
  }
};

export const NextActionLabels: Record<NextAction, string> = {
  [NextAction.CREATE_ORDER_NOW]: 'Create Order in System (Urgent)',
  [NextAction.CONFIRM_DELIVERY]: 'Confirm Delivery',
  [NextAction.SEND_QUOTATION_NOW]: 'Send Quotation Now (Urgent)',
  [NextAction.FOLLOW_UP_24H]: 'Follow Up in 24h',
  [NextAction.FOLLOW_UP_3D]: 'Follow Up in 3 Days',
  [NextAction.SEND_QUOTATION_OPTIONAL]: 'Send Quotation (Optional)',
  [NextAction.FOLLOW_UP_1W]: 'Follow Up in 1 Week',
  [NextAction.REASSESS_1M]: 'Reassess in 1 Month',
  [NextAction.CLOSE_FILE]: 'Close File + Reason',
  [NextAction.REOPEN_3M]: 'Reopen in 3 Months',
  [NextAction.CALL_MANAGER_2H]: 'Call Manager in 2h (Urgent)',
  [NextAction.LOG_CALL_RESULT]: 'Log Call Result',
  [NextAction.SECOND_VISIT]: 'Schedule Second Visit',
  [NextAction.FIND_ALTERNATIVE]: 'Find Alternative Contact',
  [NextAction.RESCHEDULE_VISIT]: 'Reschedule Visit',
  [NextAction.CLOSE_PERMANENTLY]: 'Close Permanently'
};

export const getInterestLevelOptions = (status: DecisionMakerStatus): InterestLevel[] => {
  switch (status) {
    case DecisionMakerStatus.MET_DECISION_MAKER:
      return [
        InterestLevel.HIGH_IMMEDIATE,
        InterestLevel.MEDIUM_CONSIDERING,
        InterestLevel.LOW_INTEREST,
        InterestLevel.REJECTED
      ];
    case DecisionMakerStatus.MET_EMPLOYEE_ONLY:
      return [
        InterestLevel.EMPLOYEE_COOPERATIVE,
        InterestLevel.EMPLOYEE_UNCOOPERATIVE
      ];
    case DecisionMakerStatus.NO_CONTACT:
      return [
        InterestLevel.CLOSED_TEMPORARY,
        InterestLevel.CLOSED_PERMANENT
      ];
    default:
      return [];
  }
};

export const getNextActionOptions = (interest: InterestLevel): NextAction[] => {
  switch (interest) {
    case InterestLevel.HIGH_IMMEDIATE:
      return [NextAction.CREATE_ORDER_NOW, NextAction.CONFIRM_DELIVERY];
    case InterestLevel.MEDIUM_CONSIDERING:
      return [NextAction.SEND_QUOTATION_NOW, NextAction.FOLLOW_UP_24H, NextAction.FOLLOW_UP_3D];
    case InterestLevel.LOW_INTEREST:
      return [NextAction.SEND_QUOTATION_OPTIONAL, NextAction.FOLLOW_UP_1W, NextAction.REASSESS_1M];
    case InterestLevel.REJECTED:
      return [NextAction.CLOSE_FILE, NextAction.REOPEN_3M];
    case InterestLevel.EMPLOYEE_COOPERATIVE:
      return [NextAction.CALL_MANAGER_2H, NextAction.LOG_CALL_RESULT];
    case InterestLevel.EMPLOYEE_UNCOOPERATIVE:
      return [NextAction.SECOND_VISIT, NextAction.FIND_ALTERNATIVE];
    case InterestLevel.CLOSED_TEMPORARY:
      return [NextAction.RESCHEDULE_VISIT];
    case InterestLevel.CLOSED_PERMANENT:
      return [NextAction.CLOSE_PERMANENTLY];
    default:
      return [];
  }
};

export const isUrgentAction = (action: NextAction): boolean => {
  return [
    NextAction.CREATE_ORDER_NOW,
    NextAction.SEND_QUOTATION_NOW,
    NextAction.CALL_MANAGER_2H
  ].includes(action);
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
  /** From bnpl_orders.paid_amount when available */
  paidAmount?: number;
  /** From bnpl_orders.remaining_amount when available */
  remainingAmount?: number;
  salesRep: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DEFAULTED' | 'PENDING_DOCS' | 'UNDER_REVIEW';
  startDate: Date;
  dueDate: Date;
  documents: BNPLDocument[];
  payments: BNPLPayment[];
  notes?: string;
  riskScore?: number; // 0-100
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
export interface NavItem {
  id: SectionId;
  label: string;
  icon: any; // LucideIcon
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
  performance: number; // 0-100
  avatar: string;
}

// New Interface for Real Data Aggregation
export interface SalesTeamMetrics {
  email: string;
  user: string;
  role: string;
  visits: {
    target: number;
    actual: number;
    percentage: number;
  };
  calls: {
    target: number;
    actual: number;
    percentage: number;
  };
  revenue: {
    target: number;
    actual: number;
    percentage: number;
  };
  overallScore: number;
}

// --- NEW MULTI-PERIOD STATS ---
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

// --- PNBL Vault Interfaces ---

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
  riskScore?: number; // 0-100
}

// ===== ANALYTICS INTERFACES =====

export interface CallRecord {
    timestamp: Date;
    ticketId: string;
    customerId: string;
    adminUser: string;
    reason: string;
    response: string;
    outcome: string;
    nextAction: string;
    comment: string;
    rawTimestamp: string;
    calculatedDuration?: number; 
}

export interface VisitRecord {
    timestamp: Date;
    assignee: string;
    customer: string;
    phoneNumber: string;
    notes: string;
    customerLocation: { lat: number; lng: number } | null;
    successStatus: string;
    result: string;
    nextAction: string;
    locationStamp: { lat: number; lng: number } | null;
    rawTimestamp: string;
    distanceDiscrepancy: number; 
    calculatedDuration?: number; 
    isRushed?: boolean; 
}

export interface OrderRecord {
    orderId: string;
    order_id?: string;
    timestamp: Date;
    customerName: string;
    email: string;
    total: number;
    status: string;
    statusCode?: string;
    issuer?: string;
    issuer_email?: string;
    issuer_id?: number;
    issuer_name?: string;
    company: string;
    isIdle?: boolean;
    idleHours?: number;
    customerType?: 'Nazeel' | 'Outside';
    firstName?: string;
    lastname?: string;
    phone?: string;
}

export interface TargetRecord {
    email: string;
    user: string;
    targetVisits: number;
    targetCalls: number;
    targetReachability: number;
    targetGmv: number;
    targetQuotations: number;
    userName: string;
}

export interface QuotationRecord {
    timestamp: Date;
    user: string;
    customer: string;
    amount: number;
    status: string;
}

export interface TrackingRecord {
    timestamp: Date;
    rep: string;
    lat: number;
    lng: number;
}

export interface CustomerInteraction {
    customerId: string;
    count: number;
    lastContact: Date;
    outcomes: Record<string, number>;
}

export enum DashboardTab {
    OVERVIEW = 'Overview',
    VALIDATION = 'Validation & Suspicion',
    CALLS = 'Calls Analysis',
    VISITS = 'Visits Analysis',
    ORDERS = 'Orders & Revenue',
    GEOGRAPHY = 'Geography & Behavior',
    TRENDS = 'Trends'
}

export interface SuspiciousActivity {
    type: 'VISIT_LOCATION' | 'CALL_SPEED' | 'VISIT_SPEED' | 'TRACKING_ANOMALY';
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    description: string;
    recordReference: any;
    timestamp: Date;
}

export interface Insight {
    title: string;
    type: 'positive' | 'warning' | 'critical' | 'info';
    content: string;
    metric?: string;
    icon?: any;
}

export interface HourlyStat {
    hour: number;
    calls: number;
    visits: number;
    callSuccessRate: number;
    visitSuccessRate: number;
}

export interface TimeStats {
    avgVisitDurationSuccess: number;
    avgVisitDurationFail: number;
    avgCallGap: number;
    rushedVisitsCount: number; 
    longVisitsCount: number; 
    avgIdleTime: number; 
}

export interface DailyWorkMetrics {
    date: string;
    startTime: Date;
    endTime: Date;
    firstVisitTime: Date | null;
    lastVisitTime: Date | null;
    hoursWorked: number;
    firstActivityType: 'Call' | 'Visit' | 'Order';
    lastActivityType: 'Call' | 'Visit' | 'Order';
    distanceTraveledKm: number;
    activityCount: number;
    successCount: number; 
    orderCount: number;
    revenue: number;
    idleTimeMinutes: number;
}

export interface WorkforceStats {
    totalActiveDays: number;
    avgDailyHours: number;
    totalHoursWorked: number;
    totalDistanceTraveled: number;
    avgDailyDistance: number;
    hourCorrelation: string; 
    totalRevenue: number;
    conversionRate: number;
    reachability: number;
    ticketsInRange: number;
    avgTicketsPerHour: number;
    uniqueCustomers: number;
    // Target comparisons
    visitTarget: number;
    callTarget: number;
    revenueTarget: number;
    visitAchievement: number;
    callAchievement: number;
    revenueAchievement: number;
}

export interface OrderStats {
    totalOrders: number;
    completedOrders: number;
    fulfillmentRate: number;
    idleOrdersCount: number;
    avgIdleTime: number;
    deliveredGmv: number;
}

export interface MapPoint {
    x: number; 
    y: number; 
    lat: number;
    lng: number;
    type: 'visit' | 'tracking';
    ref?: VisitRecord | TrackingRecord;
    timestamp: Date;
}

export interface MapRoute {
    date: string;
    points: MapPoint[];
}

export interface Route {
  id: string;
  routeNumber: number;
  customers: Customer[];
  totalDistance: number;
  estimatedDuration?: number;
  startLocation?: Coordinates;
  isSelected?: boolean;
}

export interface TrendData {
    period: string;
    calls: number;
    visits: number;
    orders: number;
    revenue: number;
    successRate: number;
}

export interface BehavioralProfile {
    intent: string;
    focusArea: string;
    movementPattern: 'Cluster' | 'Linear' | 'Scattered';
    efficiencyScore: number; 
    narrative: string;
}

export interface SummaryCardData {
    title: string;
    value: string;
    subtitle: string;
    color: string;
    icon: string; 
}

export interface CallOutcomeStat {
    name: string;
    count: number;
    percentage: number;
}

export interface FilterState {
    startDate: string; // YYYY-MM-DD
    endDate: string;   // YYYY-MM-DD
    selectedUser: string;
}
