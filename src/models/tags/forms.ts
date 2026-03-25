import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateTagSchema,
  createTagSchema,
  UpdateTagSchema,
  updateTagSchema,
} from "@/models/tags/schemas";

type UseCreateTagFormProps = {
  defaultValues: CreateTagSchema;
  onSubmit: (values: CreateTagSchema) => Promise<void>;
};

type UseUpdateTagFormProps = {
  defaultValues: UpdateTagSchema;
  onSubmit: (values: UpdateTagSchema) => Promise<void>;
};

export function useCreateTagForm(props?: UseCreateTagFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      color: "",
      isActive: true,
    },

    validators: { onSubmit: createTagSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateTagForm(props?: UseUpdateTagFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      color: "",
      isActive: true,
    },

    validators: { onSubmit: updateTagSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateTagForm = ReturnType<typeof useCreateTagForm>;
export type UpdateTagForm = ReturnType<typeof useUpdateTagForm>;
export type TagForm = CreateTagForm | UpdateTagForm;
