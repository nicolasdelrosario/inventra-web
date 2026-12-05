import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateProductOptionSchema,
  createProductOptionSchema,
} from "@/models/product-options/schemas";

type Props = {
  defaultValues: CreateProductOptionSchema;
  onSubmit: (values: CreateProductOptionSchema) => Promise<void>;
};

export function useProductOptionForm(props: Props) {
  return useForm({
    defaultValues: props.defaultValues,
    validators: { onSubmit: createProductOptionSchema },
    onSubmit: ({ value }) => props.onSubmit(value),
  });
}

export type ProductOptionForm = ReturnType<typeof useProductOptionForm>;
