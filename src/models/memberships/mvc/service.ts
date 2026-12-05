import bcrypt from "bcryptjs";
import {
  and,
  type AnyColumn,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
} from "drizzle-orm";

import { UserRole } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import type { Session } from "@/core/session";
import { filterColumns } from "@/lib/filter-columns";
import { filterDateColumn } from "@/lib/filter-date-column";
import {
  canGrantRole,
  preservesActiveAdministrator,
} from "@/lib/rbac/membership-policy";
import { Permission } from "@/lib/rbac/permissions";
import { ROLE_PERMISSIONS } from "@/lib/rbac/roles";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { MembershipSelectionChangedError } from "@/models/memberships/errors";
import {
  CreateMemberSchema,
  GetMembersSchema,
  UpdateMemberSchema,
} from "@/models/memberships/schemas";
import { db, readSnapshot } from "@/server/db";
import { companies, memberships, users } from "@/server/db/schema";
import type { ExtendedColumnFilter } from "@/types/data-table";

type MembershipActor = Pick<Session, "userId" | "sessionVersion">;
const publicFilterColumns = [
  "name",
  "paternalLastName",
  "maternalLastName",
  "email",
  "createdAt",
  "role",
  "isActive",
  "joinedAt",
] as const;
const membershipFilterColumns = new Set(["role", "isActive", "joinedAt"]);
const adminRoles = [UserRole.SUPER_ADMIN, UserRole.ADMIN];
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function requireActorPermission(role: UserRole, permission: Permission) {
  if (!ROLE_PERMISSIONS[role].includes(permission))
    throw new ServiceError("No tienes permiso para realizar esta acción");
}

async function lockAndValidateActor(
  tx: Transaction,
  companyId: string,
  actor: MembershipActor
) {
  const [company] = await tx
    .select({ id: companies.id, isActive: companies.isActive })
    .from(companies)
    .where(eq(companies.id, companyId))
    .for("update");
  const [user] = await tx
    .select({
      id: users.id,
      isActive: users.isActive,
      sessionVersion: users.sessionVersion,
    })
    .from(users)
    .where(eq(users.id, actor.userId))
    .for("update");
  const [membership] = await tx
    .select({ role: memberships.role, isActive: memberships.isActive })
    .from(memberships)
    .where(
      and(
        eq(memberships.companyId, companyId),
        eq(memberships.userId, actor.userId)
      )
    );
  if (
    !company?.isActive ||
    !user?.isActive ||
    user.sessionVersion !== actor.sessionVersion ||
    !membership?.isActive
  )
    throw new ServiceError("Sesión o membresía no vigente");
  return membership.role;
}

async function activeAdministratorCount(tx: Transaction, companyId: string) {
  const [result] = await tx
    .select({ count: count() })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(
      and(
        eq(memberships.companyId, companyId),
        eq(memberships.isActive, true),
        eq(users.isActive, true),
        inArray(memberships.role, adminRoles)
      )
    );
  return result?.count ?? 0;
}

function safeUser(user: typeof users.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    paternalLastName: user.paternalLastName,
    maternalLastName: user.maternalLastName,
    email: user.email,
    avatar: user.avatar,
  };
}

