"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { solesToCents } from "@/lib/money";
import { ProductVariantForm } from "@/models/product-variants/components/product-variant-form";
import { useCreateProductVariantForm } from "@/models/product-variants/forms";
import { useCreateProductVariant } from "@/models/product-variants/queries";

import { CreateProductVariantSchema } from "../schemas";

type Props = { productId: string };

export function CreateProductVariantSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateProductVariant();
  const router = useRouter();

  const form = useCreateProductVariantForm({
    defaultValues: {
      name: "",
      sku: "",
      costPriceCents: 0,
      salePriceCents: 0,
      isActive: true,
      optionValueIds: [],
    },
    onSubmit: async (values) => {
      const payload: CreateProductVariantSchema = {
        ...values,
        costPriceCents: solesToCents(values.costPriceCents),
        salePriceCents: solesToCents(values.salePriceCents),
      };

      await mutateAsync(
        { id: productId, data: payload },
        {
          onSuccess: () => {
            form.reset();
            setOpen(false);
            router.refresh();
            toast.success("Variante creada");
          },
          onError: (err) => toast.error(err.message),
        }
      );
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Agregar variante
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Nueva variante</SheetTitle>
          <SheetDescription>
            Agrega una nueva variante a este producto.
          </SheetDescription>
        </SheetHeader>
        <ProductVariantForm form={form} productId={productId}>
          <SheetFooter className="mt-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <form.Subscribe
              selector={(state) => [state.canSubmit, state.isSubmitting]}
            >
              {([canSubmit, isSubmitting]) => (
                <Button type="submit" disabled={!canSubmit || isSubmitting}>
                  {isPending ? (
                    <span className="flex items-center gap-2">
                      <Spinner />
                      Creando...
                    </span>
                  ) : (
                    <span>Crear</span>
                  )}
                </Button>
              )}
            </form.Subscribe>
          </SheetFooter>
        </ProductVariantForm>
      </SheetContent>
    </Sheet>
  );
}
