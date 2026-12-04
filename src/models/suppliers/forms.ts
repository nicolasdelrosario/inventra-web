import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateSupplierSchema,
  createSupplierSchema,
  UpdateSupplierSchema,
  updateSupplierSchema,
} from "@/models/suppliers/schemas";

type UseCreateSupplierFormProps = {
  defaultValues: CreateSupplierSchema;
  onSubmit: (values: CreateSupplierSchema) => Promise<void>;
};

type UseUpdateSupplierFormProps = {
  defaultValues: UpdateSupplierSchema;
  onSubmit: (values: UpdateSupplierSchema) => Promise<void>;
};

export function useCreateSupplierForm(props?: UseCreateSupplierFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      contact: null,
      ruc: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
      isActive: true,
    },

    validators: { onSubmit: createSupplierSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateSupplierForm(props?: UseUpdateSupplierFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      contact: null,
      ruc: null,
      phone: null,
      email: null,
      address: null,
      notes: null,
      isActive: true,
    },

    validators: { onSubmit: updateSupplierSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateSupplierForm = ReturnType<typeof useCreateSupplierForm>;
export type UpdateSupplierForm = ReturnType<typeof useUpdateSupplierForm>;
export type SupplierForm = CreateSupplierForm | UpdateSupplierForm;
