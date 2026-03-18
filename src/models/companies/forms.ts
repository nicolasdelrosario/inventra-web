import { useForm } from "@tanstack/react-form-nextjs";
import { z } from "zod";

import { createCompanySchema } from "@/models/companies/schemas";

export const createCompanyFormSchema = createCompanySchema;
export type CreateCompanyForm = z.infer<typeof createCompanyFormSchema>;

type Props = {
  onSubmit?: (values: CreateCompanyForm) => Promise<void> | void;
};

const defaultValues: CreateCompanyForm = {
  name: "",
  country: "",
  ruc: undefined,
  industry: undefined,
  email: undefined,
};

export function useCreateCompanyForm(props?: Props) {
  return useForm({
    defaultValues,

    validators: {
      onSubmit: createCompanyFormSchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}
