import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductOptionSchema,
  createProductOptionSchema,
  updateProductOptionSchema,
} from "@/models/product-options/schemas";

type Props = {
  defaultValues: CreateProductOptionSchema;
  onSubmit: (values: CreateProductOptionSchema) => Promise<void>;
  allowExistingEmptyValue?: boolean;
};

export function useProductOptionForm(props: Props) {
  return useForm({
    defaultValues: props.defaultValues,
    validators: { onSubmit: props.allowExistingEmptyValue ? updateProductOptionSchema : createProductOptionSchema },
    onSubmit: ({ value }) => props.onSubmit(value),
  });
}

export type ProductOptionForm = ReturnType<typeof useProductOptionForm>;
