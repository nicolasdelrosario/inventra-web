import { z } from "zod";

const personName = (label: string) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(100, `${label} es demasiado largo`);

export const updateProfileSchema = z.object({
  name: personName("El nombre"),
  paternalLastName: personName("El apellido paterno"),
  maternalLastName: personName("El apellido materno"),
}).strict();

export type UpdateProfileSchema = z.infer<typeof updateProfileSchema>;
