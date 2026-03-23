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

export const DATABASE_PREFIX = "table";
