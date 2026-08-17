import { STATUS_META, type TripStatus } from "@/lib/statusMeta";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: TripStatus; className?: string }) {
  const meta = STATUS_META[status] ?? STATUS_META.scheduled;
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold",
        meta.className,
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {meta.label}
    </span>
  );
}
