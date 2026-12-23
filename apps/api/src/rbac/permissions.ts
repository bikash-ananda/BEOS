export const PERMISSION_KEYS = {
  workspaceAccess: 'workspace.access',
  usersManage: 'users.manage',
  rolesManage: 'roles.manage',
  branchesManage: 'branches.manage',
  departmentsManage: 'departments.manage',
  invitationsManage: 'invitations.manage',
  auditRead: 'audit.read',
  filesRead: 'files.read',
  filesUpload: 'files.upload',
  communicationRead: 'communication.read',
  communicationWrite: 'communication.write',
  communicationManage: 'communication.manage',
  announcementsManage: 'announcements.manage',
  meetingsRead: 'meetings.read',
  meetingsWrite: 'meetings.write',
  meetingsManage: 'meetings.manage',
  tasksRead: 'tasks.read',
  tasksWrite: 'tasks.write',
  tasksManage: 'tasks.manage',
  customersRead: 'customers.read',
  customersWrite: 'customers.write',
  customersManage: 'customers.manage',
  productsRead: 'products.read',
  productsWrite: 'products.write',
  productsManage: 'products.manage',
  productsCatalogueManage: 'products.catalogue.manage',
  inventoryRead: 'inventory.read',
  inventoryWrite: 'inventory.write',
  inventoryManage: 'inventory.manage',
  procurementRead: 'procurement.read',
  procurementWrite: 'procurement.write',
  procurementApprove: 'procurement.approve',
  ordersRead: 'orders.read',
  ordersManage: 'orders.manage',
  projectsRead: 'projects.read',
  projectsWrite: 'projects.write',
  projectsManage: 'projects.manage',
  projectsFinance: 'projects.finance',
  projectsApprove: 'projects.approve',
  enquiriesManage: 'enquiries.manage',
  quotationsRead: 'quotations.read',
  quotationsWrite: 'quotations.write',
  quotationsApprove: 'quotations.approve',
  quotationsManage: 'quotations.manage',
  websiteContentManage: 'website-content.manage',
  accountingRead: 'accounting.read',
  accountingWrite: 'accounting.write',
  accountingApprove: 'accounting.approve',
  hrRead: 'hr.read',
  hrManage: 'hr.manage',
  hrCompensation: 'hr.compensation',
  knowledgeRead: 'knowledge.read',
  knowledgeManage: 'knowledge.manage',
  agentsUse: 'agents.use',
} as const;

export type PermissionKey =
  (typeof PERMISSION_KEYS)[keyof typeof PERMISSION_KEYS];

