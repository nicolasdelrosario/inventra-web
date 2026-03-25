export enum Permission {
  // Products
  CREATE_PRODUCT = "create_product",
  READ_PRODUCT = "read_product",
  UPDATE_PRODUCT = "update_product",
  DELETE_PRODUCT = "delete_product",

  // Categories
  CREATE_CATEGORY = "create_category",
  READ_CATEGORY = "read_category",
  UPDATE_CATEGORY = "update_category",
  DELETE_CATEGORY = "delete_category",

  // Units
  CREATE_UNIT = "create_unit",
  READ_UNIT = "read_unit",
  UPDATE_UNIT = "update_unit",
  DELETE_UNIT = "delete_unit",

  // Suppliers
  CREATE_SUPPLIER = "create_supplier",
  READ_SUPPLIER = "read_supplier",
  UPDATE_SUPPLIER = "update_supplier",
  DELETE_SUPPLIER = "delete_supplier",

  // Variants
  CREATE_VARIANT = "create_variant",
  READ_VARIANT = "read_variant",
  UPDATE_VARIANT = "update_variant",
  DELETE_VARIANT = "delete_variant",

  // Warehouses
  CREATE_WAREHOUSE = "create_warehouse",
  READ_WAREHOUSE = "read_warehouse",
  UPDATE_WAREHOUSE = "update_warehouse",
  DELETE_WAREHOUSE = "delete_warehouse",

  // Stock
  READ_STOCK = "read_stock",
  ADJUST_STOCK = "adjust_stock",
  TRANSFER_STOCK = "transfer_stock",

  // Batches
  CREATE_BATCH = "create_batch",
  READ_BATCH = "read_batch",
  UPDATE_BATCH = "update_batch",
  DELETE_BATCH = "delete_batch",

  // Movements
  CREATE_MOVEMENT = "create_movement",
  READ_MOVEMENT = "read_movement",

  // Orders
  CREATE_ORDER = "create_order",
  READ_ORDER = "read_order",
  UPDATE_ORDER = "update_order",
  DELETE_ORDER = "delete_order",
  APPROVE_ORDER = "approve_order",
  RECEIVE_ORDER = "receive_order",

  // Kardex
  READ_KARDEX = "read_kardex",

  // Alerts
  READ_ALERT = "read_alert",
  MANAGE_ALERT = "manage_alert",

  // Audit
  READ_AUDIT = "read_audit",

  // Reports
  VIEW_REPORTS = "view_reports",
  EXPORT_REPORTS = "export_reports",

  // Attachments
  UPLOAD_ATTACHMENT = "upload_attachment",
  DELETE_ATTACHMENT = "delete_attachment",

  // Custom Fields
  MANAGE_CUSTOM_FIELDS = "manage_custom_fields",

  // Users
  CREATE_USER = "create_user",
  READ_USER = "read_user",
  UPDATE_USER = "update_user",
  DELETE_USER = "delete_user",
  INVITE_USER = "invite_user",
  CHANGE_USER_ROLE = "change_user_role",
  TOGGLE_USER_STATUS = "toggle_user_status",

  // Company Settings
  MANAGE_COMPANY_SETTINGS = "manage_company_settings",
  READ_COMPANY_SETTINGS = "read_company_settings",
  READ_NOTIFICATIONS = "read_notifications",

  // Tags
  MANAGE_TAGS = "manage_tags",
  READ_TAGS = "read_tags",
}
