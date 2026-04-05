import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductSupplierSchema,
  createProductSupplierSchema,
  type UpdateProductSupplierSchema,
  updateProductSupplierSchema,
} from "@/models/product-suppliers/schemas";

type UseCreateProps = {
  defaultValues: CreateProductSupplierSchema;
  onSubmit: (values: CreateProductSupplierSchema) => Promise<void>;
};

type UseUpdateProps = {
  defaultValues: UpdateProductSupplierSchema;
  onSubmit: (values: UpdateProductSupplierSchema) => Promise<void>;
};

export function useCreateProductSupplierForm(props: UseCreateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      supplierId: "",
      supplierSku: null,
      leadTimeDays: null,
      lastPrice: null,
    },

    validators: { onSubmit: createProductSupplierSchema },

    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export function useUpdateProductSupplierForm(props: UseUpdateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      supplierId: "",
      supplierSku: null,
      leadTimeDays: null,
      lastPrice: null,
    },

    validators: { onSubmit: updateProductSupplierSchema },

    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export type CreateProductSupplierForm = ReturnType<
  typeof useCreateProductSupplierForm
>;
export type UpdateProductSupplierForm = ReturnType<
  typeof useUpdateProductSupplierForm
>;
export type ProductSupplierForm =
  | CreateProductSupplierForm
  | UpdateProductSupplierForm;
