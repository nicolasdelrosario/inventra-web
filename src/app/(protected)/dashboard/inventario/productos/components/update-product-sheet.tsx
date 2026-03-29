"use client";

import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { ProductForm } from "@/app/(protected)/dashboard/inventario/productos/components/product-form";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { centsToSoles, solesToCents } from "@/lib/money";
import { useUpdateProductForm } from "@/models/products/forms";
import type { ProductsService } from "@/models/products/mvc/service";
import { useUpdateProduct } from "@/models/products/queries";
import type { UpdateProductSchema } from "@/models/products/schemas";

type Products = Awaited<ReturnType<typeof ProductsService.getAll>>;
type Product = Products["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  product: Product | null;
};

export function UpdateProductSheet({ product, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateProduct();
  const router = useRouter();

  const form = useUpdateProductForm({
    defaultValues: {
      name: product?.name ?? "",
      description: product?.description ?? null,
      sku: product?.sku ?? "",
      barcode: product?.barcode ?? null,
      categoryId: product?.categoryId ?? null,
      unitOfMeasureId: product?.unitOfMeasureId ?? null,
      hasVariants: product?.hasVariants ?? false,
      hasLots: product?.hasLots ?? false,
      minStock: product?.minStock ?? 0,
      maxStock: product?.maxStock ?? 0,
      costPrice: product?.costPrice ? centsToSoles(product.costPrice) : 0,
      salePrice: product?.salePrice ? centsToSoles(product.salePrice) : 0,
      isActive: product?.isActive ?? true,
      tagIds: product?.tags.map((tag) => tag.id) ?? [],
    },
    onSubmit: async (data: UpdateProductSchema) => {
      if (!product) return;

      const payload: UpdateProductSchema = {
        ...data,
        costPrice: solesToCents(data.costPrice),
        salePrice: solesToCents(data.salePrice),
      };

      await mutateAsync(
        { id: product.id, data: payload },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Producto actualizado");
          },
          onError: (err) => {
            toast.error(err.message);
          },
        }
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Editar producto</SheetTitle>
          <SheetDescription>
            Actualiza el producto y guarda los cambios
          </SheetDescription>
        </SheetHeader>
        <ProductForm form={form}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancelar
              </Button>
            </SheetClose>
            <Button type="submit" disabled={isPending}>
              {isPending && (
                <Loader
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Guardar
            </Button>
          </SheetFooter>
        </ProductForm>
      </SheetContent>
    </Sheet>
  );
}
