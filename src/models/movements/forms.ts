import { useForm } from "@tanstack/react-form-nextjs";

import { MovementReason, MovementType } from "@/core/constants";
import {
  CreateMovementSchema,
  createMovementSchema,
} from "@/models/movements/schemas";

type UseCreateMovementFormProps = {
  defaultValues: CreateMovementSchema;
  onSubmit: (values: CreateMovementSchema) => Promise<void>;
};

export function useCreateMovementForm(props?: UseCreateMovementFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      type: MovementType.ENTRY,
      reason: MovementReason.PURCHASE,

      referenceNumber: null,
      notes: null,

      warehouseOriginId: null,
      warehouseDestinationId: null,

      responsibleUserId: null,

      items: [
        {
          productId: "",
          variantId: "",
          lotId: null,
          quantity: 0,
          unitCostCents: null,
        },
      ],
    },

    validators: { onSubmit: createMovementSchema },

    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type CreateMovementForm = ReturnType<typeof useCreateMovementForm>;
export type MovementForm = CreateMovementForm;
