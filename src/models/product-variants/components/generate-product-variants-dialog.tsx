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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMediaQuery } from "@/hooks/use-media-query";
import { ProductOptionsService } from "@/models/product-options/mvc/service";
import { useBulkCreateProductVariants } from "@/models/product-variants/queries";
import { buildVariantPreview, MAX_GENERATED_VARIANTS } from "@/models/product-variants/variant-generation";
import { ProductsService } from "@/models/products/mvc/service";

type ProductOptions = Awaited<
  ReturnType<typeof ProductOptionsService.getAllByProduct>
>;
type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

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
  const { mutateAsync, isPending, error, reset } = useBulkCreateProductVariants();
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState(() => buildVariantPreview([], product.sku));
  const { variants, exceedsLimit, needsValues, omittedEmptyValues } = preview;
  const skus = variants.map(({ sku }) => sku.trim());
  const duplicateSkus = new Set(skus.filter((sku, index) => skus.indexOf(sku) !== index));
  const skuError = skus.includes("")
    ? "Completa el SKU de cada variante."
    : duplicateSkus.size > 0
      ? "Asigna un SKU distinto a cada variante."
      : null;
  const submitDisabled = isPending || variants.length === 0 || !!skuError;

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    if (next) {
      reset();
      setPreview(buildVariantPreview(options, product.sku));
    }
    setOpen(next);
  }

  function updateSku(index: number, sku: string) {
    if (error) reset();
    setPreview((current) => ({
      ...current,
      variants: current.variants.map((variant, row) => row === index ? { ...variant, sku } : variant),
    }));
  }

  async function handleGenerate() {
    if (submitDisabled) return;
    const created = await mutateAsync({
      id: productId,
      data: {
        variants: variants.map((variant) => ({
          ...variant,
          costPriceCents: product.costPriceCents,
          salePriceCents: product.salePriceCents,
          isActive: true,
        })),
      },
    }).catch(() => null);
    if (!created) return;

    setOpen(false);
    router.refresh();
    toast.success(created.length === 1 ? "Variante generada" : `${created.length} variantes generadas`);
  }

  const previewMessage = exceedsLimit
    ? `La combinación supera el máximo de ${MAX_GENERATED_VARIANTS} variantes. Puedes crearlas de forma individual.`
    : needsValues
      ? "Agrega un valor a cada opción en la sección Opciones antes de generar."
      : variants.length === 0
        ? "Agrega una opción con valores para generar variantes."
        : null;
  const submitError = skuError ?? error?.message;

  const description = previewMessage ?? "Revisa los SKU antes de guardar las combinaciones.";

  const content = previewMessage ? null : (
    <>
      {omittedEmptyValues && (
        <p className="mb-2 text-sm text-muted-foreground">La vista previa omite los valores vacíos.</p>
      )}
      <div className="rounded-md border sm:max-h-80 sm:overflow-y-auto">
        <Table className="table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead>Combinación</TableHead>
              <TableHead>SKU</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {variants.map((v, i) => (
              <TableRow key={v.optionValueIds.join(",")}>
                <TableCell className="break-words whitespace-normal">
                  <TypographySmall>{v.name}</TypographySmall>
                </TableCell>
                <TableCell>
                  <Input
                    aria-label={`SKU para ${v.name}`}
                    aria-invalid={!v.sku.trim() || duplicateSkus.has(v.sku.trim())}
                    value={v.sku}
                    disabled={isPending}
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
        {variants.length === 1 ? "Se generará 1 variante" : `Se generarán ${variants.length} variantes`}
      </TypographyMuted>
      {submitError && <p role="alert" className="mt-2 break-words text-sm text-destructive">{submitError}</p>}
    </>
  );

  const actions = (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={() => handleOpenChange(false)}>
        Cancelar
      </Button>
      <Button type="button" onClick={handleGenerate} disabled={submitDisabled}>
        {isPending && <Loader className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
        {isPending ? "Generando…" : "Generar"}
      </Button>
    </>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        {showTrigger && (
          <DialogTrigger asChild>
            <Button size="sm">
              <Sparkles className="mr-2 size-4" />
              Generar variantes
            </Button>
          </DialogTrigger>
        )}

        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Generar variantes</DialogTitle>
            <DialogDescription role={previewMessage ? "status" : undefined}>
              {description}
            </DialogDescription>
          </DialogHeader>

          {content}

          <DialogFooter>{actions}</DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange}>
      {showTrigger && (
        <DrawerTrigger asChild>
          <Button size="sm">
            <Sparkles className="mr-2 size-4" />
            Generar variantes
          </Button>
        </DrawerTrigger>
      )}

      <DrawerContent>
        <DrawerHeader className="shrink-0">
          <DrawerTitle>Generar variantes</DrawerTitle>
          <DrawerDescription role={previewMessage ? "status" : undefined}>
            {description}
          </DrawerDescription>
        </DrawerHeader>

        {content && <div className="min-h-0 overflow-y-auto px-4 pb-2">{content}</div>}

        <DrawerFooter className="shrink-0">{actions}</DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
