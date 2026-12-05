"use client";

import { XCircle } from "lucide-react";
import { type ReactNode, useRef } from "react";

import { Button } from "@/components/ui/button";
import { PopoverTrigger } from "@/components/ui/popover";

type Props = {
  title?: string;
  children: ReactNode;
  onClear?: () => void;
};

export function DataTableFilterTrigger({ title, children, onClear }: Props) {
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="inline-flex min-w-0 max-w-full items-center gap-1">
      <PopoverTrigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          variant="outline"
          size="sm"
          className="min-w-0 shrink border-dashed font-normal"
        >
          {children}
        </Button>
      </PopoverTrigger>
      {onClear && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={title ? `Limpiar filtro de ${title}` : "Limpiar filtro"}
          onClick={() => {
            onClear();
            triggerRef.current?.focus();
          }}
        >
          <XCircle />
        </Button>
      )}
    </div>
  );
}

export function DataTableRemoveUnavailableOptions({ onRemove }: { onRemove: () => void }) {
  return (
    <div className="border-t p-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-auto min-h-8 w-full whitespace-normal"
        onClick={onRemove}
      >
        Quitar opciones no disponibles
      </Button>
    </div>
  );
}
