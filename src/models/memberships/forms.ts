import { useForm } from "@tanstack/react-form-nextjs";

import { UserRole } from "@/core/constants";
import {
  type CreateMemberSchema,
  createMemberSchema,
  type UpdateMemberSchema,
  updateMemberSchema,
} from "@/models/memberships/schemas";

type UseCreateMemberFormProps = {
  defaultValues: CreateMemberSchema;
  onSubmit: (values: CreateMemberSchema) => Promise<void>;
};

type UseUpdateMemberFormProps = {
  defaultValues: UpdateMemberSchema;
  onSubmit: (values: UpdateMemberSchema) => Promise<void>;
};

export function useCreateMemberForm(props?: UseCreateMemberFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      paternalLastName: "",
      maternalLastName: "",
      avatar: null,
      email: "",
      password: "",
      isActive: true,
      role: UserRole.VIEWER,
    },

    validators: { onSubmit: createMemberSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateMemberForm(props?: UseUpdateMemberFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      paternalLastName: "",
      maternalLastName: "",
      avatar: null,
      email: "",
      password: "",
      isActive: true,
      role: UserRole.VIEWER,
    },

    validators: { onSubmit: updateMemberSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateMemberForm = ReturnType<typeof useCreateMemberForm>;
export type UpdateMemberForm = ReturnType<typeof useUpdateMemberForm>;
export type MemberForm = CreateMemberForm | UpdateMemberForm;
