import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateProductSchema,
  createProductSchema,
  UpdateProductSchema,
  updateProductSchema,
} from "@/models/products/schemas";

type UseCreateProductFormProps = {
  defaultValues: CreateProductSchema;
  onSubmit: (values: CreateProductSchema) => Promise<void>;
};

type UseUpdateProductFormProps = {
  defaultValues: UpdateProductSchema;
  onSubmit: (values: UpdateProductSchema) => Promise<void>;
};

export function useCreateProductForm(props?: UseCreateProductFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      sku: "",
      barcode: null,
      categoryId: null,
      unitOfMeasureId: null,
      hasVariants: false,
      hasLots: false,
      minStock: 0,
      maxStock: 0,
      costPriceCents: 0,
      salePriceCents: 0,
      imageUrl: null,
      tagIds: [],
      isActive: true,
    },

    validators: { onSubmit: createProductSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateProductForm(props?: UseUpdateProductFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      sku: "",
      barcode: null,
      categoryId: null,
      unitOfMeasureId: null,
      hasVariants: false,
      hasLots: false,
      minStock: 0,
      maxStock: 0,
      costPriceCents: 0,
      salePriceCents: 0,
      imageUrl: null,
      tagIds: [],
      isActive: true,
    },

    validators: { onSubmit: updateProductSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateProductForm = ReturnType<typeof useCreateProductForm>;
export type UpdateProductForm = ReturnType<typeof useUpdateProductForm>;
export type ProductForm = CreateProductForm | UpdateProductForm;
