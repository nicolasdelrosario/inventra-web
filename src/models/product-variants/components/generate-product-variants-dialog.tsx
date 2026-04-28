"use client";

import { Loader, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { TypographyMuted, TypographySmall } from "@/components/typography";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { useBulkCreateProductVariants } from "@/models/product-variants/queries";
import type { CreateProductVariantSchema } from "@/models/product-variants/schemas";
import { ProductsService } from "@/models/products/mvc/service";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getAllByProduct>
>;
type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type GeneratedVariant = Pick<
  CreateProductVariantSchema,
  "name" | "sku" | "optionValueIds"
>;

function cartesian<T>(arrays: T[][]): T[][] {
  return arrays.reduce<T[][]>(
    (acc, arr) => acc.flatMap((combo) => arr.map((item) => [...combo, item])),
    [[]]
  );
}

function generateVariants(
  options: ProductOptions,
  baseSku: string
): GeneratedVariant[] {
  if (!options.length) return [];

  const validOptions = options.filter((o) => o.values.length > 0);

  if (!validOptions.length) return [];

  const combinations = cartesian(validOptions.map((o) => o.values));

  return combinations.map((combo) => ({
    name: combo.map((v) => v.value).join(" / "),
    sku:
      baseSku +
      "-" +
      combo.map((v) => v.value.toUpperCase().replace(/\s+/g, "-")).join("-"),
    optionValueIds: combo.map((v) => v.id),
  }));
}

type Props = {
  productId: string;
  product: Product;
  options: ProductOptions;
  showTrigger?: boolean;
};

export function GenerateProductVariantsDialog({
  productId,
  product,
  options,
  showTrigger = true,
}: Props) {
  const router = useRouter();
  const { mutateAsync, isPending } = useBulkCreateProductVariants();
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const [open, setOpen] = React.useState(false);
  const [variants, setVariants] = React.useState<GeneratedVariant[]>([]);

  React.useEffect(() => {
    if (open) {
      setVariants(generateVariants(options, product.sku));
    }
  }, [open, options, product.sku]);

  const updateSku = (index: number, sku: string) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, sku } : v))
    );
  };

  async function handleGenerate() {
    try {
      if (variants.length === 0) {
        toast.error("No hay variantes para generar");
        return;
      }

      if (variants.length > 100) {
        toast.error("Máximo 100 variantes permitidas");
        return;
      }

      const hasDuplicateSkus =
        new Set(variants.map((v) => v.sku)).size !== variants.length;

      if (hasDuplicateSkus) {
        toast.error("Hay SKUs duplicados");
        return;
      }

      await mutateAsync({
        id: productId,
        data: {
          variants: variants.map((v) => ({
            ...v,
            costPriceCents: product.costPriceCents,
            salePriceCents: product.salePriceCents,
            isActive: true,
          })),
        },
      });

      setOpen(false);
      router.refresh();
      toast.success(`${variants.length} variantes generadas`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al generar");
    }
  }

  const content = (
    <>
      <div className="max-h-80 overflow-y-auto rounded-md border">
        <Table>
          <TableBody>
            {variants.map((v, i) => (
              <TableRow key={i}>
                <TableCell>
                  <TypographySmall>{v.name}</TypographySmall>
                </TableCell>
                <TableCell>
                  <Input
                    value={v.sku}
                    onChange={(e) => updateSku(i, e.target.value)}
                    className="h-8 font-mono"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <TypographyMuted className="text-sm">
        Se generarán {variants.length} variantes
      </TypographyMuted>
    </>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        {showTrigger && (
          <DialogTrigger asChild>
            <Button size="sm">
              <Sparkles className="mr-2 size-4" />
              Generar variantes
            </Button>
          </DialogTrigger>
        )}

        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Generar variantes</DialogTitle>
            <DialogDescription>
              Genera automáticamente combinaciones de opciones del producto
            </DialogDescription>
          </DialogHeader>

          {content}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isPending || variants.length === 0}
            >
              {isPending && <Loader className="mr-2 size-4 animate-spin" />}
              Generar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      {showTrigger && (
        <DrawerTrigger asChild>
          <Button size="sm">
            <Sparkles className="mr-2 size-4" />
            Generar
          </Button>
        </DrawerTrigger>
      )}

      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Generar variantes</DrawerTitle>
          <DrawerDescription>
            Genera combinaciones automáticamente
          </DrawerDescription>
        </DrawerHeader>

        <div className="px-4 pb-2">{content}</div>

        <DrawerFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={isPending || variants.length === 0}
          >
            {isPending && <Loader className="mr-2 size-4 animate-spin" />}
            Generar
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
