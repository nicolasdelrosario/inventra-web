import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { UserRole } from "@/core/constants";
import { ConflictError, ServiceError } from "@/core/errors";
import { writeAuditEvent } from "@/models/audit/mvc/service";
import { changedAuditFields } from "@/models/audit/redaction";
import {
  createCompanySchema,
  ONBOARDING_COMPANY_AVAILABLE,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { db } from "@/server/db";
import { companies, memberships, users } from "@/server/db/schema";
import { getUniqueViolationConstraint } from "@/server/db/utils";

function handleCompanyWriteError(error: unknown): never {
  const constraint = getUniqueViolationConstraint(error);
  if (constraint === "companies_ruc_unique") {
    throw new ServiceError("Ya existe una empresa con ese RUC");
  }
  if (constraint === "companies_email_unique") {
    throw new ServiceError("Ese correo de contacto ya está en uso.");
  }
  throw error;
}

export abstract class CompaniesService {
  static async getById(companyId: string) {
    const [result] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!result) throw new ServiceError("Empresa no encontrada");

    return result;
  }

  static async create(
    userId: string,
    data: z.infer<typeof createCompanySchema>,
    options?: { firstCompany: true }
  ) {
    return db.transaction(async (tx) => {
      if (options?.firstCompany) {
        const [account] = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.id, userId), eq(users.isActive, true)))
          .for("update");
        if (!account) throw new ServiceError("La cuenta no está activa");

        const [membership] = await tx
          .select({ id: memberships.id })
          .from(memberships)
          .innerJoin(companies, eq(companies.id, memberships.companyId))
          .where(and(
            eq(memberships.userId, userId),
            eq(memberships.isActive, true),
            eq(companies.isActive, true)
          ))
          .limit(1);
        if (membership) {
          throw new ConflictError("Ya tienes una empresa disponible.", ONBOARDING_COMPANY_AVAILABLE);
        }
      }

      const [company] = await tx.insert(companies).values(data).returning();

      if (!company) throw new ServiceError("Error al crear la empresa");

      const [membership] = await tx
        .insert(memberships)
        .values({
          userId,
          companyId: company.id,
          role: UserRole.ADMIN,
          isActive: true,
        })
        .returning();

      await writeAuditEvent({
        tx,
        companyId: company.id,
        actor: { type: "user", id: userId },
        action: "create",
        entityType: "companies",
        entityId: company.id,
        before: null,
        after: company,
      });
      if (!membership) throw new ServiceError("Error al crear la membresía");
      await writeAuditEvent({
        tx,
        companyId: company.id,
        actor: { type: "user", id: userId },
        action: "create",
        entityType: "memberships",
        entityId: membership.id,
        before: null,
        after: membership,
      });

      return company;
    }).catch(handleCompanyWriteError);
  }

  static async update(
    companyId: string,
    data: z.infer<typeof updateCompanySchema>,
    userId: string
  ) {
    const [updated] = await db.transaction(async (tx) => {
      const [before] = await tx
        .select()
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update");
      if (!before) throw new ServiceError("Empresa no encontrada");
      const [company] = await tx
        .update(companies)
        .set(data)
        .where(eq(companies.id, companyId))
        .returning();
      if (!company) throw new ServiceError("Empresa no encontrada");
      await writeAuditEvent({
        tx,
        companyId,
        actor: { type: "user", id: userId },
        action: "update",
        entityType: "companies",
        entityId: company.id,
        before,
        after: { ...company, changedFields: changedAuditFields("companies", before, company) },
      });
      return [company];
    }).catch(handleCompanyWriteError);

    if (!updated) throw new ServiceError("Empresa no encontrada");

    return updated;
  }
}
