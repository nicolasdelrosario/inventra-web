import { useForm } from "@tanstack/react-form-nextjs";

import { getChangedProductCustomFieldValues } from "@/models/custom-fields/validation";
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
    onSubmit: async ({ value }) => {
      const data = productFormSchema.parse(value);
      const changes = getChangedProductCustomFieldValues(data.customFieldValues, defaultValues.customFieldValues);
      await onSubmit({
        ...data,
        customFieldValues: Object.keys(changes).length ? changes : undefined,
      });
    },
  });
}

export type ProductForm = ReturnType<typeof useProductForm>;
