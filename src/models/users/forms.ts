import { useForm } from "@tanstack/react-form-nextjs";

import {
  type CreateUserSchema,
  createUserSchema,
  type UpdateUserSchema,
  updateUserSchema,
} from "./schemas";

export const updateUserFormSchema = updateUserSchema;
export type UpdateUserForm = UpdateUserSchema;

export const createUserFormSchema = createUserSchema;
export type CreateUserForm = CreateUserSchema;

type UseCreateUserFormProps = {
  defaultValues: CreateUserSchema;
  onSubmit: (values: CreateUserSchema) => Promise<void>;
};

type UseUpdateUserFormProps = {
  defaultValues: UpdateUserSchema;
  onSubmit: (values: UpdateUserSchema) => Promise<void>;
};

export function useCreateUserForm(props?: UseCreateUserFormProps) {
  return useForm({
    defaultValues: props?.defaultValues,

    validators: { onSubmit: createUserSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateUserForm(props?: UseUpdateUserFormProps) {
  return useForm({
    defaultValues: props?.defaultValues,

    validators: { onSubmit: updateUserSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}
