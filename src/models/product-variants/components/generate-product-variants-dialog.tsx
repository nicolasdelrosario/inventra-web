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
import { ProductVariantCombinationConflictError } from "@/models/product-variants/combination-conflict";
import type { ProductVariantsService } from "@/models/product-variants/mvc/service";
import { useBulkCreateProductVariants, useVariantGenerationPreview } from "@/models/product-variants/queries";
import { MAX_GENERATED_VARIANTS } from "@/models/product-variants/variant-generation";

type Preview = Awaited<ReturnType<typeof ProductVariantsService.getGenerationPreview>>;

export function GenerateProductVariantsDialog({ productId }: { productId: string }) {
  const router = useRouter();
  const { mutateAsync, isPending, error, reset } = useBulkCreateProductVariants();
  const { refetch, isFetching, error: previewError } = useVariantGenerationPreview({
    variables: { id: productId }, enabled: false, retry: false,
  });
  const isDesktop = useMediaQuery("(min-width: 640px)");

  const [open, setOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<Preview | null>(null);
  const [skuEdits, setSkuEdits] = React.useState(() => new Map<string, string>());
  const variants = (preview?.variants ?? []).map((variant) => ({ ...variant, sku: skuEdits.get(variant.key) ?? variant.sku }));
  const skus = variants.map(({ sku }) => sku.trim());
  const duplicateSkus = new Set(skus.filter((sku, index) => skus.indexOf(sku) !== index));
  const skuError = skus.includes("")
    ? "Completa el SKU de cada variante."
    : duplicateSkus.size > 0
      ? "Asigna un SKU distinto a cada variante."
      : null;
  const combinationConflict = error instanceof ProductVariantCombinationConflictError;
  const needsRefresh = combinationConflict || !!previewError;
  const isWorking = isPending || isFetching;
  const primaryDisabled = isWorking || (!needsRefresh && (variants.length === 0 || !!skuError));

  async function refreshPreview() {
    const result = await refetch({ cancelRefetch: false });
    if (!result.isSuccess || !result.data) return;
    const next = result.data;
    const visibleKeys = new Set(next.variants.map(({ key }) => key));
    setSkuEdits((current) => new Map([...current].filter(([key]) => visibleKeys.has(key))));
    setPreview(next);
    reset();
  }

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    if (next) {
      reset();
      setPreview(null);
      setSkuEdits(new Map());
      void refreshPreview();
    }
    setOpen(next);
  }

  function updateSku(key: string, sku: string) {
    if (error && !combinationConflict) reset();
    setSkuEdits((current) => new Map(current).set(key, sku));
  }

  async function handleGenerate() {
    if (primaryDisabled || !preview) return;
    const created = await mutateAsync({
      id: productId,
      data: {
        onlyMissingCombinations: true,
        variants: variants.map(({ name, sku, optionValueIds }) => ({
          name, sku, optionValueIds,
          costPriceCents: preview.costPriceCents,
          salePriceCents: preview.salePriceCents,
          isActive: true,
        })),
      },
    }).catch(() => null);
    if (!created) return;

    setOpen(false);
    router.refresh();
    toast.success(created.length === 1 ? "Variante generada" : `${created.length} variantes generadas`);
  }

  let previewMessage: string | null = null;
  if (!preview) previewMessage = !isFetching && previewError ? previewError.message : "Cargando combinaciones…";
  else if (preview.exceedsLimit) previewMessage = `Hay más de ${MAX_GENERATED_VARIANTS} combinaciones pendientes. Puedes crear variantes de forma individual.`;
  else if (preview.needsValues) previewMessage = "Agrega un valor a cada opción en la sección Opciones antes de generar.";
  else if (!variants.length) {
    previewMessage = preview.existingCount
      ? "Todas las combinaciones ya tienen una variante."
      : "Agrega una opción con valores para generar variantes.";
  }
  const submitError = error?.message ?? previewError?.message ?? skuError;

  const description = previewMessage ?? "Revisa los SKU antes de guardar las combinaciones.";

  function skuInput(variant: Preview["variants"][number]) {
    return (
      <Input
        aria-label={`SKU para ${variant.name}`}
        aria-invalid={!variant.sku.trim() || duplicateSkus.has(variant.sku.trim())}
        value={variant.sku}
        disabled={isWorking}
        onChange={(event) => updateSku(variant.key, event.target.value)}
        className="h-8 font-mono"
      />
    );
  }

  const content = !preview || previewMessage ? null : (
    <>
      {!needsRefresh && preview.existingCount > 0 && (
        <p className="mb-2 text-sm text-muted-foreground">
          {preview.existingCount === 1
            ? "Una combinación ya tiene variante."
            : `${preview.existingCount} combinaciones ya tienen variante.`}
        </p>
      )}
      {preview.omittedEmptyValues && (
        <p className="mb-2 text-sm text-muted-foreground">La vista previa omite los valores vacíos.</p>
      )}
      {isDesktop ? (
        <div className="max-h-80 overflow-y-auto rounded-md border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead>Combinación</TableHead>
                <TableHead>SKU</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {variants.map((variant) => (
                <TableRow key={variant.key}>
                  <TableCell className="break-words whitespace-normal">
                    <TypographySmall>{variant.name}</TypographySmall>
                  </TableCell>
                  <TableCell>{skuInput(variant)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <ul aria-label="Combinaciones" className="divide-y rounded-md border">
          {variants.map((variant) => (
            <li key={variant.key} className="grid min-w-0 gap-1 p-2">
              <TypographySmall className="wrap-anywhere">{variant.name}</TypographySmall>
              {skuInput(variant)}
            </li>
          ))}
        </ul>
      )}

      {!needsRefresh && (
        <TypographyMuted className="text-sm">
          {variants.length === 1 ? "Se generará 1 variante" : `Se generarán ${variants.length} variantes`}
        </TypographyMuted>
      )}
      {submitError && <p role="alert" className="mt-2 break-words text-sm text-destructive">{submitError}</p>}
    </>
  );

  const actions = (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={() => handleOpenChange(false)}>
        Cancelar
      </Button>
      <Button
        type="button"
        onClick={() => {
          if (primaryDisabled) return;
          if (needsRefresh) void refreshPreview();
          else void handleGenerate();
        }}
        aria-disabled={primaryDisabled || undefined}
        className="aria-disabled:opacity-50"
      >
        {isWorking && <Loader className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
        {isPending ? "Generando…" : isFetching ? "Cargando…" : needsRefresh ? "Actualizar combinaciones" : "Generar"}
      </Button>
    </>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button size="sm">
            <Sparkles className="size-4" />
            Generar variantes
          </Button>
        </DialogTrigger>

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
      <DrawerTrigger asChild>
        <Button size="sm">
          <Sparkles className="size-4" />
          Generar variantes
        </Button>
      </DrawerTrigger>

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
