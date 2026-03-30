import { and, asc, count, desc, eq, gte, ilike, lte } from "drizzle-orm";
import { z } from "zod";

import { UserRole } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import { filterColumns } from "@/lib/filter-columns";
import {
  changeMemberRoleSchema,
  createCompanySchema,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { GetUsersSchema } from "@/models/users/schemas";
import { db } from "@/server/db";
import { companies, memberships, users } from "@/server/db/schema";

export abstract class CompanyService {
  static async createCompany(
    userId: string,
    data: z.infer<typeof createCompanySchema>
  ) {
    return db.transaction(async (tx) => {
      if (data.ruc) {
        const [existing] = await tx
          .select({ id: companies.id })
          .from(companies)
          .where(eq(companies.ruc, data.ruc))
          .limit(1);

        if (existing) {
          throw new ServiceError("Ya existe una empresa con ese RUC", {
            cause: { ruc: data.ruc },
          });
        }
      }

      const [company] = await tx.insert(companies).values(data).returning();

      if (!company) {
        throw new ServiceError("Error al crear la empresa");
      }

      await tx.insert(memberships).values({
        userId,
        companyId: company.id,
        role: UserRole.ADMIN,
        isActive: true,
      });

      return company;
    });
  }

  static async getCompanyById(companyId: string, userId: string) {
    const [result] = await db
      .select({
        id: companies.id,
        name: companies.name,
        description: companies.description,
        logoUrl: companies.logoUrl,
        ruc: companies.ruc,
        country: companies.country,
        industry: companies.industry,
        email: companies.email,
        isActive: companies.isActive,
        createdAt: companies.createdAt,
      })
      .from(companies)
      .innerJoin(memberships, eq(memberships.companyId, companies.id))
      .where(
        and(
          eq(companies.id, companyId),
          eq(memberships.userId, userId),
          eq(memberships.isActive, true)
        )
      )
      .limit(1);

    if (!result)
      throw new ServiceError("Empresa no encontrada", { cause: { companyId } });

    return result;
  }

  static async updateCompany(
    companyId: string,
    data: z.infer<typeof updateCompanySchema>
  ) {
    const [updated] = await db
      .update(companies)
      .set(data)
      .where(eq(companies.id, companyId))
      .returning();

    if (!updated) throw new ServiceError("Empresa no encontrada");

    return updated;
  }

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

  static async getMembers(companyId: string, input: GetUsersSchema) {
    const offset = (input.page - 1) * input.perPage;
    const advancedTable =
      input.filterFlag === "advancedFilters" ||
      input.filterFlag === "commandFilters";

    const advancedWhere = filterColumns({
      table: users,
      filters: input.filters,
      joinOperator: input.joinOperator,
    });

    const baseWhere = and(
      eq(memberships.companyId, companyId),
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

    const where = advancedTable
      ? and(eq(memberships.companyId, companyId), advancedWhere)
      : baseWhere;

    const orderBy =
      input.sort.length > 0
        ? input.sort.map((item) =>
            item.desc ? desc(users[item.id]) : asc(users[item.id])
          )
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
          isActive: memberships.isActive,
          role: memberships.role,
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

  static async changeMemberRole(
    companyId: string,
    targetUserId: string,
    data: z.infer<typeof changeMemberRoleSchema>
  ) {
    const [updated] = await db
      .update(memberships)
      .set({ role: data.role })
      .where(
        and(
          eq(memberships.companyId, companyId),
          eq(memberships.userId, targetUserId)
        )
      )
      .returning();

    if (!updated) throw new ServiceError("Membresía no encontrada");

    return updated;
  }

  static async deactivateMember(companyId: string, userId: string) {
    const [updated] = await db
      .update(memberships)
      .set({ isActive: false })
      .where(
        and(
          eq(memberships.companyId, companyId),
          eq(memberships.userId, userId)
        )
      )
      .returning();

    if (!updated) throw new ServiceError("Membresía no encontrada");

    return updated;
  }
}