export const SYSTEM_PERMISSIONS: ReadonlyArray<{
  key: PermissionKey;
  description: string;
}> = [
  { key: PERMISSION_KEYS.workspaceAccess, description: 'Access the workspace' },
  { key: PERMISSION_KEYS.usersManage, description: 'Manage employee accounts' },
  {
    key: PERMISSION_KEYS.rolesManage,
    description: 'Manage roles and permissions',
  },
  { key: PERMISSION_KEYS.branchesManage, description: 'Manage branches' },
  { key: PERMISSION_KEYS.departmentsManage, description: 'Manage departments' },
  { key: PERMISSION_KEYS.invitationsManage, description: 'Invite employees' },
  { key: PERMISSION_KEYS.auditRead, description: 'Read audit records' },
  { key: PERMISSION_KEYS.filesRead, description: 'Read workspace files' },
  { key: PERMISSION_KEYS.filesUpload, description: 'Upload workspace files' },
  {
    key: PERMISSION_KEYS.communicationRead,
    description: 'Read workspace communication',
  },
  {
    key: PERMISSION_KEYS.communicationWrite,
    description: 'Participate in workspace communication',
  },
  {
    key: PERMISSION_KEYS.communicationManage,
    description: 'Manage workspace communication',
  },
  {
    key: PERMISSION_KEYS.announcementsManage,
    description: 'Publish workspace announcements',
  },
  { key: PERMISSION_KEYS.meetingsRead, description: 'Read assigned meetings' },
  {
    key: PERMISSION_KEYS.meetingsWrite,
    description: 'Participate in meetings',
  },
  { key: PERMISSION_KEYS.meetingsManage, description: 'Manage meetings' },
  { key: PERMISSION_KEYS.tasksRead, description: 'Read assigned tasks' },
  { key: PERMISSION_KEYS.tasksWrite, description: 'Participate in tasks' },
  { key: PERMISSION_KEYS.tasksManage, description: 'Manage tasks' },
  { key: PERMISSION_KEYS.customersRead, description: 'Read customers' },
  {
    key: PERMISSION_KEYS.customersWrite,
    description: 'Create and edit customers',
  },
  {
    key: PERMISSION_KEYS.customersManage,
    description: 'Deactivate and block customers',
  },
  {
    key: PERMISSION_KEYS.productsRead,
    description: 'Read product catalogue and inventory details',
  },
  {
    key: PERMISSION_KEYS.productsWrite,
    description: 'Create and edit product catalogue records',
  },
  {
    key: PERMISSION_KEYS.productsManage,
    description: 'Manage product master data and product documents',
  },
  {
    key: PERMISSION_KEYS.productsCatalogueManage,
    description:
      'Publish, unpublish, activate and remove products from the public catalogue',
  },
  {
    key: PERMISSION_KEYS.inventoryRead,
    description: 'Read warehouse stock and inventory movements',
  },
  {
    key: PERMISSION_KEYS.inventoryWrite,
    description: 'Receive, reserve and transfer stock',
  },
  {
    key: PERMISSION_KEYS.inventoryManage,
    description: 'Manage warehouses and stock adjustments',
  },
  {
    key: PERMISSION_KEYS.procurementRead,
    description: 'Read suppliers and purchase orders',
  },
  {
    key: PERMISSION_KEYS.procurementWrite,
    description: 'Create suppliers and draft purchase orders',
  },
  {
    key: PERMISSION_KEYS.procurementApprove,
    description: 'Place and approve purchase orders',
  },
  {
    key: PERMISSION_KEYS.ordersRead,
    description: 'Read customer sales orders',
  },
  {
    key: PERMISSION_KEYS.ordersManage,
    description: 'Manage customer order fulfilment status',
  },
  {
    key: PERMISSION_KEYS.projectsRead,
    description: 'Read projects you belong to',
  },
  {
    key: PERMISSION_KEYS.projectsWrite,
    description: 'Create and edit projects, milestones and members',
  },
  {
    key: PERMISSION_KEYS.projectsManage,
    description: 'Manage all projects, status and archive',
  },
  {
    key: PERMISSION_KEYS.projectsFinance,
    description: 'View and enter project budgets, costs and revenue',
  },
  {
    key: PERMISSION_KEYS.projectsApprove,
    description: 'Approve or reject project expenses',
  },
  {
    key: PERMISSION_KEYS.enquiriesManage,
    description: 'View and triage website enquiries',
  },
  {
    key: PERMISSION_KEYS.quotationsRead,
    description: 'Read customer quotations',
  },
  {
    key: PERMISSION_KEYS.quotationsWrite,
    description:
      'Create and edit draft quotations and submit them for approval',
  },
  {
    key: PERMISSION_KEYS.quotationsApprove,
    description: 'Approve or reject quotations before they are sent',
  },
  {
    key: PERMISSION_KEYS.quotationsManage,
    description: 'Record customer acceptance or decline of sent quotations',
  },
  {
    key: PERMISSION_KEYS.websiteContentManage,
    description: 'Manage public website team profiles, projects, and media',
  },
  {
    key: PERMISSION_KEYS.accountingRead,
    description: 'View company accounts, invoices, payments, and expenses',
  },
  {
    key: PERMISSION_KEYS.accountingWrite,
    description: 'Create and update accounting records',
  },
  {
    key: PERMISSION_KEYS.accountingApprove,
    description: 'Approve accounting expenses and payments',
  },
  {
    key: PERMISSION_KEYS.hrRead,
    description: 'View employee records and leave requests',
  },
  {
    key: PERMISSION_KEYS.hrManage,
    description: 'Manage employee records and leave approvals',
  },
  {
    key: PERMISSION_KEYS.hrCompensation,
    description: 'View employee compensation and payroll records',
  },
  {
    key: PERMISSION_KEYS.knowledgeRead,
    description: 'Read scoped company knowledge',
  },
  {
    key: PERMISSION_KEYS.knowledgeManage,
    description: 'Manage company knowledge documents',
  },
  {
    key: PERMISSION_KEYS.agentsUse,
    description: 'Use permission-scoped internal AI agents',
  },
];

const allPermissions = SYSTEM_PERMISSIONS.map(({ key }) => key);

