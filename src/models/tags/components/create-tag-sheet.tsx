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
import { TagForm } from "@/models/tags/components/tag-form";
import { useCreateTagForm } from "@/models/tags/forms";
import { useCreateTag } from "@/models/tags/queries";

export function CreateTagSheet() {
  const [open, setOpen] = React.useState(false);

  const { mutateAsync, isPending } = useCreateTag();

  const router = useRouter();

  const form = useCreateTagForm({
    defaultValues: {
      name: "",
      color: "gray",
      isActive: true,
    },

    onSubmit: async (values) => {
      await mutateAsync(values, {
        onSuccess: () => {
          form.reset();
          setOpen(false);
          router.refresh();
          toast.success("Etiqueta creada");
        },

        onError: (err) => toast.error(err.message),
      });
    },
  });

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline">
          <Plus />
          Nueva etiqueta
        </Button>
      </SheetTrigger>

      <SheetContent className="flex flex-col gap-6 sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Crear etiqueta</SheetTitle>
          <SheetDescription>
            Completa los datos para crear una etiqueta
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
                  Creando...
                </span>
              ) : (
                <span>Crear</span>
              )}
            </Button>
          </SheetFooter>
        </TagForm>
      </SheetContent>
    </Sheet>
  );
}
