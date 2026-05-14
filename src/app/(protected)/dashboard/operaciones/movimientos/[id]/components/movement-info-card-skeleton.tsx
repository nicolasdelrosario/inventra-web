import { Skeleton } from "@/components/ui/skeleton";

export function MovementInfoCardSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <CardSkeleton rows={4} />
      <CardSkeleton rows={1} />
    </div>
  );
}

function CardSkeleton({ rows }: { rows: number }) {
  return (
    <div className="rounded-lg border p-4">
      <Skeleton className="mb-4 h-5 w-36" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex justify-between gap-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
