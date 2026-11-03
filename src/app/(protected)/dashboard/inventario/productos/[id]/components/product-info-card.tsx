import { TypographySmall } from "@/components/typography";
import { formatSolesFromCents } from "@/lib/money";
import type { ProductsService } from "@/models/products/mvc/service";

type Product = Awaited<ReturnType<typeof ProductsService.getById>>;

type Props = {
  product: Product;
};

export function ProductInfoCard({ product }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="Información general">
        <InfoRow label="Descripción" value={product.description} />
        <InfoRow label="Categoría" value={product.categoryName} />
        <InfoRow label="Unidad de medida" value={product.unitOfMeasureName} />
        <InfoRow label="Código de barras" value={product.barcode} />
      </Card>

      <Card title="Precios y stock">
        <InfoRow
          label="Precio de costo"
          value={formatSolesFromCents(product.costPriceCents)}
        />
        <InfoRow
          label="Precio de venta"
          value={formatSolesFromCents(product.salePriceCents)}
        />
        <InfoRow label="Stock mínimo" value={product.minStock} />
        <InfoRow label="Stock máximo" value={product.maxStock} />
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
    <div className="rounded-lg border bg-background p-4">
      <TypographySmall className="mb-4 block text-muted-foreground">
        {title}
      </TypographySmall>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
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
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value ?? "—"}</span>
    </div>
  );
}
