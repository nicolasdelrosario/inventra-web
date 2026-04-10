import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductVariantSchema,
  createProductVariantSchema,
  type UpdateProductVariantSchema,
  updateProductVariantSchema,
} from "@/models/product-variants/schemas";

type UseCreateProps = {
  defaultValues: CreateProductVariantSchema;
  onSubmit: (values: CreateProductVariantSchema) => Promise<void>;
};

type UseUpdateProps = {
  defaultValues: UpdateProductVariantSchema;
  onSubmit: (values: UpdateProductVariantSchema) => Promise<void>;
};

export function useCreateProductVariantForm(props: UseCreateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      sku: "",
      name: "",
      costPrice: 0,
      salePrice: 0,
      isActive: true,
      optionValueIds: [],
    },
    validators: { onSubmit: createProductVariantSchema },
    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export function useUpdateProductVariantForm(props: UseUpdateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      sku: "",
      name: "",
      costPrice: 0,
      salePrice: 0,
      isActive: true,
      optionValueIds: [],
    },
    validators: { onSubmit: updateProductVariantSchema },
    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export type CreateProductVariantForm = ReturnType<
  typeof useCreateProductVariantForm
>;
export type UpdateProductVariantForm = ReturnType<
  typeof useUpdateProductVariantForm
>;
export type ProductVariantForm =
  | CreateProductVariantForm
  | UpdateProductVariantForm;
