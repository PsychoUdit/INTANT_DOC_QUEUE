import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlarmClock,
  CheckCircle2,
  ChevronRight,
  LogOut,
  Pause,
  PhoneCall,
  Play,
  Plus,
  Settings,
  SkipForward,
  Square,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EntryStatusBadge, LiveDot } from "@/components/status";
import { SetupNotice } from "@/components/setup-notice";
import { useClinicData } from "@/hooks/use-clinic-data";
import { isSupabaseConfigured, sb } from "@/lib/supabase";
import { CLINIC_SLUG } from "@/lib/constants";
import {
  formatToken,
  QUEUE_STATUS_LABEL,
  sortByToken,
} from "@/lib/queue";
import type { QueueEntryFull } from "@/lib/types";

export function StaffDashboard() {
  const navigate = useNavigate();
  const { clinic, doctor, queue, entries, loading, error, refresh } =
    useClinicData(CLINIC_SLUG);

  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [walkIn, setWalkIn] = useState({
    name: "",
    phone: "",
    age: "",
    gender: "Male",
    reason: "",
  });
  const [settings, setSettings] = useState({
    avgConsult: "",
    clinicName: "",
    doctorName: "",
    address: "",
    phone: "",
    specialization: "",
  });

  const current = useMemo(
    () =>
      [...entries]
        .filter((e) => e.status === "CALLED" || e.status === "CONSULTING")
        .sort(sortByToken)[0],
    [entries],
  );

  const nextUp = useMemo(
    () => entries.filter((e) => e.status === "WAITING").sort(sortByToken),
    [entries],
  );

  const stats = useMemo(() => {
    const total = entries.length;
    const completed = entries.filter((e) => e.status === "COMPLETED").length;
    const cancelled = entries.filter((e) => e.status === "CANCELLED").length;
    const skipped = entries.filter((e) => e.status === "SKIPPED").length;
    const noShow = entries.filter((e) => e.status === "NO_SHOW").length;
    const consultMinutes = entries
      .filter(
        (e): e is QueueEntryFull =>
          e.status === "COMPLETED" &&
          !!e.consultation_started_at &&
          !!e.completed_at,
      )
      .map((e) => (Date.parse(e.completed_at!) - Date.parse(e.consultation_started_at!)) / 60000);
    const avgConsult = consultMinutes.length
      ? Math.round(consultMinutes.reduce((a, b) => a + b, 0) / consultMinutes.length)
      : null;
    return { total, completed, cancelled, skipped, noShow, avgConsult };
  }, [entries]);

  const openSettings = () => {
    setSettings({
      avgConsult: String(clinic?.avg_consult_min ?? 5),
      clinicName: clinic?.name ?? "",
      doctorName: doctor?.users?.name ?? "",
      address: clinic?.address ?? "",
      phone: clinic?.phone ?? "",
      specialization: doctor?.specialization ?? "",
    });
    setShowSettings(true);
  };

  const run = async (key: string, fn: () => PromiseLike<unknown>) => {
    setBusy(key);
    setErrorMsg(null);
    try {
      const { error: err } = (await fn()) as { error?: { message?: string } | null };
      if (err) setErrorMsg(err.message ?? "Action failed");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  };

  const saveSettings = async () => {
    await run("settings", async () => {
      const avg = Number(settings.avgConsult);
      if (!Number.isFinite(avg) || avg < 1 || avg > 120) {
        throw new Error("Consultation time must be between 1 and 120 minutes");
      }
      await sb().rpc("staff_update_avg_consult", {
        p_slug: CLINIC_SLUG,
        p_minutes: avg,
      });
      await sb().rpc("staff_update_clinic", {
        p_slug: CLINIC_SLUG,
        p_clinic_name: settings.clinicName,
        p_doctor_name: settings.doctorName,
        p_address: settings.address,
        p_phone: settings.phone,
        p_specialization: settings.specialization,
      });
    });
    setShowSettings(false);
    void refresh();
  };

  const addWalkIn = async () => {
    await run("walkin", () =>
      sb().rpc("staff_add_walkin", {
        p_slug: CLINIC_SLUG,
        p_name: walkIn.name,
        p_phone: walkIn.phone,
        p_age: walkIn.age ? Number(walkIn.age) : null,
        p_gender: walkIn.gender,
        p_reason: walkIn.reason || null,
      }),
    );
    setWalkIn({ name: "", phone: "", age: "", gender: "Male", reason: "" });
    setShowWalkIn(false);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <SetupNotice />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading dashboard…</p>
      </div>
    );
  }

  if (error || !clinic || !queue) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <p className="text-destructive">{error ?? "Clinic data unavailable"}</p>
        <Button asChild variant="outline">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  const canJoin = queue.status !== "COMPLETED";

  return (
    <div className="min-h-screen pb-16">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
              Q
            </span>
            {clinic.name}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={queue.status === "ACTIVE" ? "success" : queue.status === "PAUSED" ? "warning" : "secondary"} className="gap-1.5">
              <LiveDot status={queue.status} /> {QUEUE_STATUS_LABEL[queue.status]}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              title="Sign out"
              onClick={() => {
                sessionStorage.removeItem("queuedoc_staff_session");
                navigate("/staff", { replace: true });
              }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <section className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              {doctor?.users?.name ?? "Doctor"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {new Intl.DateTimeFormat("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
              {" · "}Avg consult: <span className="font-medium text-foreground">{clinic.avg_consult_min} min</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {queue.status === "NOT_STARTED" && (
              <Button
                disabled={busy !== null}
                onClick={() =>
                  void run("start", () => sb().rpc("staff_start_queue", { p_slug: CLINIC_SLUG }))
                }
              >
                <Play /> Start Queue
              </Button>
            )}
            {queue.status === "ACTIVE" && (
              <Button
                variant="outline"
                disabled={busy !== null}
                onClick={() =>
                  void run("pause", () =>
                    sb().rpc("staff_set_queue_status", { p_slug: CLINIC_SLUG, p_status: "PAUSED" }),
                  )
                }
              >
                <Pause /> Pause
              </Button>
            )}
            {queue.status === "PAUSED" && (
              <Button
                disabled={busy !== null}
                onClick={() =>
                  void run("resume", () =>
                    sb().rpc("staff_set_queue_status", { p_slug: CLINIC_SLUG, p_status: "ACTIVE" }),
                  )
                }
              >
                <Play /> Resume
              </Button>
            )}
            {queue.status === "COMPLETED" && (
              <Button
                variant="outline"
                disabled={busy !== null}
                onClick={() =>
                  void run("restart", () =>
                    sb().rpc("staff_start_queue", { p_slug: CLINIC_SLUG }),
                  )
                }
              >
                <Play /> Restart Queue
              </Button>
            )}
            {queue.status !== "COMPLETED" && (
              <Button
                variant="ghost"
                disabled={busy !== null}
                onClick={() =>
                  void run("end", () =>
                    sb().rpc("staff_set_queue_status", { p_slug: CLINIC_SLUG, p_status: "COMPLETED" }),
                  )
                }
              >
                <Square /> End Day
              </Button>
            )}
            <Button variant="outline" size="icon" onClick={openSettings} title="Settings">
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </section>

        {errorMsg && (
          <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {errorMsg}
          </p>
        )}

        <section>
          <Card className={current ? "border-primary" : ""}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm uppercase tracking-wide text-muted-foreground">
                  Current patient
                </CardTitle>
                {current && <EntryStatusBadge status={current.status} />}
              </div>
            </CardHeader>
            <CardContent>
              {current ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-primary text-2xl font-extrabold text-primary-foreground">
                      {formatToken(current.token_number)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold">{current.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {current.age ? `Age ${current.age} · ` : ""}
                        {current.gender ?? ""}
                        {current.phone ? ` · ${current.phone}` : ""}
                      </p>
                      {current.reason && (
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {current.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {current.status === "CALLED" && (
                      <Button
                        disabled={busy !== null}
                        onClick={() =>
                          void run("start-consult", () =>
                            sb().rpc("staff_advance_entry", {
                              p_entry_id: current.id,
                              p_action: "START",
                            }),
                          )
                        }
                      >
                        <PhoneCall /> Start Consultation
                      </Button>
                    )}
                    {current.status === "CONSULTING" && (
                      <Button
                        variant="success"
                        disabled={busy !== null}
                        onClick={() =>
                          void run("complete", () =>
                            sb().rpc("staff_advance_entry", {
                              p_entry_id: current.id,
                              p_action: "COMPLETE",
                            }),
                          )
                        }
                      >
                        <CheckCircle2 /> Complete Consultation
                      </Button>
                    )}
                    {current.status === "CALLED" && (
                      <Button
                        variant="outline"
                        disabled={busy !== null}
                        onClick={() =>
                          void run("no-show", () =>
                            sb().rpc("staff_advance_entry", {
                              p_entry_id: current.id,
                              p_action: "NO_SHOW",
                            }),
                          )
                        }
                      >
                        <UserX /> Mark No Show
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No active patient
                  {nextUp.length > 0 && (
                    <Button
                      variant="link"
                      className="ml-1"
                      disabled={busy !== null}
                      onClick={() =>
                        void run("call-next", () =>
                          sb().rpc("staff_call_next", { p_slug: CLINIC_SLUG }),
                        )
                      }
                    >
                      Call next patient →
                    </Button>
                  )}
                </p>
              )}
            </CardContent>
          </Card>
        </section>

        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Next patients ({nextUp.length})
            </h2>
            <Button variant="outline" size="sm" onClick={() => setShowWalkIn(true)}>
              <Plus /> Walk-in
            </Button>
          </div>
          <Card>
            <CardContent className="divide-y p-0">
              {nextUp.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  No patients waiting
                </p>
              ) : (
                nextUp.map((e, i) => (
                  <div key={e.id} className="flex items-center gap-3 p-3">
                    <Badge variant="secondary" className="h-8 w-12 justify-center text-sm">
                      {formatToken(e.token_number)}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{e.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.reason || "Walk-in"}
                        {e.joined_at &&
                          ` · joined ${new Intl.DateTimeFormat("en-IN", {
                            hour: "numeric",
                            minute: "2-digit",
                          }).format(new Date(e.joined_at))}`}
                      </p>
                    </div>
                    {i === 0 && (
                      <Button
                        size="sm"
                        disabled={busy !== null}
                        onClick={() =>
                          void run("call-next", () =>
                            sb().rpc("staff_call_next", { p_slug: CLINIC_SLUG }),
                          )
                        }
                      >
                        Call <PhoneCall />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={busy !== null || i !== 0}
                      title="Skip"
                      onClick={() =>
                        void run("skip", () =>
                          sb().rpc("staff_advance_entry", {
                            p_entry_id: e.id,
                            p_action: "SKIP",
                          }),
                        )
                      }
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Today's patients" value={String(stats.total)} />
          <StatCard label="Completed" value={String(stats.completed)} />
          <StatCard label="Cancelled" value={String(stats.cancelled)} />
          <StatCard
            label="Avg consultation"
            value={stats.avgConsult !== null ? `${stats.avgConsult} min` : "—"}
            icon={<AlarmClock className="h-4 w-4" />}
          />
        </section>

        <section>
          <Button asChild variant="ghost" size="sm">
            <Link to={`/clinic/${CLINIC_SLUG}`}>
              Open patient view <ChevronRight />
            </Link>
          </Button>
        </section>
      </main>

      <Dialog open={showWalkIn} onOpenChange={setShowWalkIn}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add walk-in patient</DialogTitle>
            <DialogDescription>
              The system assigns the next token automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="wi-name">Patient name</Label>
              <Input
                id="wi-name"
                value={walkIn.name}
                onChange={(e) => setWalkIn({ ...walkIn, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wi-phone">Phone</Label>
              <Input
                id="wi-phone"
                value={walkIn.phone}
                onChange={(e) => setWalkIn({ ...walkIn, phone: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="wi-age">Age</Label>
                <Input
                  id="wi-age"
                  type="number"
                  value={walkIn.age}
                  onChange={(e) => setWalkIn({ ...walkIn, age: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="wi-gender">Gender</Label>
                <NativeSelect
                  id="wi-gender"
                  value={walkIn.gender}
                  onChange={(e) => setWalkIn({ ...walkIn, gender: e.target.value })}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </NativeSelect>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="wi-reason">Reason (optional)</Label>
              <Input
                id="wi-reason"
                value={walkIn.reason}
                onChange={(e) => setWalkIn({ ...walkIn, reason: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWalkIn(false)}>
              Cancel
            </Button>
            <Button
              disabled={!canJoin || busy !== null || !walkIn.name.trim() || !walkIn.phone.trim()}
              onClick={() => void addWalkIn()}
            >
              <Plus /> Add to Queue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clinic settings</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="s-avg">Average consultation time (minutes)</Label>
              <Input
                id="s-avg"
                type="number"
                min={1}
                max={120}
                value={settings.avgConsult}
                onChange={(e) => setSettings({ ...settings, avgConsult: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Used to estimate every patient's waiting time.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-clinic">Clinic name</Label>
              <Input
                id="s-clinic"
                value={settings.clinicName}
                onChange={(e) => setSettings({ ...settings, clinicName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-doctor">Doctor name</Label>
              <Input
                id="s-doctor"
                value={settings.doctorName}
                onChange={(e) => setSettings({ ...settings, doctorName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-spec">Specialization</Label>
              <Input
                id="s-spec"
                value={settings.specialization}
                onChange={(e) => setSettings({ ...settings, specialization: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-addr">Address</Label>
              <Input
                id="s-addr"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-phone">Clinic phone</Label>
              <Input
                id="s-phone"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSettings(false)}>
              Cancel
            </Button>
            <Button disabled={busy !== null} onClick={() => void saveSettings()}>
              Save settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {icon} {label}
        </p>
        <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      </CardContent>
    </Card>
  );
}
