import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductSchema,
  productFormSchema,
  type ProductFormValues,
} from "@/models/products/schemas";

type Props = {
  defaultValues: ProductFormValues;
  onSubmit: (values: CreateProductSchema) => Promise<void>;
};

export function useProductForm({ defaultValues, onSubmit }: Props) {
  return useForm({
    defaultValues,
    validators: { onSubmit: productFormSchema },
    onSubmit: async ({ value }) => onSubmit(productFormSchema.parse(value)),
  });
}

export type ProductForm = ReturnType<typeof useProductForm>;
