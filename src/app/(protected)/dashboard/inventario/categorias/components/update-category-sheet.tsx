"use client";

import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { CategoryForm } from "@/app/(protected)/dashboard/inventario/categorias/components/category-form";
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
import { useUpdateCategoryForm } from "@/models/categories/forms";
import type { CategoriesService } from "@/models/categories/mvc/service";
import { useUpdateCategory } from "@/models/categories/queries";
import type { UpdateCategorySchema } from "@/models/categories/schemas";

type Categories = Awaited<ReturnType<typeof CategoriesService.getAll>>;
type Category = Categories["data"][number];

interface UpdateCategorySheetProps extends React.ComponentPropsWithRef<
  typeof Sheet
> {
  category: Category | null;
}

export function UpdateCategorySheet({
  category,
  ...props
}: UpdateCategorySheetProps) {
  const { mutateAsync, isPending } = useUpdateCategory();
  const router = useRouter();

  const form = useUpdateCategoryForm({
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      parentId: category?.parentId ?? null,
      isActive: category?.isActive ?? true,
    },
    onSubmit: async (data: UpdateCategorySchema) => {
      if (!category) return;
      await mutateAsync(
        { id: category.id, data },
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
      );
    },
  });

  return (
    <Sheet {...props}>
      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader className="text-left">
          <SheetTitle>Update category</SheetTitle>
          <SheetDescription>
            Update the category details and save the changes
          </SheetDescription>
        </SheetHeader>
        <CategoryForm form={form} excludeId={category?.id}>
          <SheetFooter className="gap-2 pt-2 sm:space-x-0">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                Cancel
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
        </CategoryForm>
      </SheetContent>
    </Sheet>
  );
}
