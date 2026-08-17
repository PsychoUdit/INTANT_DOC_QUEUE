import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Bell, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EntryStatusBadge, LiveDot } from "@/components/status";
import { SetupNotice } from "@/components/setup-notice";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  estimateWait,
  formatMinutes,
  formatToken,
  patientsAhead,
  QUEUE_STATUS_LABEL,
  sortByToken,
} from "@/lib/queue";
import type { Clinic, Queue, QueueEntryFull } from "@/lib/types";

interface TokenState {
  entry: QueueEntryFull | null;
  queue: Queue | null;
  clinic: Clinic | null;
  entries: QueueEntryFull[];
  loading: boolean;
  error: string | null;
}

export function TokenPage() {
  const { id = "" } = useParams();
  const [state, setState] = useState<TokenState>({
    entry: null,
    queue: null,
    clinic: null,
    entries: [],
    loading: true,
    error: null,
  });
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [cancelPrompt, setCancelPrompt] = useState(false);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data: entry, error: entryError } = await supabase
        .from("queue_entries")
        .select("*")
        .eq("id", id)
        .single();
      if (entryError) throw entryError;
      if (!entry) throw new Error("Token not found");

      const { data: queue, error: queueError } = await supabase
        .from("queues")
        .select("*")
        .eq("id", entry.queue_id)
        .single();
      if (queueError) throw queueError;

      const { data: clinic, error: clinicError } = await supabase
        .from("clinics")
        .select("*")
        .eq("id", queue.clinic_id)
        .single();
      if (clinicError) throw clinicError;

      const { data: entries, error: entriesError } = await supabase
        .from("queue_entries")
        .select("*")
        .eq("queue_id", entry.queue_id)
        .order("token_number", { ascending: true });
      if (entriesError) throw entriesError;

      setState({
        entry,
        queue,
        clinic,
        entries: (entries ?? []).sort(sortByToken),
        loading: false,
        error: null,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load your token",
      }));
    }
  }, [id]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const client = supabase;
    if (!client || !state.entry || !state.clinic) return;
    const queueId = state.entry.queue_id;
    const channel = client
      .channel(`token-${id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "queue_entries",
          filter: `queue_id=eq.${queueId}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queues", filter: `id=eq.${queueId}` },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "clinics",
          filter: `id=eq.${state.clinic?.id}`,
        },
        () => void refresh(),
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [id, state.entry?.id, state.clinic?.id, refresh]);

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <SetupNotice />
      </div>
    );
  }

  if (state.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading your token…</p>
      </div>
    );
  }

  if (state.error || !state.entry || !state.queue || !state.clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <p className="text-destructive">{state.error ?? "Token not found"}</p>
        <Button asChild variant="outline">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  const { entry, queue, clinic, entries } = state;
  const ahead = patientsAhead(entries, entry.token_number);
  const wait = estimateWait(entries, entry.token_number, clinic.avg_consult_min);
  const serving = [...entries]
    .filter((e) => e.status === "CONSULTING" || e.status === "CALLED")
    .sort(sortByToken)[0];
  const done = ["COMPLETED", "SKIPPED", "CANCELLED", "NO_SHOW"].includes(entry.status);
  const active = !done;

  const cancel = async () => {
    if (!supabase) return;
    setCancelling(true);
    await supabase.rpc("patient_cancel", {
      p_entry_id: entry.id,
      p_phone: entry.phone,
    });
    setCancelling(false);
    void refresh();
  };

  const shareUrl = window.location.href;

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <Link to={`/clinic/${clinic.slug}`} className="flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> {clinic.name}
          </Link>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <LiveDot status={queue.status} /> {QUEUE_STATUS_LABEL[queue.status]}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-6">
        <Card className="text-center">
          <CardContent className="space-y-5 p-6">
            {done ? (
              <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
            ) : (
              <Bell className="mx-auto h-10 w-10 text-primary" />
            )}
            <div>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {done ? "Your consultation is finished" : "You're in the queue"}
              </p>
              <p className="mt-2 text-6xl font-extrabold tracking-tight">
                {formatToken(entry.token_number)}
              </p>
              <div className="mt-2 flex items-center justify-center">
                <EntryStatusBadge status={entry.status} />
              </div>
            </div>

            {active && (
              <div className="grid grid-cols-3 gap-3 border-t pt-5">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Currently
                  </p>
                  <p className="text-lg font-bold">
                    {serving ? formatToken(serving.token_number) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Ahead of you
                  </p>
                  <p className="text-lg font-bold">{ahead}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    Est. wait
                  </p>
                  <p className="text-lg font-bold">{formatMinutes(wait)}</p>
                </div>
              </div>
            )}

            {queue.status === "PAUSED" && active && (
              <Badge variant="warning" className="mx-auto">
                The clinic has temporarily paused the queue
              </Badge>
            )}

            {entry.status === "SKIPPED" && (
              <p className="text-sm text-destructive">
                Your token was skipped. Please contact the clinic.
              </p>
            )}

            <div className="flex flex-col gap-2 border-t pt-5">
              <Button
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                <RefreshCw className="h-4 w-4" />
                {copied ? "Link copied!" : "Copy token link"}
              </Button>
              {active && !cancelPrompt ? (
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setCancelPrompt(true)}
                >
                  Cancel my token
                </Button>
              ) : (
                active && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setCancelPrompt(false)}
                    >
                      Keep waiting
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      disabled={cancelling}
                      onClick={() => void cancel()}
                    >
                      Confirm cancel
                    </Button>
                  </div>
                )
              )}
            </div>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          This page updates live — no refresh needed.
        </p>
      </main>
    </div>
  );
}
