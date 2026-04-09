import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductOptionSchema,
  createProductOptionSchema,
  type UpdateProductOptionSchema,
  updateProductOptionSchema,
} from "@/models/product-options/schemas";

type UseCreateProps = {
  defaultValues: CreateProductOptionSchema;
  onSubmit: (values: CreateProductOptionSchema) => Promise<void>;
};

type UseUpdateProps = {
  defaultValues: UpdateProductOptionSchema;
  onSubmit: (values: UpdateProductOptionSchema) => Promise<void>;
};

export function useCreateProductOptionForm(props: UseCreateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      name: "",
      values: [],
    },

    validators: { onSubmit: createProductOptionSchema },

    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export function useUpdateProductOptionForm(props: UseUpdateProps) {
  return useForm({
    defaultValues: props.defaultValues ?? {
      name: "",
      values: [],
    },

    validators: { onSubmit: updateProductOptionSchema },

    onSubmit: async ({ value }) => await props.onSubmit(value),
  });
}

export type CreateProductOptionForm = ReturnType<
  typeof useCreateProductOptionForm
>;
export type UpdateProductOptionForm = ReturnType<
  typeof useUpdateProductOptionForm
>;
export type ProductOptionForm =
  | CreateProductOptionForm
  | UpdateProductOptionForm;
