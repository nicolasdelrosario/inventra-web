import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductVariantSchema,
  productVariantFormSchema,
  type ProductVariantFormValues,
} from "@/models/product-variants/schemas";

type Props = {
  defaultValues: ProductVariantFormValues;
  onSubmit: (values: CreateProductVariantSchema) => Promise<void>;
};

export function useProductVariantForm({ defaultValues, onSubmit }: Props) {
  return useForm({
    defaultValues,
    validators: { onSubmit: productVariantFormSchema },
    onSubmit: async ({ value }) => onSubmit(productVariantFormSchema.parse(value)),
  });
}

export type ProductVariantForm = ReturnType<typeof useProductVariantForm>;
