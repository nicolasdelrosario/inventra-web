import bcrypt from "bcryptjs";
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gte,
  ilike,
  lte,
} from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateMemberSchema,
  GetMembersSchema,
  UpdateMemberSchema,
} from "@/models/memberships/schemas";
import { db } from "@/server/db";
import { companies, memberships, users } from "@/server/db/schema";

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
    const offset = (input.page - 1) * input.perPage;

    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: users,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const where = advancedTable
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

          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(users.createdAt, new Date(input.createdAt[0]))
                  : undefined,
                input.createdAt[1]
                  ? lte(users.createdAt, new Date(input.createdAt[1]))
                  : undefined
              )
            : undefined
        );

    const userColumns = getTableColumns(users);
    const membershipColumns = getTableColumns(memberships);

    const orderBy =
      input.sort.length > 0
        ? input.sort
            .map((item) => {
              const column =
                userColumns[item.id as keyof typeof userColumns] ||
                membershipColumns[item.id as keyof typeof membershipColumns] ||
                ((item.id as string) === "joinedAt"
                  ? memberships.createdAt
                  : null);

              if (!column) return null;

              return item.desc ? desc(column) : asc(column);
            })
            .filter((v) => v !== null)
        : [desc(users.createdAt)];

    return db.transaction(async (tx) => {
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
        .offset(offset)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(memberships)
        .innerJoin(users, eq(users.id, memberships.userId))
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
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

  static async create(data: CreateMemberSchema, companyId: string) {
    return db.transaction(async (tx) => {
      let user = await tx
        .select()
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1)
        .then((res) => res[0]);

      if (!user) {
        const hashedPassword = await bcrypt.hash(data.password, 10);

        [user] = await tx
          .insert(users)
          .values({ ...data, password: hashedPassword })
          .returning();
      }

      if (!user) throw new ServiceError("Error al crear usuario");

      const [existingMembership] = await tx
        .select()
        .from(memberships)
        .where(
          and(
            eq(memberships.userId, user.id),
            eq(memberships.companyId, companyId)
          )
        )
        .limit(1);

      if (existingMembership)
        throw new ServiceError("El usuario ya pertenece a la empresa");

      await tx.insert(memberships).values({
        userId: user.id,
        companyId,
        role: data.role,
        isActive: true,
      });

      return user;
    });
  }

  static async update(
    companyId: string,
    userId: string,
    data: UpdateMemberSchema
  ) {
    const { role, isActive, password, ...userDetails } = data;

    return db.transaction(async (tx) => {
      const updateData: Record<string, unknown> = { ...userDetails };

      if (password && password.length > 0) {
        updateData.password = await bcrypt.hash(password, 10);
      }

      const [user] = await tx
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();

      if (!user) throw new ServiceError("Usuario no encontrado");

      const [membership] = await tx
        .update(memberships)
        .set({ role, isActive })
        .where(
          and(
            eq(memberships.companyId, companyId),
            eq(memberships.userId, userId)
          )
        )
        .returning();

      if (!membership) throw new ServiceError("Membresía no encontrada");

      return {
        ...user,
        role: membership.role,
        isActive: membership.isActive,
      };
    });
  }

  static async delete(companyId: string, userId: string) {
    const [deleted] = await db
      .delete(memberships)
      .where(
        and(
          eq(memberships.companyId, companyId),
          eq(memberships.userId, userId)
        )
      )
      .returning();

    if (!deleted) throw new ServiceError("Miembro no encontrado");

    return deleted;
  }
}
