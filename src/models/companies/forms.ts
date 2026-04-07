import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateCompanySchema,
  createCompanySchema,
  UpdateCompanySchema,
  updateCompanySchema,
} from "@/models/companies/schemas";

type UseCreateCompanyFormProps = {
  defaultValues: CreateCompanySchema;
  onSubmit: (values: CreateCompanySchema) => Promise<void>;
};

type UseUpdateCompanyFormProps = {
  defaultValues: UpdateCompanySchema;
  onSubmit: (values: UpdateCompanySchema) => Promise<void>;
};

export function useCreateCompanyForm(props?: UseCreateCompanyFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      logoUrl: null,
      country: "",
      ruc: null,
      industry: null,
      email: null,
    },

    validators: {
      onSubmit: createCompanySchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}

export function useUpdateCompanyForm(props?: UseUpdateCompanyFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      logoUrl: null,
      country: "",
      ruc: null,
      industry: null,
      email: null,
    },

    validators: {
      onSubmit: updateCompanySchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}

export type CreateCompanyForm = ReturnType<typeof useCreateCompanyForm>;
export type UpdateCompanyForm = ReturnType<typeof useUpdateCompanyForm>;
export type CompanyForm = CreateCompanyForm | UpdateCompanyForm;
