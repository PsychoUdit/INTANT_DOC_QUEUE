import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import { SetupNotice } from "@/components/setup-notice";
import { useClinicData } from "@/hooks/use-clinic-data";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { formatMinutes, formatToken, patientsAhead, sortByToken } from "@/lib/queue";
import type { JoinQueueResult } from "@/lib/types";

export function JoinPage() {
  const { slug = "indore-family-clinic" } = useParams();
  const navigate = useNavigate();
  const { clinic, queue, entries } = useClinicData(slug);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    age: "",
    gender: "Male",
    reason: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <SetupNotice />
      </div>
    );
  }

  const queueActive = queue?.status === "ACTIVE";
  const waiting = entries.filter((e) => e.status === "WAITING").length;
  const nextToken = entries.length ? Math.max(...entries.map((e) => e.token_number)) + 1 : 1;
  const ahead = patientsAhead(
    [...entries].sort(sortByToken),
    nextToken,
  );
  const estimatedWait = ahead * (clinic?.avg_consult_min ?? 5);

  const join = async () => {
    if (!supabase || !form.name.trim() || !form.phone.trim()) {
      setError("Name and phone number are required");
      return;
    }
    setSubmitting(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("join_queue", {
      p_clinic_slug: slug,
      p_name: form.name.trim(),
      p_phone: form.phone.trim(),
      p_age: form.age ? Number(form.age) : null,
      p_gender: form.gender,
      p_reason: form.reason.trim() || null,
    });
    setSubmitting(false);
    if (rpcError) {
      setError(rpcError.message);
      return;
    }
    const result = data as unknown as JoinQueueResult;
    navigate(`/queue/${result.entry_id}`, { state: { token: result.token_number } });
  };

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-md items-center px-4">
          <Link to={`/clinic/${slug}`} className="flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> {clinic?.name ?? "Clinic"}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-6">
        {queue && !queueActive && (
          <Card className="mb-4 border-warning/40 bg-warning/10">
            <CardContent className="p-4 text-sm">
              {queue.status === "PAUSED"
                ? "This clinic has temporarily paused its queue. Please wait or contact the clinic."
                : queue.status === "NOT_STARTED"
                  ? "The queue has not started yet. Please try again shortly."
                  : "Today's queue has ended. Please contact the clinic."}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Join the queue</CardTitle>
            <p className="text-sm text-muted-foreground">
              Your token: <span className="font-bold text-foreground">{formatToken(nextToken)}</span>
              {" · "}
              {waiting} waiting · est. wait{" "}
              <span className="font-semibold text-foreground">{formatMinutes(estimatedWait)}</span>
            </p>
          </CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void join();
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone number</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    min={0}
                    max={120}
                    value={form.age}
                    onChange={(e) => setForm({ ...form, age: e.target.value })}
                    placeholder="34"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <NativeSelect
                    id="gender"
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </NativeSelect>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for visit (optional)</Label>
                <Input
                  id="reason"
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="General consultation"
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button type="submit" size="lg" className="w-full" disabled={!queueActive || submitting}>
                {submitting ? "Joining…" : `Join Queue · Get Token ${formatToken(nextToken)}`}
              </Button>
              {!queueActive && (
                <p className="text-center text-xs text-muted-foreground">
                  Queue is not accepting new patients right now
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
