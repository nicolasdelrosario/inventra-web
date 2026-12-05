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
import { CategoryForm } from "@/models/categories/components/category-form";
import { useUpdateCategoryForm } from "@/models/categories/forms";
import type { CategoriesService } from "@/models/categories/mvc/service";
import { useUpdateCategory } from "@/models/categories/queries";
import type { UpdateCategorySchema } from "@/models/categories/schemas";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

type Props = React.ComponentPropsWithRef<typeof Sheet> & {
  category: Category | null;
};

export function UpdateCategorySheet({ category, ...props }: Props) {
  const { mutateAsync, isPending } = useUpdateCategory();
  const router = useRouter();

  const form = useUpdateCategoryForm({
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? null,
      parentId: category?.parentId ?? null,
      isActive: category?.isActive ?? true,
      tagIds: category?.tags.map((tag) => tag.id) ?? [],
    },
    onSubmit: async (data: UpdateCategorySchema) => {
      if (!category) return;
      await mutateAsync(
        {
          id: category.id,
          data: {
            ...data,
            parentId: data.parentId === category.parentId ? undefined : data.parentId,
            tagIds: form.getFieldMeta("tagIds")?.isDirty ? data.tagIds : undefined,
          },
        },
        {
          onSuccess: () => {
            props.onOpenChange?.(false);
            router.refresh();
            toast.success("Categoría actualizada");
          },
          onError: (err) => {
            toast.error(err.message);
          },
        }
      ).catch(() => undefined);
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent
        className="gap-2 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          const trigger = document.getElementById(`category-actions-${category?.id}`);
          if (!trigger) return;
          event.preventDefault();
          trigger.focus();
        }}
      >
        <SheetHeader className="text-left">
          <SheetTitle>Editar categoría</SheetTitle>
          <SheetDescription>
            {category?.name.trim() || "Categoría sin nombre"}
          </SheetDescription>
        </SheetHeader>
        <CategoryForm form={form} categoryId={category?.id} parentName={category?.parentName} assignedTags={category?.tags}>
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
                  Guardando...
                </span>
              ) : (
                <span>Guardar</span>
              )}
            </Button>
          </SheetFooter>
        </CategoryForm>
      </SheetContent>
    </Sheet>
  );
}
