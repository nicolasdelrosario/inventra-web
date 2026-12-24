"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";

import {
  canRegister,
  currentBalance,
  initialMovements,
  MIN_STOCK,
  registerMovement,
  type SampleAction,
  sampleActions,
} from "@/components/layout/inventory-sample";
import { InventoryStage } from "@/components/layout/inventory-stage";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const VISIBLE_MOVEMENTS = 3;

// `aria-disabled` conserva el foco del teclado cuando la acción deja de aplicar.
const inactiveClassName =
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

function signed(quantity: number) {
  return quantity > 0 ? `+${quantity}` : `−${Math.abs(quantity)}`;
}

export function InventoryDemo() {
  const [movements, setMovements] = useState(initialMovements);
  const balance = currentBalance(movements);
  const lowStock = balance < MIN_STOCK;
  const changed = movements.length > initialMovements.length;

  const register = (action: SampleAction) =>
    setMovements((current) => registerMovement(current, action));

  return (
    <div className="min-w-0">
      <InventoryStage
        balance={balance}
        className="mx-auto w-full max-w-[33rem]"
      />
      <div className="relative -mt-12 overflow-hidden rounded-xl border border-rule bg-card shadow-xl shadow-primary/10 sm:-mt-24">
        <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6">
          <div className="min-w-0">
            <p className="font-semibold">Café de altura</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono">CAF-250</span> · Almacén central
            </p>
          </div>
          <p className="text-right">
            <span className="block text-4xl leading-none font-semibold tracking-tight tabular-nums">
              {balance}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              unidades, mínimo {MIN_STOCK}
            </span>
          </p>
        </div>

        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">
            Kardex de ejemplo, del movimiento más reciente al más antiguo
          </caption>
          <thead>
            <tr className="border-y border-rule text-xs text-muted-foreground">
              <th
                scope="col"
                className="px-5 py-2 text-left font-medium sm:px-6"
              >
                Movimiento
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Cantidad
              </th>
              <th
                scope="col"
                className="px-5 py-2 text-right font-medium sm:px-6"
              >
                Saldo
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {movements.slice(0, VISIBLE_MOVEMENTS).map((movement) => (
              <tr
                key={movement.id}
                className="border-b border-rule transition-colors duration-700 first:bg-primary/5 motion-reduce:transition-none dark:first:bg-primary/20"
              >
                <td className="px-5 py-2.5 sm:px-6">
                  {movement.type}{" "}
                  <span className="text-foreground/75">
                    · {movement.reason}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-right">
                  {signed(movement.quantity)}
                </td>
                <td className="px-5 py-2.5 text-right font-semibold sm:px-6">
                  {movement.balance}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="px-5 py-4 sm:px-6">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className={cn("h-10 flex-1 px-3", inactiveClassName)}
              onClick={() => register("exit")}
              aria-disabled={!canRegister(balance, "exit")}
            >
              <Minus aria-hidden />
              Salida de {Math.abs(sampleActions.exit.quantity)}
            </Button>
            <Button
              type="button"
              variant="outline"
              className={cn("h-10 flex-1 px-3", inactiveClassName)}
              onClick={() => register("entry")}
              aria-disabled={!canRegister(balance, "entry")}
            >
              <Plus aria-hidden />
              Entrada de {sampleActions.entry.quantity}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-10", inactiveClassName)}
              onClick={() => setMovements(initialMovements)}
              aria-disabled={!changed}
              aria-label="Reiniciar el ejemplo"
            >
              <RotateCcw aria-hidden />
            </Button>
          </div>
          <p role="status" className="mt-3 min-h-5 text-xs leading-5">
            {lowStock ? (
              <span className="font-medium text-destructive">
                Stock bajo. {balance} en existencias (mínimo {MIN_STOCK}).
              </span>
            ) : (
              <span className="text-muted-foreground">
                {changed
                  ? `${movements[0]?.type} registrada. Saldo: ${balance} unidades.`
                  : "Ejemplo ilustrativo. Registra un movimiento y mira cómo cambia el almacén."}
              </span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
