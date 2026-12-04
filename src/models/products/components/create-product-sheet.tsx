"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Routes } from "@/core/routes";
import { ProductForm } from "@/models/products/components/product-form";
import { useProductForm } from "@/models/products/forms";
import { useCreateProduct } from "@/models/products/queries";

export function CreateProductSheet() {
  const [open, setOpen] = React.useState(false);
  const [formReset, setFormReset] = React.useState(0);
  const { mutateAsync, isPending, error, reset: resetMutation } = useCreateProduct();
  const router = useRouter();

  const form = useProductForm({
    defaultValues: {
      name: "",
      description: null,
      sku: "",
      barcode: null,
      categoryId: null,
      unitOfMeasureId: null,
      hasVariants: false,
      hasLots: false,
      minStock: 0,
      maxStock: 0,
      costPrice: "",
      salePrice: "",
      isActive: true,
      tagIds: [],
    },
    onSubmit: async (values) => {
      const created = await mutateAsync(values).catch(() => null);
      if (!created) return;
      form.reset();
      setOpen(false);
      router.refresh();
      toast.success("Producto creado", {
        action: {
          label: values.hasVariants ? "Configurar variantes" : "Ver ficha",
          onClick: () => router.push(`${Routes.products.path}/${created.id}#variantes`),
        },
      });
    },
  });

  return (
    <Sheet open={open} onOpenChange={(next) => {
      if (!next) form.reset();
      if (next && !open) {
        resetMutation();
        setFormReset((value) => value + 1);
      }
      setOpen(next);
    }}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nuevo producto
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-6 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear producto</SheetTitle>
          <SheetDescription>
            Completa los datos para crear un nuevo producto
          </SheetDescription>
        </SheetHeader>
        <ProductForm form={form} isCreating resetKey={`create-${formReset}`} submitError={error?.message}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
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
        </ProductForm>
      </SheetContent>
    </Sheet>
  );
}