export abstract class MembershipsService {
  static async get(companyId: string) {
    return db
      .select({
        id: users.id,
        name: users.name,
        paternalLastName: users.paternalLastName,
        maternalLastName: users.maternalLastName,
        email: users.email,
        avatar: users.avatar,
        role: memberships.role,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .where(
        and(
          eq(memberships.companyId, companyId),
          eq(memberships.isActive, true),
          eq(users.isActive, true)
        )
      )
      .orderBy(asc(users.name));
  }

  static async getAll(companyId: string, input: GetMembersSchema) {
    const advanced =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";
    const filters = advanced ? input.filters : [];
    if (
      filters.some(
        (filter) =>
          !publicFilterColumns.includes(
            filter.id as (typeof publicFilterColumns)[number]
          )
      )
    )
      throw new ServiceError("Filtro de miembro inválido");
    const allowedSort = new Set([
      ...publicFilterColumns,
      "role",
      "isActive",
      "joinedAt",
    ]);
    if (input.sort.some((sort) => !allowedSort.has(sort.id)))
      throw new ServiceError("Orden de miembros inválido");
    const advancedConditions = filters
      .map((filter) => {
        if (membershipFilterColumns.has(filter.id)) {
          const membershipFilter = {
            ...filter,
            id: filter.id === "joinedAt" ? "createdAt" : filter.id,
          } as unknown as ExtendedColumnFilter<typeof memberships>;
          return filterColumns({
            table: memberships,
            filters: [membershipFilter],
            joinOperator: "and",
          });
        }
        return filterColumns({
          table: users,
          filters: [filter as unknown as ExtendedColumnFilter<typeof users>],
          joinOperator: "and",
        });
      })
      .filter((condition) => condition !== undefined);
    const advancedWhere =
      input.joinOperator === "or"
        ? or(...advancedConditions)
        : and(...advancedConditions);
    const where = advanced
      ? and(eq(memberships.companyId, companyId), advancedWhere)
      : and(
          eq(memberships.companyId, companyId),
          input.name ? ilike(users.name, `%${input.name}%`) : undefined,
          input.paternalLastName
            ? ilike(users.paternalLastName, `%${input.paternalLastName}%`)
            : undefined,
          input.maternalLastName
            ? ilike(users.maternalLastName, `%${input.maternalLastName}%`)
            : undefined,
          input.email ? ilike(users.email, `%${input.email}%`) : undefined,
          input.role ? eq(memberships.role, input.role) : undefined,
          input.isActive
            ? eq(memberships.isActive, input.isActive === "true")
            : undefined,
          filterDateColumn(memberships.createdAt, "isBetween", input.joinedAt),
          filterDateColumn(users.createdAt, "isBetween", input.createdAt)
        );
    const orderBy = input.sort.length
      ? input.sort.map(({ id, desc: descending }) => {
          const sortId = id as string;
          const column =
            sortId === "role"
              ? memberships.role
              : sortId === "isActive"
                ? memberships.isActive
                : sortId === "joinedAt"
                  ? memberships.createdAt
                  : users[id as keyof typeof users];
          return descending
            ? desc(column as AnyColumn)
            : asc(column as AnyColumn);
        })
      : [desc(users.createdAt)];
    return readSnapshot(async (tx) => {
      const data = await tx
        .select({
          id: users.id,
          name: users.name,
          paternalLastName: users.paternalLastName,
          maternalLastName: users.maternalLastName,
          email: users.email,
          avatar: users.avatar,
          role: memberships.role,
          isActive: memberships.isActive,
          joinedAt: memberships.createdAt,
          createdAt: users.createdAt,
        })
        .from(memberships)
        .innerJoin(users, eq(users.id, memberships.userId))
        .where(where)
        .limit(input.perPage)
        .offset((input.page - 1) * input.perPage)
        .orderBy(...orderBy, asc(memberships.id));
      const [total] = await tx
        .select({ count: count() })
        .from(memberships)
        .innerJoin(users, eq(users.id, memberships.userId))
        .where(where);
      return {
        data,
        pageCount: Math.ceil((total?.count ?? 0) / input.perPage),
      };
    });
  }

  static async getById(companyId: string, userId: string) {
    const [result] = await db
      .select({
        id: users.id,
        name: users.name,
        paternalLastName: users.paternalLastName,
        maternalLastName: users.maternalLastName,
        email: users.email,
        avatar: users.avatar,
        role: memberships.role,
        isActive: memberships.isActive,
        joinedAt: memberships.createdAt,
        companyId: companies.id,
        companyName: companies.name,
      })
      .from(memberships)
      .innerJoin(users, eq(users.id, memberships.userId))
      .innerJoin(companies, eq(companies.id, memberships.companyId))
      .where(
        and(
          eq(memberships.companyId, companyId),
          eq(memberships.userId, userId),
          eq(memberships.isActive, true),
          eq(companies.isActive, true)
        )
      )
      .limit(1);
    if (!result) throw new ServiceError("Miembro no encontrado");
    return result;
  }

  static async create(
    data: CreateMemberSchema,
    companyId: string,
    actor: MembershipActor
  ) {
    return db.transaction(async (tx) => {
      const actorRole = await lockAndValidateActor(tx, companyId, actor);
      requireActorPermission(actorRole, Permission.CREATE_USER);
      if (!canGrantRole(actorRole, data.role))
        throw new ServiceError("No puedes conceder ese rol");
      let [user] = await tx
        .select()
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1);
      if (!user) {
        const password = await bcrypt.hash(data.password, 10);
        [user] = await tx
          .insert(users)
          .values({
            name: data.name,
            paternalLastName: data.paternalLastName,
            maternalLastName: data.maternalLastName,
            email: data.email,
            avatar: data.avatar,
            password,
          })
          .returning();
      }
      if (!user) throw new ServiceError("Error al crear usuario");
      const [existing] = await tx
        .select({ userId: memberships.userId })
        .from(memberships)
        .where(
          and(
            eq(memberships.userId, user.id),
            eq(memberships.companyId, companyId)
          )
        )
        .limit(1);
      if (existing)
        throw new ServiceError("El usuario ya pertenece a la empresa");
      const [membership] = await tx
        .insert(memberships)
        .values({
          userId: user.id,
          companyId,
          role: data.role,
          isActive: data.isActive,
        })
        .returning();
      if (!membership) throw new ServiceError("Error al crear la membresía");
      await writeAuditEvent({
        tx,
        companyId,
        actor: { type: "user", id: actor.userId },
        action: "create",
        entityType: "memberships",
        entityId: membership.id,
        before: null,
        after: membership,
      });
      return { ...safeUser(user), role: data.role, isActive: data.isActive };
    });
  }

  static async update(
    companyId: string,
    userId: string,
    data: UpdateMemberSchema,
    actor: MembershipActor
  ) {
    return db.transaction(async (tx) => {
      const actorRole = await lockAndValidateActor(tx, companyId, actor);
      requireActorPermission(actorRole, Permission.UPDATE_USER);
      const [target] = await tx
        .select({
          id: memberships.id,
          role: memberships.role,
          isActive: memberships.isActive,
        })
        .from(memberships)
        .where(
          and(
            eq(memberships.companyId, companyId),
            eq(memberships.userId, userId)
          )
        )
        .for("update");
      if (!target) throw new ServiceError("Membresía no encontrada");
      const before = {
        id: target.id,
        userId,
        companyId,
        role: target.role,
        isActive: target.isActive,
      };
      if (data.role !== undefined && data.role !== target.role) {
        requireActorPermission(actorRole, Permission.CHANGE_USER_ROLE);
        if (!canGrantRole(actorRole, data.role))
          throw new ServiceError("No puedes conceder ese rol");
      }
      if (data.isActive !== undefined && data.isActive !== target.isActive)
        requireActorPermission(actorRole, Permission.TOGGLE_USER_STATUS);
      const [targetUser] = await tx
        .select({ isActive: users.isActive })
        .from(users)
        .where(eq(users.id, userId));
      if (!targetUser) throw new ServiceError("Usuario no encontrado");
      const newRole = data.role ?? target.role;
      const newActive = data.isActive ?? target.isActive;
      const wasAdmin =
        target.isActive &&
        targetUser.isActive &&
        adminRoles.includes(target.role);
      const remainsAdmin =
        newActive && targetUser.isActive && adminRoles.includes(newRole);
      const admins = await activeAdministratorCount(tx, companyId);
      if (!preservesActiveAdministrator(admins, wasAdmin, remainsAdmin))
        throw new ServiceError(
          "La empresa debe conservar un administrador activo"
        );
      const [membership] = await tx
        .update(memberships)
        .set({
          ...(data.role !== undefined ? { role: newRole } : {}),
          ...(data.isActive !== undefined ? { isActive: newActive } : {}),
        })
        .where(
          and(
            eq(memberships.companyId, companyId),
            eq(memberships.userId, userId)
          )
        )
        .returning();
      const [user] = await tx.select().from(users).where(eq(users.id, userId));
      if (!membership || !user) throw new ServiceError("Miembro no encontrado");
      await writeAuditEvent({
        tx,
        companyId,
        actor: { type: "user", id: actor.userId },
        action: "update",
        entityType: "memberships",
        entityId: membership.id,
        before,
        after: membership,
      });
      return {
        ...safeUser(user),
        role: membership.role,
        isActive: membership.isActive,
      };
    });
  }

  static async delete(
    companyId: string,
    userId: string,
    actor: MembershipActor
  ) {
    try {
      await this.deleteMany(companyId, [userId], actor);
    } catch (error) {
      if (error instanceof MembershipSelectionChangedError) {
        throw new ServiceError("Miembro no encontrado");
      }
      throw error;
    }
  }

  static async deleteMany(companyId: string, userIds: string[], actor: MembershipActor) {
    const selectedIds = [...new Set(userIds.map((id) => id.toLowerCase()))];
    const scope = and(
      eq(memberships.companyId, companyId),
      inArray(memberships.userId, selectedIds)
    );

    return db.transaction(async (tx) => {
      const role = await lockAndValidateActor(tx, companyId, actor);
      requireActorPermission(role, Permission.DELETE_USER);
      const selected = await tx
        .select({
          role: memberships.role,
          isActive: memberships.isActive,
          userActive: users.isActive,
        })
        .from(memberships)
        .innerJoin(users, eq(memberships.userId, users.id))
        .where(scope)
        .for("update", { of: memberships });
      if (selected.length !== selectedIds.length) throw new MembershipSelectionChangedError();

      const selectedAdministrators = selected.filter(
        (target) => target.isActive && target.userActive && adminRoles.includes(target.role)
      ).length;
      if (
        selectedAdministrators > 0 &&
        selectedAdministrators >= (await activeAdministratorCount(tx, companyId))
      ) {
        throw new ServiceError(
          "La empresa debe conservar un administrador activo"
        );
      }

      const deleted = await tx.delete(memberships).where(scope).returning();
      if (deleted.length !== selectedIds.length) throw new MembershipSelectionChangedError();

      for (const { id, userId, role, isActive } of deleted) {
        await writeAuditEvent({
          tx,
          companyId,
          actor: { type: "user", id: actor.userId },
          action: "delete",
          entityType: "memberships",
          entityId: id,
          before: { id, userId, companyId, role, isActive },
          after: null,
        });
      }
    });
  }
}
