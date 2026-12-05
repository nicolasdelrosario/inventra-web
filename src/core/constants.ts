export const DEFAULT_LOCALE = "es-PE";

export const PEN_LOCALE = "es-PE";
export const PEN_CURRENCY = "PEN";
export const CENTS_PER_SOL = 100;

export const DATABASE_PREFIX = "table";
export const SIDEBAR_COOKIE_NAME = "sidebar_state";

export const WHATSAPP_URL = "https://wa.me/51913621524";

export const WA_MSG_COMENZAR =
  "Hola, me interesa comenzar con Inventra. ¿Cuáles son los pasos?";

export const WA_MSG_CONSULTAR =
  "Hola, tengo una consulta sobre el sistema de inventario Inventra. ¿Me pueden ayudar?";

export enum UserRole {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  MANAGER = "manager",
  CLERK = "clerk",
  VIEWER = "viewer",
}

export const USER_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.ADMIN,
  UserRole.MANAGER,
  UserRole.CLERK,
  UserRole.VIEWER,
] as const;

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "Super administrador",
  [UserRole.ADMIN]: "Administrador",
  [UserRole.MANAGER]: "Encargado",
  [UserRole.CLERK]: "Empleado",
  [UserRole.VIEWER]: "Solo lectura",
};

export enum TagEntityType {
  PRODUCT = "product",
  SUPPLIER = "supplier",
  CATEGORY = "category",
  USER = "user",
  COMPANY = "company",
}

export const TAG_ENTITY_TYPES = [
  TagEntityType.PRODUCT,
  TagEntityType.SUPPLIER,
  TagEntityType.CATEGORY,
  TagEntityType.USER,
  TagEntityType.COMPANY,
] as const;

export const TAG_ENTITY_TYPE_LABEL: Record<TagEntityType, string> = {
  [TagEntityType.PRODUCT]: "Producto",
  [TagEntityType.SUPPLIER]: "Proveedor",
  [TagEntityType.CATEGORY]: "Categoría",
  [TagEntityType.USER]: "Usuario",
  [TagEntityType.COMPANY]: "Empresa",
};

export const MAX_INVENTORY_QUANTITY = 2_147_483_647;

export enum MovementType {
  ENTRY = "entry",
  EXIT = "exit",
  TRANSFER = "transfer",
}

export const MOVEMENT_TYPES = [
  MovementType.ENTRY,
  MovementType.EXIT,
  MovementType.TRANSFER,
] as const;

export const MOVEMENT_TYPE_LABEL: Record<MovementType, string> = {
  [MovementType.ENTRY]: "Entrada",
  [MovementType.EXIT]: "Salida",
  [MovementType.TRANSFER]: "Transferencia",
};

export enum MovementReason {
  PURCHASE = "purchase",
  SALE = "sale",
  RETURN = "return",
  DAMAGE = "damage",
  LOSS = "loss",
  ADJUSTMENT = "adjustment",
  MANUAL = "manual",
}

export const MOVEMENT_REASONS = [
  MovementReason.PURCHASE,
  MovementReason.SALE,
  MovementReason.RETURN,
  MovementReason.DAMAGE,
  MovementReason.LOSS,
  MovementReason.ADJUSTMENT,
  MovementReason.MANUAL,
] as const;

export const MOVEMENT_REASON_LABEL: Record<MovementReason, string> = {
  [MovementReason.PURCHASE]: "Compra",
  [MovementReason.SALE]: "Venta",
  [MovementReason.RETURN]: "Devolución",
  [MovementReason.DAMAGE]: "Daño",
  [MovementReason.LOSS]: "Pérdida",
  [MovementReason.ADJUSTMENT]: "Ajuste",
  [MovementReason.MANUAL]: "Manual",
};

export const MOVEMENT_TYPE_REASONS: Record<
  MovementType,
  readonly MovementReason[]
> = {
  [MovementType.ENTRY]: [
    MovementReason.PURCHASE,
    MovementReason.RETURN,
    MovementReason.ADJUSTMENT,
  ],
  [MovementType.EXIT]: [
    MovementReason.SALE,
    MovementReason.DAMAGE,
    MovementReason.LOSS,
    MovementReason.ADJUSTMENT,
  ],
  [MovementType.TRANSFER]: [MovementReason.MANUAL],
};

export const MOVEMENT_TYPE_DEFAULT_REASON: Record<
  MovementType,
  MovementReason
> = {
  [MovementType.ENTRY]: MovementReason.PURCHASE,
  [MovementType.EXIT]: MovementReason.SALE,
  [MovementType.TRANSFER]: MovementReason.MANUAL,
};

export enum PurchaseOrderStatus {
  DRAFT = "draft",
  SENT = "sent",
  PARTIAL = "partial",
  RECEIVED = "received",
  CANCELLED = "cancelled",
}

export const PURCHASE_ORDER_STATUSES = [
  PurchaseOrderStatus.DRAFT,
  PurchaseOrderStatus.SENT,
  PurchaseOrderStatus.PARTIAL,
  PurchaseOrderStatus.RECEIVED,
  PurchaseOrderStatus.CANCELLED,
] as const;

export const PURCHASE_ORDER_STATUSES_LABEL: Record<
  PurchaseOrderStatus,
  string
> = {
  [PurchaseOrderStatus.DRAFT]: "Borrador",
  [PurchaseOrderStatus.SENT]: "Enviado",
  [PurchaseOrderStatus.PARTIAL]: "Parcial",
  [PurchaseOrderStatus.RECEIVED]: "Recibido",
  [PurchaseOrderStatus.CANCELLED]: "Cancelado",
};
