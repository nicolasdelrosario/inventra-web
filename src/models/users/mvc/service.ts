import bcrypt from "bcryptjs";
import { and, asc, count, desc, eq, gte, ilike, lte } from "drizzle-orm";

import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  CreateUserSchema,
  type GetUsersSchema,
  UpdateUserSchema,
} from "@/models/users/schemas";
import { db } from "@/server/db";
import { memberships, users } from "@/server/db/schema";

export abstract class UserService {
  static async getAll(input: GetUsersSchema) {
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
      ? advancedWhere
      : and(
          input.title ? ilike(users.name, `%${input.title}%`) : undefined,
          input.createdAt.length > 0
            ? and(
                input.createdAt[0]
                  ? gte(
                      users.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[0]);
                        date.setHours(0, 0, 0, 0);
                        return date;
                      })()
                    )
                  : undefined,
                input.createdAt[1]
                  ? lte(
                      users.createdAt,
                      (() => {
                        const date = new Date(input.createdAt[1]);
                        date.setHours(23, 59, 59, 999);
                        return date;
                      })()
                    )
                  : undefined
              )
            : undefined
        );

    const orderBy =
      input.sort.length > 0
        ? input.sort.map((item) =>
            item.desc ? desc(users[item.id]) : asc(users[item.id])
          )
        : [desc(users.createdAt)];

    return db.transaction(async (tx) => {
      const data = await tx
        .select()
        .from(users)
        .limit(input.perPage)
        .offset(offset)
        .where(where)
        .orderBy(...orderBy);

      const total = await tx
        .select({ count: count() })
        .from(users)
        .where(where)
        .then((res) => res[0]?.count ?? 0);

      return {
        data,
        pageCount: Math.ceil(total / input.perPage),
      };
    });
  }

  static async getById(userId: string) {
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        paternalLastName: users.paternalLastName,
        maternalLastName: users.maternalLastName,
        email: users.email,
        avatar: users.avatar,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new ServiceError("Usuario no encontrado");

    return user;
  }

  static async toggleStatus(userId: string) {
    const [user] = await db
      .select({ isActive: users.isActive })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) throw new ServiceError("Usuario no encontrado");

    const [updated] = await db
      .update(users)
      .set({ isActive: !user.isActive })
      .where(eq(users.id, userId))
      .returning();

    return updated;
  }

  static async create(data: CreateUserSchema, companyId: string) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);

    if (existing) {
      throw new ServiceError("El correo electrónico ya está en uso");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    return db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({ ...data, password: hashedPassword })
        .returning({
          id: users.id,
          name: users.name,
          paternalLastName: users.paternalLastName,
          maternalLastName: users.maternalLastName,
          email: users.email,
          avatar: users.avatar,
          isActive: users.isActive,
          createdAt: users.createdAt,
        });

      if (!user) throw new ServiceError("Error al crear el usuario");

      await tx.insert(memberships).values({
        userId: user.id,
        companyId,
        role: data.role,
        isActive: true,
      });

      return user;
    });
  }

  static async update(userId: string, data: UpdateUserSchema) {
    const payload: Partial<typeof data & { password: string }> = { ...data };

    if (data.password) {
      payload.password = await bcrypt.hash(data.password, 10);
    }

    const [updated] = await db
      .update(users)
      .set(payload)
      .where(eq(users.id, userId))
      .returning({
        id: users.id,
        name: users.name,
        paternalLastName: users.paternalLastName,
        maternalLastName: users.maternalLastName,
        email: users.email,
        avatar: users.avatar,
        isActive: users.isActive,
        createdAt: users.createdAt,
      });

    if (!updated) throw new ServiceError("Usuario no encontrado");

    return updated;
  }

  static async delete(userId: string) {
    const [deleted] = await db
      .update(users)
      .set({ deletedAt: new Date(), isActive: false })
      .where(eq(users.id, userId))
      .returning({ id: users.id });

    if (!deleted) throw new ServiceError("Usuario no encontrado");

    return deleted;
  }
}
