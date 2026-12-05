import { formatDate } from "@/lib/format";
import type { MovementsService } from "@/models/movements/mvc/service";

type Movement = Awaited<ReturnType<typeof MovementsService.getSummaryById>>;

type Props = {
  movement: Movement;
};

export function MovementInfoCard({ movement }: Props) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="Información general">
        <InfoRow label="Origen" value={movement.warehouseOriginName} />
        <InfoRow label="Destino" value={movement.warehouseDestinationName} />
        <InfoRow label="Responsable" value={movement.userName} />
        <InfoRow label="Fecha" value={formatDate(movement.createdAt)} />
      </Card>
      <Card title="Notas">
        <InfoRow label="Notas" value={movement.notes} />
      </Card>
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
