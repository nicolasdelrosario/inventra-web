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
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Etiqueta actualizada");
          },

          onError: (err) => toast.error(err.message),
        }
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Editar etiqueta</SheetTitle>
          <SheetDescription>
            Edita la etiqueta y guarda cambios
          </SheetDescription>
        </SheetHeader>

        <TagForm form={form}>
          <SheetFooter>
            <SheetClose asChild>
              <Button variant="outline">Cancelar</Button>
            </SheetClose>

            <Button type="submit" disabled={isPending}>
              {isPending ? (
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
