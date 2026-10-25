export interface OrganizationRef {
  id: string;
  name: string;
  code: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
  roles: string[];
  permissions: string[];
}

export interface Permission {
  id: string;
  key: string;
  description: string | null;
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: Permission[];
  _count: { users: number };
}

export interface Branch extends OrganizationRef {
  city: string | null;
  isActive: boolean;
  _count: { departments: number; users: number };
}

export interface Department extends OrganizationRef {
  branchId: string;
  branch: OrganizationRef;
  isActive: boolean;
  _count: { users: number };
}

export interface ManagedUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  accountStatus: "PENDING" | "APPROVED" | "REJECTED";
  lastLoginAt: string | null;
  createdAt: string;
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
  roles: Array<{ id: string; name: string }>;
}

export interface Invitation {
  id: string;
  email: string;
  expiresAt: string;
  createdAt: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
  roles: Array<{ id: string; name: string }>;
  invitedBy: { id: string; fullName: string };
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface Notification {
  id: string;
  type: "ACCOUNT" | "SECURITY" | "WORKSPACE";
  title: string;
  message: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage extends Page<Notification> {
  unread: number;
}

export type WorkspaceFileScope = "COMPANY" | "BRANCH" | "DEPARTMENT";

export interface WorkspaceFile {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
  uploadedBy: { id: string; fullName: string };
  workspaceAttachments: Array<{
    id: string;
    scope: WorkspaceFileScope;
    branch: OrganizationRef | null;
    department: OrganizationRef | null;
  }>;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; fullName: string; email: string } | null;
}

export type ReactionKind = "ACKNOWLEDGE" | "SUPPORT" | "CELEBRATE";

export interface ReactionSummary {
  reactionCounts: Record<ReactionKind, number>;
  viewerReaction: ReactionKind | null;
}

export interface Discussion extends ReactionSummary {
  id: string;
  title: string;
  body: string;
  authorId: string;
  author: { id: string; fullName: string };
  editedAt: string | null;
  createdAt: string;
  _count: { comments: number };
}

export interface DiscussionComment extends ReactionSummary {
  id: string;
  discussionId: string;
  body: string;
  authorId: string;
  author: { id: string; fullName: string };
  editedAt: string | null;
  createdAt: string;
}

export type ConversationType =
  "COMPANY" | "DEPARTMENT" | "PRIVATE_GROUP" | "DIRECT";

export interface CommunicationPerson {
  id: string;
  fullName: string;
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  name: string | null;
  department: OrganizationRef | null;
  members: Array<{ user: CommunicationPerson }>;
  messages: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; fullName: string };
  }>;
  readAt: string | null;
  unread: number;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  body: string;
  authorId: string;
  author: { id: string; fullName: string };
  editedAt: string | null;
  createdAt: string;
}

export type AnnouncementTarget = "COMPANY" | "BRANCH" | "DEPARTMENT" | "USERS";

export interface Announcement {
  id: string;
  title: string;
  body: string;
  target: AnnouncementTarget;
  author: { id: string; fullName: string };
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
  editedAt: string | null;
  readAt: string | null;
  createdAt: string;
  _count: { recipients: number };
}

export type MeetingStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";
export type MeetingRsvp = "PENDING" | "ACCEPTED" | "DECLINED" | "TENTATIVE";
export type TaskPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type TaskStatus =
  "NOT_STARTED" | "IN_PROGRESS" | "BLOCKED" | "COMPLETED" | "CANCELLED";
export type ProjectType =
  | "ENGINEERING"
  | "SOFTWARE"
  | "CONSTRUCTION"
  | "AGRICULTURE"
  | "IOT"
  | "AI"
  | "RESEARCH"
  | "OTHER";
export type ProjectStatus =
  "DRAFT" | "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
export type ProjectPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";
export type ProjectMemberRole =
  "MANAGER" | "LEAD" | "ENGINEER" | "TECHNICIAN" | "MEMBER" | "OBSERVER";
export type ProjectMilestoneStatus =
  "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type ProjectCostCategory =
  | "MATERIAL"
    | "ELECTRONIC_COMPONENT"
  | "LABOR"
  | "EQUIPMENT"
  | "SUBCONTRACT"
  | "TRANSPORT"
  | "TRAVEL"
  | "SOFTWARE"
  | "PERMITS"
  | "OVERHEAD"
  | "OTHER";
export type ProjectApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
export type ProjectRevenueStatus =
  "PLANNED" | "INVOICED" | "RECEIVED" | "CANCELLED";

export interface ProjectPerson {
  id: string;
  fullName: string;
  email: string;
  branch: OrganizationRef | null;
  department: OrganizationRef | null;
}

export interface ProjectCustomerOption {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  city: string | null;
}

