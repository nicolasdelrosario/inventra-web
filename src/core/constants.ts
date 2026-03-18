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
