import { z } from "zod";

import { UserRole } from "@/core/constants";

export const INVITABLE_ROLES = [
  UserRole.ADMIN,
  UserRole.MANAGER,
  UserRole.CLERK,
  UserRole.VIEWER,
] as const;

export const createInvitationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Correo electrónico inválido" })),
  role: z.enum(INVITABLE_ROLES, { error: "Rol inválido" }),
}).strict();

const inviteeName = (label: string) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(100, `${label} es demasiado largo`);

export const newInviteeSchema = z.object({
  name: inviteeName("El nombre"),
  paternalLastName: inviteeName("El apellido paterno"),
  maternalLastName: inviteeName("El apellido materno"),
  password: z.string().trim().min(8, "La contraseña debe tener al menos 8 caracteres").max(72, "La contraseña es demasiado larga"),
}).strict();

export const acceptInvitationSchema = z.object({
  name: inviteeName("El nombre").optional(),
  paternalLastName: inviteeName("El apellido paterno").optional(),
  maternalLastName: inviteeName("El apellido materno").optional(),
  password: z.string().trim().min(8).max(72).optional(),
}).strict().refine((data) => {
  const fields = [data.name, data.paternalLastName, data.maternalLastName, data.password];
  return fields.every((field) => field === undefined) || fields.every((field) => field !== undefined);
}, { error: "Completa los datos de la cuenta" });

export type CreateInvitationSchema = z.infer<typeof createInvitationSchema>;
export type AcceptInvitationSchema = z.infer<typeof acceptInvitationSchema>;
