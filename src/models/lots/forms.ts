import { useForm } from "@tanstack/react-form-nextjs";

import {
  CreateLotFormSchema,
  createLotFormSchema,
  UpdateLotFormSchema,
  updateLotFormSchema,
} from "@/models/lots/schemas";

type UseCreateLotFormProps = {
  defaultValues: CreateLotFormSchema;
  onSubmit: (values: CreateLotFormSchema) => Promise<void>;
};

type UseUpdateLotFormProps = {
  defaultValues: UpdateLotFormSchema;
  onSubmit: (values: UpdateLotFormSchema) => Promise<void>;
};

export function useCreateLotForm(props?: UseCreateLotFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      productId: "",
      variantId: "",
      warehouseId: "",
      lotNumber: "",
      manufactureDate: null,
      expirationDate: null,
      initialQuantity: 0,
      currentQuantity: 0,
    },

    validators: { onSubmit: createLotFormSchema },

    onSubmit: async ({ value }) => {
      await props?.onSubmit(value);
    },
  });
}

export function useUpdateLotForm(props?: UseUpdateLotFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      lotNumber: "",
      manufactureDate: null,
      expirationDate: null,
    },

    validators: { onSubmit: updateLotFormSchema },

    onSubmit: async ({ value }) => {
      await props?.onSubmit(value);
    },
  });
}

export type CreateLotForm = ReturnType<typeof useCreateLotForm>;
export type UpdateLotForm = ReturnType<typeof useUpdateLotForm>;
export type LotForm = CreateLotForm | UpdateLotForm;
