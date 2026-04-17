export const NO_VARIANT_ID = "00000000-0000-0000-0000-000000000000";
export const DEFAULT_LOCALE = "es-PE";

export const PEN_LOCALE = "es-PE";
export const PEN_CURRENCY = "PEN";
export const CENTS_PER_SOL = 100;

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

export type UserRoleType = (typeof USER_ROLES)[number];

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

export type TagEntityTypeType = (typeof TAG_ENTITY_TYPES)[number];

export const TAG_ENTITY_TYPE_LABEL: Record<TagEntityType, string> = {
  [TagEntityType.PRODUCT]: "Producto",
  [TagEntityType.SUPPLIER]: "Proveedor",
  [TagEntityType.CATEGORY]: "Categoría",
  [TagEntityType.USER]: "Usuario",
  [TagEntityType.COMPANY]: "Empresa",
};

export const DATABASE_PREFIX = "table";
