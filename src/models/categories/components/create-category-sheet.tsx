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
import { CategoryForm } from "@/models/categories/components/category-form";
import { useCreateCategoryForm } from "@/models/categories/forms";
import { useCreateCategory } from "@/models/categories/queries";
import type { CreateCategorySchema } from "@/models/categories/schemas";

export function CreateCategorySheet() {
  const [open, setOpen] = React.useState(false);
  const { mutateAsync, isPending } = useCreateCategory();
  const router = useRouter();

  const form = useCreateCategoryForm({
    defaultValues: {
      name: "",
      description: null,
      parentId: null,
      isActive: true,
      tagIds: [],
    },
    onSubmit: async (values: CreateCategorySchema) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Categoría creada");
        },
        onError: (err) => {
          toast.error(err.message);
        },
      }).catch(() => undefined);
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus />
          Nueva categoría
        </Button>
      </SheetTrigger>
      <SheetContent className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Crear categoría</SheetTitle>
          <SheetDescription className="sr-only">Datos de la nueva categoría</SheetDescription>
        </SheetHeader>
        <CategoryForm form={form}>
          <SheetFooter className="shrink-0 flex-row justify-end border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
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
        </CategoryForm>
      </SheetContent>
    </Sheet>
  );
}
