import { Badge } from "@/components/ui/badge";
import { ENTRY_STATUS_LABEL } from "@/lib/queue";
import type { EntryStatus } from "@/lib/types";

const STATUS_VARIANT: Record<
  EntryStatus,
  "success" | "warning" | "secondary" | "outline" | "destructive"
> = {
  WAITING: "secondary",
  CALLED: "warning",
  CONSULTING: "success",
  COMPLETED: "outline",
  SKIPPED: "destructive",
  CANCELLED: "destructive",
  NO_SHOW: "destructive",
};

export function EntryStatusBadge({ status }: { status: EntryStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{ENTRY_STATUS_LABEL[status]}</Badge>;
}

export function LiveDot({ status }: { status: string }) {
  const active = status === "ACTIVE";
  const paused = status === "PAUSED";
  return (
    <span
      className={`inline-block h-2.5 w-2.5 rounded-full ${active ? "bg-success" : paused ? "bg-warning" : "bg-muted-foreground"}`}
    />
  );
}
