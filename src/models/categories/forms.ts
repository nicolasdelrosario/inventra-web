import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateCategorySchema,
  createCategorySchema,
  UpdateCategorySchema,
  updateCategorySchema,
} from "@/models/categories/schemas";

type UseCreateUserFormProps = {
  defaultValues: CreateCategorySchema;
  onSubmit: (values: CreateCategorySchema) => Promise<void>;
};

type UseUpdateUserFormProps = {
  defaultValues: UpdateCategorySchema;
  onSubmit: (values: UpdateCategorySchema) => Promise<void>;
};

export function useCreateCategoryForm(props?: UseCreateUserFormProps) {
  return useForm({
    defaultValues: props?.defaultValues,

    validators: { onSubmit: createCategorySchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateCategoryForm(props?: UseUpdateUserFormProps) {
  return useForm({
    defaultValues: props?.defaultValues,

    validators: { onSubmit: updateCategorySchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateCategoryForm = ReturnType<typeof useCreateCategoryForm>;
export type UpdateCategoryForm = ReturnType<typeof useUpdateCategoryForm>;
export type CategoryForm = CreateCategoryForm | UpdateCategoryForm;