export const SYSTEM_ROLES: ReadonlyArray<{
  name: string;
  description: string;
  permissions: readonly PermissionKey[];
}> = [
  {
    name: 'Super Admin',
    description: 'Full BEOS administration access',
    permissions: allPermissions,
  },
  {
    name: 'Director',
    description: 'Company-wide management access',
    permissions: allPermissions,
  },
  {
    name: 'Manager',
    description: 'Workspace and employee administration access',
    permissions: [
      PERMISSION_KEYS.agentsUse,
      PERMISSION_KEYS.workspaceAccess,
      PERMISSION_KEYS.usersManage,
      PERMISSION_KEYS.invitationsManage,
      PERMISSION_KEYS.filesRead,
      PERMISSION_KEYS.filesUpload,
      PERMISSION_KEYS.communicationRead,
      PERMISSION_KEYS.communicationWrite,
      PERMISSION_KEYS.communicationManage,
      PERMISSION_KEYS.announcementsManage,
      PERMISSION_KEYS.meetingsRead,
      PERMISSION_KEYS.meetingsWrite,
      PERMISSION_KEYS.meetingsManage,
      PERMISSION_KEYS.tasksRead,
      PERMISSION_KEYS.tasksWrite,
      PERMISSION_KEYS.tasksManage,
      PERMISSION_KEYS.customersRead,
      PERMISSION_KEYS.customersWrite,
      PERMISSION_KEYS.productsRead,
      PERMISSION_KEYS.productsWrite,
      PERMISSION_KEYS.productsManage,
      PERMISSION_KEYS.inventoryRead,
      PERMISSION_KEYS.inventoryWrite,
      PERMISSION_KEYS.inventoryManage,
      PERMISSION_KEYS.procurementRead,
      PERMISSION_KEYS.procurementWrite,
      PERMISSION_KEYS.procurementApprove,
      PERMISSION_KEYS.ordersRead,
      PERMISSION_KEYS.ordersManage,
      PERMISSION_KEYS.projectsRead,
      PERMISSION_KEYS.projectsWrite,
      PERMISSION_KEYS.projectsFinance,
      PERMISSION_KEYS.projectsApprove,
      PERMISSION_KEYS.knowledgeRead,
      PERMISSION_KEYS.knowledgeManage,
      PERMISSION_KEYS.enquiriesManage,
      PERMISSION_KEYS.quotationsRead,
      PERMISSION_KEYS.quotationsWrite,
      PERMISSION_KEYS.quotationsApprove,
      PERMISSION_KEYS.quotationsManage,
    ],
  },
  {
    name: 'Inventory Manager',
    description: 'Manage warehouse stock, receiving and transfers',
    permissions: [
      PERMISSION_KEYS.workspaceAccess,
      PERMISSION_KEYS.agentsUse,
      PERMISSION_KEYS.productsRead,
      PERMISSION_KEYS.productsWrite,
      PERMISSION_KEYS.productsCatalogueManage,
      PERMISSION_KEYS.inventoryRead,
      PERMISSION_KEYS.inventoryWrite,
      PERMISSION_KEYS.inventoryManage,
      PERMISSION_KEYS.procurementRead,
    ],
  },
  {
    name: 'Procurement Manager',
    description: 'Manage supplier purchasing and purchase approvals',
    permissions: [
      PERMISSION_KEYS.workspaceAccess,
      PERMISSION_KEYS.agentsUse,
      PERMISSION_KEYS.productsRead,
      PERMISSION_KEYS.inventoryRead,
      PERMISSION_KEYS.procurementRead,
      PERMISSION_KEYS.procurementWrite,
      PERMISSION_KEYS.procurementApprove,
    ],
  },
  ...['Accountant', 'Engineer', 'Storekeeper', 'Technician', 'HR', 'Sales'].map(
    (name) => ({
      name,
      description: `${name} workspace access`,
      permissions: [
        PERMISSION_KEYS.workspaceAccess,
        PERMISSION_KEYS.filesRead,
        PERMISSION_KEYS.filesUpload,
        PERMISSION_KEYS.communicationRead,
        PERMISSION_KEYS.communicationWrite,
        PERMISSION_KEYS.meetingsRead,
        PERMISSION_KEYS.meetingsWrite,
        PERMISSION_KEYS.tasksRead,
        PERMISSION_KEYS.tasksWrite,
        PERMISSION_KEYS.agentsUse,
        PERMISSION_KEYS.knowledgeRead,
        ...(name === 'Accountant'
          ? [
              PERMISSION_KEYS.projectsRead,
              PERMISSION_KEYS.projectsFinance,
              PERMISSION_KEYS.projectsApprove,
              PERMISSION_KEYS.accountingRead,
              PERMISSION_KEYS.accountingWrite,
              PERMISSION_KEYS.accountingApprove,
              PERMISSION_KEYS.procurementRead,
              PERMISSION_KEYS.ordersRead,
              PERMISSION_KEYS.quotationsRead,
              PERMISSION_KEYS.quotationsApprove,
            ]
          : []),
        ...(name === 'HR'
          ? [PERMISSION_KEYS.hrRead, PERMISSION_KEYS.hrManage]
          : []),
        ...(name === 'Engineer' ||
        name === 'Storekeeper' ||
        name === 'Technician'
          ? [PERMISSION_KEYS.projectsRead]
          : []),
        ...(name === 'Engineer' || name === 'Technician'
          ? [PERMISSION_KEYS.productsRead, PERMISSION_KEYS.inventoryRead]
          : []),
        ...(name === 'Storekeeper'
          ? [
              PERMISSION_KEYS.productsRead,
              PERMISSION_KEYS.productsWrite,
              PERMISSION_KEYS.productsCatalogueManage,
              PERMISSION_KEYS.inventoryRead,
              PERMISSION_KEYS.inventoryWrite,
              PERMISSION_KEYS.procurementRead,
            ]
          : []),
        ...(name === 'Sales'
          ? [
              PERMISSION_KEYS.productsRead,
              PERMISSION_KEYS.productsWrite,
              PERMISSION_KEYS.ordersRead,
              PERMISSION_KEYS.customersRead,
              PERMISSION_KEYS.customersWrite,
              PERMISSION_KEYS.enquiriesManage,
              PERMISSION_KEYS.quotationsRead,
              PERMISSION_KEYS.quotationsWrite,
              PERMISSION_KEYS.projectsRead,
              PERMISSION_KEYS.projectsWrite,
            ]
          : []),
      ],
    }),
  ),
];
