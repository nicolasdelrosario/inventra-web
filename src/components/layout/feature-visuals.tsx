import type { ComponentType } from "react";

import { IsoBox } from "@/components/layout/iso-box";
import type { FeatureId } from "@/config/landing";
import { cn } from "@/lib/utils";

const variants = [
  { grind: "En grano", skus: ["CAF-250-G", "CAF-500-G", "CAF-1000-G"] },
  { grind: "Molido", skus: ["CAF-250-M", "CAF-500-M", "CAF-1000-M"] },
];

function ProductVariants() {
  return (
    <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-2 gap-y-2 text-xs sm:gap-x-3 sm:text-sm lg:grid-cols-[auto_1fr_1fr_1fr]">
      <span />
      {["250 g", "500 g", "1 kg"].map((size) => (
        <span
          key={size}
          className="pb-1 text-muted-foreground nth-4:hidden lg:nth-4:inline"
        >
          {size}
        </span>
      ))}
      {variants.map(({ grind, skus }) => (
        <div key={grind} className="contents">
          <span className="pr-1 text-muted-foreground sm:pr-3">{grind}</span>
          {skus.map((sku) => (
            <span
              key={sku}
              className="truncate rounded-md bg-background px-3 py-3 font-mono text-xs ring-1 ring-rule nth-4:hidden lg:nth-4:inline"
            >
              {sku}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const warehouses = [
  { name: "Almacén central", quantity: 96 },
  { name: "Tienda Miraflores", quantity: 36 },
  { name: "Tienda Surco", quantity: 18 },
];

function WarehouseBalances() {
  return (
    <div className="space-y-4 text-sm">
      {warehouses.map(({ name, quantity }) => (
        <div key={name}>
          <div className="flex justify-between">
            <span>{name}</span>
            <span className="font-semibold tabular-nums">{quantity}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-rule">
            <div
              className="h-full rounded-full bg-chart-3"
              style={{
                width: `${(quantity / warehouses[0]!.quantity) * 100}%`,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

const ORDERED_BOXES = 6;
const RECEIVED_BOXES = 4;

function PurchaseReceipt() {
  return (
    <div>
      <svg viewBox="0 0 384 62" className="w-full">
        {Array.from({ length: ORDERED_BOXES }, (_, index) => (
          <IsoBox
            key={index}
            x={28 + index * 65.6}
            y={43}
            tone={index < RECEIVED_BOXES ? "stock" : "empty"}
          />
        ))}
      </svg>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm">
        <span>
          Recibidas <span className="font-semibold tabular-nums">80</span> de{" "}
          <span className="tabular-nums">120</span>
        </span>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-action-text dark:bg-primary/30">
          Parcial
        </span>
      </div>
    </div>
  );
}

const lots = [
  { number: "L-0412", days: 12, quantity: 18 },
  { number: "L-0467", days: 95, quantity: 30 },
  { number: "L-0503", days: 180, quantity: 48 },
];
const LOT_HORIZON_DAYS = 180;

function LotExpiry() {
  return (
    <div className="divide-y divide-rule border-y border-rule text-sm">
      {lots.map(({ number, days, quantity }) => {
        const soon = days <= 30;
        return (
          <div
            key={number}
            className="grid grid-cols-[3.5rem_1fr_8rem] items-center gap-4 py-3.5 lg:grid-cols-[4rem_1fr_8.5rem_4rem]"
          >
            <span className="font-mono text-xs">{number}</span>
            <span className="h-2 rounded-full bg-rule">
              <span
                className={cn(
                  "block h-full rounded-full",
                  soon ? "bg-destructive" : "bg-chart-3"
                )}
                style={{ width: `${(days / LOT_HORIZON_DAYS) * 100}%` }}
              />
            </span>
            <span
              className={cn(
                "tabular-nums",
                soon ? "font-medium text-destructive" : "text-muted-foreground"
              )}
            >
              Vence en {days} días
            </span>
            <span className="hidden text-right tabular-nums lg:block">
              {quantity} uds.
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Saldo tras cada asiento; cada escalón es la entrada o salida que lo cambió.
const balances = [40, 120, 102, 96, 66, 90, 60, 108];
const STEP = 80;
const CHART_HEIGHT = 130;
const balanceY = (balance: number) => CHART_HEIGHT - balance;
const balancePath = balances
  .map((balance, index) =>
    index === 0
      ? `M0 ${balanceY(balance)}H${STEP}`
      : `V${balanceY(balance)}H${(index + 1) * STEP}`
  )
  .join("");

function KardexBalance() {
  const width = balances.length * STEP;
  return (
    <svg
      viewBox={`0 -20 ${width} ${CHART_HEIGHT + 54}`}
      className="w-full overflow-visible"
    >
      <path
        className="fill-primary/10 dark:fill-primary/30"
        d={`${balancePath}V${CHART_HEIGHT}H0Z`}
      />
      <path
        className="fill-none stroke-chart-3"
        strokeWidth={3}
        strokeLinejoin="round"
        d={balancePath}
      />
      <path className="stroke-rule" d={`M0 ${CHART_HEIGHT}H${width}`} />
      {balances.map((balance, index) => {
        const change = balance - (balances[index - 1] ?? 0);
        return (
          <g
            key={index}
            className="fill-foreground text-[25px] tabular-nums lg:text-[17px]"
          >
            <text
              x={index * STEP + STEP / 2}
              y={balanceY(balance) - 9}
              textAnchor="middle"
              className="font-semibold"
            >
              {balance}
            </text>
            <text
              x={index * STEP + STEP / 2}
              y={CHART_HEIGHT + 28}
              textAnchor="middle"
              className="fill-muted-foreground"
            >
              {change > 0 ? `+${change}` : `−${Math.abs(change)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const reportRows = [
  "Almacén,Producto,Cantidad",
  "Almacén central,Café de altura,96",
  "Tienda Miraflores,Café de altura,36",
  "Tienda Surco,Café de altura,18",
];

function CsvReport() {
  return (
    <div className="overflow-hidden rounded-lg bg-background ring-1 ring-rule">
      <p className="border-b border-rule px-4 py-2.5 text-xs font-medium">
        stock.csv
      </p>
      <div className="space-y-1.5 px-4 py-4 font-mono text-[0.6875rem] sm:text-xs">
        {reportRows.map((row, index) => (
          <p
            key={row}
            className={cn("truncate", index === 0 && "text-action-text")}
          >
            {row}
          </p>
        ))}
      </div>
    </div>
  );
}

export const featureVisuals: Record<FeatureId, ComponentType> = {
  products: ProductVariants,
  warehouses: WarehouseBalances,
  purchases: PurchaseReceipt,
  lots: LotExpiry,
  kardex: KardexBalance,
  reports: CsvReport,
};
