import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { UserRole } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import {
  changeMemberRoleSchema,
  createCompanySchema,
  inviteMemberSchema,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { db } from "@/server/db";
import { companies, memberships, usuarios } from "@/server/db/schema";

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

  static async getMembers(companyId: string) {
    return db
      .select({
        userId: usuarios.id,
        name: usuarios.name,
        email: usuarios.email,
        role: memberships.role,
        isActive: memberships.isActive,
        joinedAt: memberships.createdAt,
      })
      .from(memberships)
      .innerJoin(usuarios, eq(usuarios.id, memberships.userId))
      .where(eq(memberships.companyId, companyId));
  }

  static async inviteMember(
    companyId: string,
    data: z.infer<typeof inviteMemberSchema>
  ) {
    const [user] = await db
      .select({ id: usuarios.id })
      .from(usuarios)
      .where(eq(usuarios.email, data.email))
      .limit(1);

    if (!user) {
      throw new ServiceError("No existe un usuario con ese email", {
        cause: { email: data.email },
      });
    }

    const [existing] = await db
      .select({ id: memberships.id, isActive: memberships.isActive })
      .from(memberships)
      .where(
        and(
          eq(memberships.userId, user.id),
          eq(memberships.companyId, companyId)
        )
      )
      .limit(1);

    if (existing?.isActive) {
      throw new ServiceError("El usuario ya es miembro de esta empresa");
    }

    if (existing) {
      const [updated] = await db
        .update(memberships)
        .set({ role: data.role, isActive: true })
        .where(eq(memberships.id, existing.id))
        .returning();

      return updated;
    }

    const [membership] = await db
      .insert(memberships)
      .values({ userId: user.id, companyId, role: data.role })
      .returning();

    return membership;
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

  static async deactivateMember(companyId: string, targetUserId: string) {
    const [updated] = await db
      .update(memberships)
      .set({ isActive: false })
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
}
