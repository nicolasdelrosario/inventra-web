import { UserRole } from "@/core/constants";

export enum ActionPermission {
  // Products
  EDIT_PRODUCT = "edit_product",
  DELETE_PRODUCT = "delete_product",
  ADD_PRODUCT_IMAGE = "add_product_image",

  // Warehouses
  CREATE_WAREHOUSE = "create_warehouse",
  EDIT_WAREHOUSE = "edit_warehouse",
  DELETE_WAREHOUSE = "delete_warehouse",

  // Stock
  ADJUST_STOCK = "adjust_stock",
  TRANSFER_STOCK = "transfer_stock",

  // Batches
  EDIT_BATCH = "edit_batch",
  DELETE_BATCH = "delete_batch",

  // Movements
  CREATE_ENTRY = "create_entry",
  CREATE_EXIT = "create_exit",
  CREATE_TRANSFER = "create_transfer",
  CREATE_ADJUSTMENT = "create_adjustment",

  // Orders
  EDIT_ORDER = "edit_order",
  DELETE_ORDER = "delete_order",
  APPROVE_ORDER = "approve_order",
  RECEIVE_ORDER = "receive_order",
  CANCEL_ORDER = "cancel_order",

  // Suppliers
  EDIT_SUPPLIER = "edit_supplier",
  DELETE_SUPPLIER = "delete_supplier",

  // Users
  INVITE_USER = "invite_user",
  EDIT_USER = "edit_user",
  DELETE_USER = "delete_user",
  CHANGE_USER_ROLE = "change_user_role",
  TOGGLE_USER_STATUS = "toggle_user_status",

  // Reports
  EXPORT_REPORT = "export_report",

  // Audit
  VIEW_AUDIT = "view_audit",

  // Configuration
  EDIT_COMPANY_SETTINGS = "edit_company_settings",
  MANAGE_CUSTOM_FIELDS = "manage_custom_fields",
  MANAGE_ALERTS = "manage_alerts",

  // Attachments
  UPLOAD_ATTACHMENT = "upload_attachment",
  DELETE_ATTACHMENT = "delete_attachment",
}

// Optional context for business rules
export interface ActionContext {
  currentUserId: string;
  userRole: UserRole;
  resourceCreatedById?: string; // Who created the resource?
  resourceCompanyId?: string; // Company of the resource
  userCompanyId?: string; // Company of the user
  orderStatus?: "draft" | "sent" | "partial" | "completed" | "cancelled";
}

// Allowed actions per role
const ROLE_ACTION_PERMISSIONS: Record<UserRole, ActionPermission[]> = {
  [UserRole.SUPER_ADMIN]: Object.values(ActionPermission),

  [UserRole.ADMIN]: Object.values(ActionPermission),

  [UserRole.MANAGER]: [
    ActionPermission.EDIT_PRODUCT,
    ActionPermission.DELETE_PRODUCT,
    ActionPermission.ADD_PRODUCT_IMAGE,
    ActionPermission.EDIT_WAREHOUSE,
    ActionPermission.ADJUST_STOCK,
    ActionPermission.TRANSFER_STOCK,
    ActionPermission.EDIT_BATCH,
    ActionPermission.DELETE_BATCH,
    ActionPermission.CREATE_ENTRY,
    ActionPermission.CREATE_EXIT,
    ActionPermission.CREATE_TRANSFER,
    ActionPermission.CREATE_ADJUSTMENT,
    ActionPermission.EDIT_ORDER,
    ActionPermission.APPROVE_ORDER,
    ActionPermission.RECEIVE_ORDER,
    ActionPermission.CANCEL_ORDER,
    ActionPermission.EDIT_SUPPLIER,
    ActionPermission.EXPORT_REPORT,
    ActionPermission.VIEW_AUDIT,
    ActionPermission.MANAGE_CUSTOM_FIELDS,
    ActionPermission.MANAGE_ALERTS,
    ActionPermission.UPLOAD_ATTACHMENT,
    ActionPermission.DELETE_ATTACHMENT,
  ],

  [UserRole.CLERK]: [
    ActionPermission.ADD_PRODUCT_IMAGE,
    ActionPermission.TRANSFER_STOCK,
    ActionPermission.EDIT_BATCH,
    ActionPermission.CREATE_ENTRY,
    ActionPermission.CREATE_EXIT,
    ActionPermission.CREATE_TRANSFER,
    ActionPermission.EDIT_ORDER,
    ActionPermission.RECEIVE_ORDER,
    ActionPermission.UPLOAD_ATTACHMENT,
  ],

  [UserRole.VIEWER]: [],
};

// Main Function: Can this role perform this action?
export function hasActionPermission(
  role: UserRole,
  action: ActionPermission,
  context?: ActionContext
): boolean {
  const allowed = ROLE_ACTION_PERMISSIONS[role] ?? [];

  if (!allowed.includes(action)) return false;

  // Rule: Clerk can only edit orders they created and if they haven't been approved/completed
  if (role === UserRole.CLERK && context) {
    if (action === ActionPermission.EDIT_ORDER) {
      const isOwner = context.resourceCreatedById === context.currentUserId;
      const isEditable = ["draft", "sent"].includes(context.orderStatus ?? "");
      return isOwner && isEditable;
    }
  }

  // Rule: No one can delete completed or cancelled orders
  if (action === ActionPermission.DELETE_ORDER && context) {
    if (["completed", "cancelled"].includes(context.orderStatus ?? "")) {
      return false;
    }
  }

  // Rule: Only Admin/SuperAdmin can approve orders
  //    (Manager can also; already included in the list. Clerk cannot.)
  if (action === ActionPermission.APPROVE_ORDER) {
    return [UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.MANAGER].includes(
      role
    );
  }

  return true;
}
