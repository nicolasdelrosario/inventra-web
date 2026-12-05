import Link from "next/link";

import { Button } from "@/components/ui/button";
import { DEFAULT_LOCALE } from "@/core/constants";
import { Routes } from "@/core/routes";
import { formatSolesFromCents } from "@/lib/money";
import type { ProductsService } from "@/models/products/mvc/service";
import type { StocksService } from "@/models/stocks/mvc/service";

type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  product: Product;
  stock?: Awaited<ReturnType<typeof StocksService.getProductBalance>>;
  canReadKardex: boolean;
};

const quantities = new Intl.NumberFormat(DEFAULT_LOCALE);

export function ProductInfoCard({ product, stock, canReadKardex }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {(stock || canReadKardex) && (
        <Card title={stock ? "Existencias" : "Historial de inventario"}>
          {stock && (
            <>
              <InfoRow label="Saldo físico" value={quantities.format(BigInt(stock.quantity))} />
              <InfoRow label="Reservado" value={quantities.format(BigInt(stock.reservedQuantity))} />
              <InfoRow label="Transferible" value={quantities.format(BigInt(stock.transferableQuantity))} />
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {stock && (
              <Button asChild size="sm" variant="outline">
                <Link href={{ pathname: Routes.stock.path, query: { stockProductId: product.id } }}>
                  Ver stock
                </Link>
              </Button>
            )}
            {canReadKardex && (
              <Button asChild size="sm" variant="outline">
                <Link href={{ pathname: Routes.kardex.path, query: { kardexProductId: product.id } }}>
                  Ver Kardex
                </Link>
              </Button>
            )}
          </div>
        </Card>
      )}

      <Card title="Información general">
        <InfoRow label="Descripción" value={product.description} />
        <InfoRow label="Categoría" value={product.categoryName} />
        <InfoRow label="Unidad de medida" value={product.unitOfMeasureName} />
        <InfoRow label="Código de barras" value={product.barcode} />
      </Card>

      <Card title="Precios y niveles de stock">
        <InfoRow
          label="Precio de costo"
          value={formatSolesFromCents(product.costPriceCents)}
        />
        <InfoRow
          label="Precio de venta"
          value={formatSolesFromCents(product.salePriceCents)}
        />
        <InfoRow label="Stock mínimo" value={product.minStock === 0 ? "Alerta desactivada" : quantities.format(product.minStock)} />
        <InfoRow label="Stock máximo" value={product.maxStock === 0 ? "Sin configurar" : quantities.format(product.maxStock)} />
      </Card>

      {product.customFieldValues.length > 0 && (
        <Card title="Campos personalizados">
          {product.customFieldValues.map((field) => (
            <InfoRow key={field.id} label={field.name} value={field.value === false ? "No" : field.value === true ? "Sí" : field.value} />
          ))}
        </Card>
      )}
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 border-t pt-4">
      <h2 className="mb-4 text-base font-semibold tracking-tight">
        {title}
      </h2>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-right font-medium">{value ?? "—"}</span>
    </div>
  );
}