export interface ProjectMember {
  projectId: string;
  userId: string;
  role: ProjectMemberRole;
  allocationPercent: number | null;
  hourlyCost?: number | null;
  joinedAt: string;
  user: Pick<ProjectPerson, "id" | "fullName" | "email">;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  dueDate: string | null;
  completedAt: string | null;
  status: ProjectMilestoneStatus;
  weight: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectListItem {
  id: string;
  code: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  priority: ProjectPriority;
  plannedStart: string | null;
  plannedEnd: string | null;
  contractValue?: number;
  manager: Pick<ProjectPerson, "id" | "fullName" | "email"> | null;
  customer: { id: string; name: string } | null;
  progressPercent: number;
  isLate: boolean;
}

export interface ProjectDetail {
  id: string;
  code: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  priority: ProjectPriority;
  description: string | null;
  location: string | null;
    siteLatitude: number | null;
    siteLongitude: number | null;
  customerId: string | null;
  clientContactName: string | null;
  clientContactPhone: string | null;
  clientContactEmail: string | null;
  managerId: string | null;
  manager: Pick<ProjectPerson, "id" | "fullName" | "email"> | null;
  branchId: string | null;
  branch: OrganizationRef | null;
  departmentId: string | null;
  department: OrganizationRef | null;
  plannedStart: string | null;
  plannedEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  contractValue?: number;
  currency: string;
  createdById: string | null;
  createdBy: Pick<ProjectPerson, "id" | "fullName" | "email"> | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: ProjectCustomerOption | null;
  members: ProjectMember[];
  milestones: ProjectMilestone[];
  _count: { tasks: number };
  progressPercent: number;
}

export interface ProjectAnalytics {
  progress: {
    percent: number;
    source: "MILESTONES" | "TASKS" | "STATUS" | "NONE";
    milestonesDone: number;
    milestonesTotal: number;
    tasksDone: number;
    tasksTotal: number;
  };
  cost: {
    totalBudget: number;
    actualCost: number;
    pendingCost: number;
    remainingBudget: number;
    usedPercent: number | null;
    byCategory: Array<{
      category: ProjectCostCategory;
      budget: number;
      actual: number;
      pending: number;
      variance: number;
      usedPercent: number | null;
    }>;
    overBudgetCategories: ProjectCostCategory[];
  };
  revenue: {
    contractValue: number;
    invoiced: number;
    received: number;
    receivable: number;
    uninvoiced: number;
  };
  profitability: {
    profitToDate: number;
    cashProfitToDate: number;
    forecastCostAtCompletion: number | null;
    forecastProfit: number | null;
    forecastMarginPercent: number | null;
  };
  schedule: {
    plannedDays: number | null;
    elapsedDays: number | null;
    expectedPercent: number | null;
    daysToPlannedEnd: number | null;
    overdueMilestones: number;
    overdueTasks: number;
    forecastEnd: string | null;
    forecastDelayDays: number | null;
  };
  earnedValue: {
    plannedValue: number | null;
    earnedValue: number;
    actualCost: number;
    cpi: number | null;
    spi: number | null;
    estimateAtCompletion: number | null;
    varianceAtCompletion: number | null;
  };
  health: {
    status: "GREEN" | "AMBER" | "RED" | "NOT_STARTED" | "CLOSED";
    reasons: string[];
  };
}

export interface ProjectBudgetLine {
  id: string;
  projectId: string;
  category: ProjectCostCategory;
  description: string;
  plannedAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectExpense {
  id: string;
  projectId: string;
  budgetLineId: string | null;
  category: ProjectCostCategory;
  description: string;
  amount: number;
  incurredOn: string;
  vendor: string | null;
  reference: string | null;
  status: ProjectApprovalStatus;
  submittedById: string;
  submittedBy: { id: string; fullName: string };
  approvedBy: { id: string; fullName: string } | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  budgetLine: { id: string; description: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRevenue {
  id: string;
  projectId: string;
  description: string;
  amount: number;
  status: ProjectRevenueStatus;
  dueOn: string | null;
  invoicedOn: string | null;
  receivedOn: string | null;
  reference: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDailyReport {
  id: string;
  projectId: string;
  reportDate: string;
  progressPercent: number;
  workCompleted: string;
  nextDayPlan: string;
  laborCount: number | null;
  materialsUsed: string | null;
  blockers: string | null;
  safetyNotes: string | null;
  weather: string | null;
  createdById: string | null;
  createdBy: { id: string; fullName: string } | null;
  createdAt: string;
  updatedAt: string;
  reportedProgress: number;
  calculatedProgress: number;
  progressBasis: string;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskFlags: string[];
  analysisSummary: string;
}

export type WorkPerson = Pick<
  CommunicationPerson,
  "id" | "fullName" | "branch" | "department"
>;

export interface MeetingSummary {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startsAt: string;
  endsAt: string;
  status: MeetingStatus;
  organizerId: string;
  organizer: { id: string; fullName: string };
  participants: Array<{
    userId: string;
    rsvp: MeetingRsvp;
    user: { id: string; fullName: string };
  }>;
  _count: { agendaItems: number; tasks: number };
}

export interface WorkTaskSummary {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueAt: string | null;
  createdById: string | null;
  createdBy: { id: string; fullName: string } | null;
  assignees: Array<{ userId: string; user: { id: string; fullName: string } }>;
  meeting: { id: string; title: string } | null;
  projectId?: string | null;
  _count: { comments: number; attachments: number };
}

export interface WorkAttachment {
  file: Pick<WorkspaceFile, "id" | "originalName" | "mimeType" | "sizeBytes">;
}

export interface WorkTaskDetail extends Omit<
  WorkTaskSummary,
  "meeting" | "_count"
> {
  meeting: { id: string; title: string; startsAt: string } | null;
  agendaItem: { id: string; title: string; position: number } | null;
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; fullName: string } | null;
  }>;
  attachments: WorkAttachment[];
}

export interface MeetingDetail extends Omit<MeetingSummary, "_count"> {
  agendaItems: Array<{
    id: string;
    title: string;
    details: string | null;
    position: number;
    notes: Array<{
      id: string;
      kind: "NOTE" | "MINUTE";
      body: string;
      createdAt: string;
      author: { id: string; fullName: string };
    }>;
    decisions: Array<{
      id: string;
      body: string;
      createdAt: string;
      author: { id: string; fullName: string };
    }>;
    tasks: WorkTaskSummary[];
  }>;
  notes: Array<{
    id: string;
    kind: "NOTE" | "MINUTE";
    body: string;
    createdAt: string;
    author: { id: string; fullName: string };
  }>;
  decisions: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; fullName: string };
  }>;
  attachments: WorkAttachment[];
}

export interface WorkSummary {
  upcomingMeetings: number;
  dueTasks: number;
  overdueTasks: number;
}
