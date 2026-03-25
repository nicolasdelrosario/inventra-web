import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateCategorySchema,
  createCategorySchema,
  UpdateCategorySchema,
  updateCategorySchema,
} from "@/models/categories/schemas";

type UseCreateCategoryFormProps = {
  defaultValues: CreateCategorySchema;
  onSubmit: (values: CreateCategorySchema) => Promise<void>;
};

type UseUpdateCategoryFormProps = {
  defaultValues: UpdateCategorySchema;
  onSubmit: (values: UpdateCategorySchema) => Promise<void>;
};

export function useCreateCategoryForm(props?: UseCreateCategoryFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      parentId: null,
      tagIds: [],
      isActive: true,
    },

    validators: { onSubmit: createCategorySchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateCategoryForm(props?: UseUpdateCategoryFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      description: null,
      parentId: null,
      tagIds: [],
      isActive: true,
    },

    validators: { onSubmit: updateCategorySchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateCategoryForm = ReturnType<typeof useCreateCategoryForm>;
export type UpdateCategoryForm = ReturnType<typeof useUpdateCategoryForm>;
export type CategoryForm = CreateCategoryForm | UpdateCategoryForm;
