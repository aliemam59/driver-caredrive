import { cn } from "@/lib/utils";

export function Spinner({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <div
      className={cn("animate-spin rounded-full border-4 border-muted border-t-primary", className)}
      style={{ width: size, height: size }}
    />
  );
}
