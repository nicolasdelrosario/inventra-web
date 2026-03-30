import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateWarehouseSchema,
  createWarehouseSchema,
  UpdateWarehouseSchema,
  updateWarehouseSchema,
} from "@/models/warehouses/schemas";

type UseCreateWarehouseFormProps = {
  defaultValues: CreateWarehouseSchema;
  onSubmit: (values: CreateWarehouseSchema) => Promise<void>;
};

type UseUpdateWarehouseFormProps = {
  defaultValues: UpdateWarehouseSchema;
  onSubmit: (values: UpdateWarehouseSchema) => Promise<void>;
};

export function useCreateWarehouseForm(props?: UseCreateWarehouseFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      address: null,
      district: null,
      province: null,
      department: null,
      country: null,
      responsibleUserId: null,
      isActive: true,
    },

    validators: { onSubmit: createWarehouseSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateWarehouseForm(props?: UseUpdateWarehouseFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      address: null,
      district: null,
      province: null,
      department: null,
      country: null,
      responsibleUserId: null,
      isActive: true,
    },

    validators: { onSubmit: updateWarehouseSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateWarehouseForm = ReturnType<typeof useCreateWarehouseForm>;
export type UpdateWarehouseForm = ReturnType<typeof useUpdateWarehouseForm>;
export type WarehouseForm = CreateWarehouseForm | UpdateWarehouseForm;
