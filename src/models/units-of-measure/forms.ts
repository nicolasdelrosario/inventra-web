import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateUnitOfMeasureSchema,
  createUnitOfMeasureSchema,
  UpdateUnitOfMeasureSchema,
  updateUnitOfMeasureSchema,
} from "@/models/units-of-measure/schemas";

type UseCreateUnitOfMeasureFormProps = {
  defaultValues: CreateUnitOfMeasureSchema;
  onSubmit: (values: CreateUnitOfMeasureSchema) => Promise<void>;
};

type UseUpdateUnitOfMeasureFormProps = {
  defaultValues: UpdateUnitOfMeasureSchema;
  onSubmit: (values: UpdateUnitOfMeasureSchema) => Promise<void>;
};

export function useCreateUnitOfMeasureForm(
  props?: UseCreateUnitOfMeasureFormProps
) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      symbol: "",
      isActive: true,
    },
    validators: { onSubmit: createUnitOfMeasureSchema },
    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useUpdateUnitOfMeasureForm(
  props?: UseUpdateUnitOfMeasureFormProps
) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      name: "",
      symbol: "",
      isActive: true,
    },
    validators: { onSubmit: updateUnitOfMeasureSchema },
    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateUnitOfMeasureForm = ReturnType<
  typeof useCreateUnitOfMeasureForm
>;

export type UpdateUnitOfMeasureForm = ReturnType<
  typeof useUpdateUnitOfMeasureForm
>;

export type UnitOfMeasureForm =
  | CreateUnitOfMeasureForm
  | UpdateUnitOfMeasureForm;
