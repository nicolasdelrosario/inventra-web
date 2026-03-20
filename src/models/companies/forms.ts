import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateCompanySchema,
  createCompanySchema,
  UpdateCompanySchema,
  updateCompanySchema,
} from "@/models/companies/schemas";

export const createCompanyFormSchema = createCompanySchema;
export type CreateCompanyForm = CreateCompanySchema;

export const updateCompanyFormSchema = updateCompanySchema;
export type UpdateCompanyForm = UpdateCompanySchema;

type Props<T> = {
  defaultValues?: T;
  onSubmit?: (values: T) => Promise<void> | void;
};

const createDefaultValues: CreateCompanyForm = {
  name: "",
  description: null,
  logoUrl: null,
  country: "",
  ruc: null,
  industry: null,
  email: null,
};

export function useCreateCompanyForm(props?: Props<CreateCompanyForm>) {
  return useForm({
    defaultValues: props?.defaultValues ?? createDefaultValues,

    validators: {
      onSubmit: createCompanyFormSchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}

export function useUpdateCompanyForm(props?: Props<UpdateCompanyForm>) {
  return useForm({
    defaultValues: props?.defaultValues,

    validators: {
      onSubmit: updateCompanyFormSchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}
