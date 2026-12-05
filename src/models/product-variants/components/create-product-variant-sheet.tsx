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
import { ProductVariantForm } from "@/models/product-variants/components/product-variant-form";
import { useProductVariantForm } from "@/models/product-variants/forms";
import { useCreateProductVariant } from "@/models/product-variants/queries";

type Props = { productId: string };

export function CreateProductVariantSheet({ productId }: Props) {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateProductVariant();
  const router = useRouter();

  const form = useProductVariantForm({
    defaultValues: {
      name: "",
      sku: "",
      costPrice: "",
      salePrice: "",
      isActive: true,
      optionValueIds: [],
    },
    onSubmit: async (data) => {
      const created = await mutateAsync({ id: productId, data }).catch(() => null);
      if (!created) return;
      form.reset();
      setOpen(false);
      router.refresh();
      toast.success("Variante creada");
    },
  });

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (next) resetMutation();
      setOpen(next);
    }}>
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
        <ProductVariantForm form={form} productId={productId} submitError={error?.message}>
          {(optionsUnavailable) => (
            <SheetFooter className="mt-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending || optionsUnavailable}>
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <Spinner />
                    Creando...
                  </span>
                ) : (
                  <span>Crear</span>
                )}
              </Button>
            </SheetFooter>
          )}
        </ProductVariantForm>
      </SheetContent>
    </Sheet>
  );
}
