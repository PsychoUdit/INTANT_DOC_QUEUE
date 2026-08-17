import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LiveDot } from "@/components/status";
import { formatToken, QUEUE_STATUS_LABEL, sortByToken } from "@/lib/queue";
import type { Clinic, Queue, QueueEntryPublic } from "@/lib/types";

interface LiveQueuePanelProps {
  clinic: Clinic;
  queue: Queue;
  entries: QueueEntryPublic[];
  showJoin?: boolean;
  joinUrl?: string;
}

export function LiveQueuePanel({ clinic, queue, entries, showJoin, joinUrl }: LiveQueuePanelProps) {
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  const waitingCount = entries.filter((e) => e.status === "WAITING").length;
  const currentlyServing = [...entries]
    .filter((e) => e.status === "CONSULTING" || e.status === "CALLED")
    .sort(sortByToken)[0];
  const nextWaiting = [...entries]
    .filter((e) => e.status === "WAITING")
    .sort(sortByToken)[0];
  const displayToken = currentlyServing?.token_number ?? nextWaiting?.token_number;

  return (
    <Card className="w-full">
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium">
            <LiveDot status={queue.status} />
            {QUEUE_STATUS_LABEL[queue.status]} queue
          </div>
          <span className="text-xs text-muted-foreground">{clinic.name}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border bg-muted/50 p-4 text-center">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              {currentlyServing ? "Currently serving" : "Next up"}
            </p>
            <p className="mt-1 text-4xl font-bold tracking-tight">
              {displayToken ? formatToken(displayToken) : "—"}
            </p>
            {currentlyServing && nextWaiting && currentlyServing.token_number !== nextWaiting.token_number && (
              <p className="mt-1 text-xs text-muted-foreground">
                Next: {formatToken(nextWaiting.token_number)}
              </p>
            )}
          </div>
          <div className="rounded-lg border bg-muted/50 p-4 text-center">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Patients waiting</p>
            <p className="mt-1 text-4xl font-bold tracking-tight">{waitingCount}</p>
            <p className="mt-1 flex items-center justify-center gap-1 text-xs text-muted-foreground">
              <Users className="h-3 w-3" /> in queue
            </p>
          </div>
        </div>

        {showJoin && joinUrl && (
          <div className="space-y-2">
            <Button size="lg" className="w-full" onClick={() => navigate(joinUrl)}>
              Join Queue <ArrowRight />
            </Button>
            <button
              type="button"
              className="w-full text-center text-xs text-muted-foreground underline-offset-2 hover:underline"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? "Link copied!" : "Copy this clinic link"}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
