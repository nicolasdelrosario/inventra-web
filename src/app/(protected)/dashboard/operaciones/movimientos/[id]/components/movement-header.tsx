"use client";

import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpFromLine,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MOVEMENT_REASON_LABEL, MovementType } from "@/core/constants";
import { Routes } from "@/core/routes";
import type { MovementsService } from "@/models/movements/mvc/service";

type Movement = Awaited<ReturnType<typeof MovementsService.getById>>;

type Props = {
  movement: Movement;
};

const movementTypeConfig: Record<
  MovementType,
  {
    label: string;
    icon: React.ElementType;
    variant: "default" | "destructive" | "secondary";
  }
> = {
  [MovementType.ENTRY]: {
    label: "Entrada",
    icon: ArrowDownToLine,
    variant: "default",
  },
  [MovementType.EXIT]: {
    label: "Salida",
    icon: ArrowUpFromLine,
    variant: "destructive",
  },
  [MovementType.TRANSFER]: {
    label: "Transferencia",
    icon: ArrowLeftRight,
    variant: "secondary",
  },
};

export function MovementHeader({ movement }: Props) {
  const config = movementTypeConfig[movement.type];
  const Icon = config.icon;

  return (
    <header className="flex items-start justify-between gap-4 border-b pb-7">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Button variant="ghost" size="icon" asChild className="-ml-2">
            <Link href={Routes.movements.path} aria-label="Volver a movimientos">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <h1 className="min-w-0 text-3xl font-semibold tracking-tight sm:text-4xl">Detalle de movimiento</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={config.variant}>
            <Icon className="mr-1 size-3" />
            {config.label}
          </Badge>
          <Badge variant="outline">
            {MOVEMENT_REASON_LABEL[movement.reason]}
          </Badge>
          {movement.referenceNumber && (
            <Badge variant="outline">{movement.referenceNumber}</Badge>
          )}
        </div>
      </div>
    </header>
  );
}
