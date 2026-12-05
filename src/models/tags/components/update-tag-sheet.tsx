"use client";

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
} from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { TagForm } from "@/models/tags/components/tag-form";
import { useUpdateTagForm } from "@/models/tags/forms";
import type { TagsService } from "@/models/tags/mvc/service";
import { useUpdateTag } from "@/models/tags/queries";

type Tags = Awaited<ReturnType<typeof TagsService.getAll>>;

type Tag = Tags["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  tag: Tag | null;
};

export function UpdateTagSheet({ tag, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateTag();
  const [isRefreshing, startRefresh] = React.useTransition();
  const isSaving = isPending || isRefreshing;

  const router = useRouter();

  const form = useUpdateTagForm({
    defaultValues: {
      name: tag?.name ?? "",
      color: tag?.color ?? "gray",
      isActive: tag?.isActive ?? true,
    },

    onSubmit: async (data) => {
      if (!tag) return;

      await mutateAsync(
        {
          id: tag.id,
          data,
        },
        {
          onSuccess: () => {
            startRefresh(() => {
              router.refresh();
              props.onOpenChange?.(false);
            });
            toast.success("Etiqueta actualizada");
          },

          onError: (err) => toast.error(err.message),
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet {...props} onOpenChange={(open) => {
      if (!isSaving) props.onOpenChange?.(open);
    }}>
      <SheetContent
        className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(`tag-actions-${tag?.id}`);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Editar etiqueta</SheetTitle>
          <SheetDescription>
            {tag?.name.trim() || "Etiqueta sin nombre"}
          </SheetDescription>
        </SheetHeader>

        <TagForm form={form}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isSaving}>Cancelar</Button>
            </SheetClose>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </TagForm>
      </SheetContent>
    </Sheet>
  );
}
