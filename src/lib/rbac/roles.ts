import { UserRole } from "@/core/constants";

import { Permission } from "./permissions";

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  // Super Admin: All permissions (manages all companies)
  [UserRole.SUPER_ADMIN]: Object.values(Permission),

  // Admin: All permissions within their company
  [UserRole.ADMIN]: Object.values(Permission),

  // Manager: Full operations, reports; NO user management or company configuration
  [UserRole.MANAGER]: [
    // Products
    Permission.CREATE_PRODUCT,
    Permission.READ_PRODUCT,
    Permission.UPDATE_PRODUCT,
    Permission.DELETE_PRODUCT,

    // Categories
    Permission.CREATE_CATEGORY,
    Permission.READ_CATEGORY,
    Permission.UPDATE_CATEGORY,
    Permission.DELETE_CATEGORY,

    // Units
    Permission.CREATE_UNIT,
    Permission.READ_UNIT,
    Permission.UPDATE_UNIT,
    Permission.DELETE_UNIT,

    // Suppliers
    Permission.CREATE_SUPPLIER,
    Permission.READ_SUPPLIER,
    Permission.UPDATE_SUPPLIER,
    Permission.DELETE_SUPPLIER,

    // Variants
    Permission.CREATE_VARIANT,
    Permission.READ_VARIANT,
    Permission.UPDATE_VARIANT,
    Permission.DELETE_VARIANT,

    // Warehouses
    Permission.READ_WAREHOUSE,
    Permission.UPDATE_WAREHOUSE,

    // Stock
    Permission.READ_STOCK,
    Permission.ADJUST_STOCK,
    Permission.TRANSFER_STOCK,

    // Batches
    Permission.CREATE_BATCH,
    Permission.READ_BATCH,
    Permission.UPDATE_BATCH,
    Permission.DELETE_BATCH,

    // Movements
    Permission.CREATE_MOVEMENT,
    Permission.READ_MOVEMENT,

    // Orders
    Permission.CREATE_ORDER,
    Permission.READ_ORDER,
    Permission.UPDATE_ORDER,
    Permission.APPROVE_ORDER,
    Permission.RECEIVE_ORDER,

    // Alerts
    Permission.READ_ALERT,
    Permission.MANAGE_ALERT,
    Permission.READ_NOTIFICATIONS,

    // Reports
    Permission.VIEW_REPORTS,
    Permission.EXPORT_REPORTS,

    // Attachments
    Permission.UPLOAD_ATTACHMENT,
    Permission.DELETE_ATTACHMENT,

    // Custom fields
    Permission.MANAGE_CUSTOM_FIELDS,

    // Users — read-only
    Permission.READ_USER,

    // Config empresa — read-only
    Permission.READ_COMPANY_SETTINGS,

    // Audit
    Permission.READ_AUDIT,
  ],

  // Clerk: Daily operations (stock, orders, receipts); NO configuration changes
  [UserRole.CLERK]: [
    // Products
    Permission.READ_PRODUCT,

    // Categories
    Permission.READ_CATEGORY,

    // Units
    Permission.READ_UNIT,

    // Suppliers
    Permission.READ_SUPPLIER,

    // Variants
    Permission.READ_VARIANT,

    // Warehouses
    Permission.READ_WAREHOUSE,

    // Stock
    Permission.READ_STOCK,
    Permission.TRANSFER_STOCK,

    // Batches
    Permission.CREATE_BATCH,
    Permission.READ_BATCH,
    Permission.UPDATE_BATCH,

    // Movements
    Permission.CREATE_MOVEMENT,
    Permission.READ_MOVEMENT,

    // Purchase orders
    Permission.CREATE_ORDER,
    Permission.READ_ORDER,
    Permission.UPDATE_ORDER,
    Permission.RECEIVE_ORDER,

    // Alerts
    Permission.READ_ALERT,
    Permission.READ_NOTIFICATIONS,

    // Attachments
    Permission.UPLOAD_ATTACHMENT,
  ],

  // Viewer: Read-only access to all data
  [UserRole.VIEWER]: [
    Permission.READ_PRODUCT,
    Permission.READ_CATEGORY,
    Permission.READ_UNIT,
    Permission.READ_SUPPLIER,
    Permission.READ_VARIANT,
    Permission.READ_WAREHOUSE,
    Permission.READ_STOCK,
    Permission.READ_BATCH,
    Permission.READ_MOVEMENT,
    Permission.READ_ORDER,
    Permission.READ_ALERT,
    Permission.READ_NOTIFICATIONS,
    Permission.VIEW_REPORTS,
    Permission.READ_COMPANY_SETTINGS,
  ],
};

/** Verify if a role has a specific permission */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/** Verify if a role has ALL the specified permissions */
export function hasAllPermissions(
  role: UserRole,
  permissions: Permission[]
): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

/** Verify if a role has ANY of the specified permissions */
export function hasAnyPermission(
  role: UserRole,
  permissions: Permission[]
): boolean {
  return permissions.some((p) => hasPermission(role, p));
}
