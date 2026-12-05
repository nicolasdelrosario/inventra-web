import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductSupplierSchema,
  productSupplierFormSchema,
  type ProductSupplierFormValues,
} from "@/models/product-suppliers/schemas";

type Props = {
  defaultValues: ProductSupplierFormValues;
  onSubmit: (values: CreateProductSupplierSchema) => Promise<void>;
};

export function useProductSupplierForm({ defaultValues, onSubmit }: Props) {
  return useForm({
    defaultValues,
    validators: { onSubmit: productSupplierFormSchema },
    onSubmit: async ({ value }) => onSubmit(productSupplierFormSchema.parse(value)),
  });
}

export type ProductSupplierForm = ReturnType<typeof useProductSupplierForm>;
