import { useForm } from "@tanstack/react-form-nextjs";
import z from "zod";

import { loginSchema } from "@/models/auth/schemas";

export const loginFormSchema = loginSchema;
export type LoginForm = z.infer<typeof loginFormSchema>;

type Props = {
  defaultValues?: Partial<LoginForm>;
  onSubmit?: (values: LoginForm) => Promise<void> | void;
};

export function useLoginForm(props?: Props) {
  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
      ...props?.defaultValues,
    } satisfies LoginForm,

    validators: {
      onSubmit: loginFormSchema,
    },

    onSubmit: async ({ value }) => {
      await props?.onSubmit?.(value);
    },
  });
  return form;
}
