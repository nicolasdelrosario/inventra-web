import { eq } from "drizzle-orm";
import { z } from "zod";

import { UserRole } from "@/core/constants";
import { ServiceError } from "@/core/errors";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@/models/companies/schemas";
import { db } from "@/server/db";
import { companies, memberships } from "@/server/db/schema";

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
    data: z.infer<typeof createCompanySchema>
  ) {
    return db.transaction(async (tx) => {
      if (data.ruc) {
        const [existing] = await tx
          .select({ id: companies.id })
          .from(companies)
          .where(eq(companies.ruc, data.ruc))
          .limit(1);

        if (existing)
          throw new ServiceError("Ya existe una empresa con ese RUC", {
            cause: { ruc: data.ruc },
          });
      }

      const [company] = await tx.insert(companies).values(data).returning();

      if (!company) throw new ServiceError("Error al crear la empresa");

      await tx.insert(memberships).values({
        userId,
        companyId: company.id,
        role: UserRole.ADMIN,
        isActive: true,
      });

      return company;
    });
  }

  static async update(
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
}
