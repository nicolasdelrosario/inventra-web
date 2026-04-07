import { useForm } from "@tanstack/react-form-nextjs";

import { LoginSchema, loginSchema } from "@/models/auth/schemas";

type UseLoginFormProps = {
  defaultValues: LoginSchema;
  onSubmit: (values: LoginSchema) => Promise<void>;
};

export function useLoginForm(props?: UseLoginFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      email: "",
      password: "",
    },

    validators: {
      onSubmit: loginSchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
}
