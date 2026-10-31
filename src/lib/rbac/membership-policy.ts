import { UserRole } from "@/core/constants";
import { ROLE_PERMISSIONS } from "@/lib/rbac/roles";

export function canGrantRole(actor: UserRole, requested: UserRole) {
  const permissions = new Set(ROLE_PERMISSIONS[actor]);
  return ROLE_PERMISSIONS[requested].every((permission) =>
    permissions.has(permission)
  );
}

export function preservesActiveAdministrator(
  administratorsBefore: number,
  wasActiveAdministrator: boolean,
  remainsActiveAdministrator: boolean
) {
  return (
    !wasActiveAdministrator ||
    remainsActiveAdministrator ||
    administratorsBefore > 1
  );
}
