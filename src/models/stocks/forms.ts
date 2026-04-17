import { useForm } from "@tanstack/react-form-nextjs";

import {
  AdjustStockSchema,
  adjustStockSchema,
  TransferStockSchema,
  transferStockSchema,
} from "@/models/stocks/schemas";

type UseAdjustStockFormProps = {
  defaultValues: AdjustStockSchema;
  onSubmit: (values: AdjustStockSchema) => Promise<void>;
};

type UseTransferStockFormProps = {
  defaultValues: TransferStockSchema;
  onSubmit: (values: TransferStockSchema) => Promise<void>;
};

export function useAdjustStockForm(props?: UseAdjustStockFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      productId: "",
      variantId: "",
      warehouseId: "",
      quantity: 0,
      reservedQuantity: 0,
    },
    validators: { onSubmit: adjustStockSchema },
    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export function useTransferStockForm(props?: UseTransferStockFormProps) {
  return useForm({
    defaultValues: props?.defaultValues ?? {
      productId: "",
      variantId: "",
      fromWarehouseId: "",
      toWarehouseId: "",
      quantity: 0,
    },
    validators: { onSubmit: transferStockSchema },
    onSubmit: async ({ value }) => await props?.onSubmit(value),
  });
}

export type AdjustStockForm = ReturnType<typeof useAdjustStockForm>;
export type TransferStockForm = ReturnType<typeof useTransferStockForm>;
