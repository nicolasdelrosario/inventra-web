import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Shell } from "@/components/shell";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  listHref: string;
  listLabel: string;
};

export function DetailNotFound({ title, listHref, listLabel }: Props) {
  return (
    <Shell className="max-w-6xl min-w-0 gap-5 px-4 pt-8 sm:px-6 sm:pt-10">
      <div className="flex max-w-lg flex-col gap-3 border-b pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h1>
        <p className="text-muted-foreground">
          Revisa el enlace o busca el registro en el listado.
        </p>
      </div>
      <Button asChild className="min-h-10 w-fit">
        <Link href={listHref}>
          <ArrowLeft aria-hidden="true" data-icon="inline-start" />
          {listLabel}
        </Link>
      </Button>
    </Shell>
  );
}
