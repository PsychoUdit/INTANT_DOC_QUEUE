import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Clock, MapPin, Phone, Stethoscope, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SetupNotice } from "@/components/setup-notice";
import { LiveQueuePanel } from "@/components/live-queue-panel";
import { useClinicData } from "@/hooks/use-clinic-data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { formatTime } from "@/lib/queue";
import { APP_IS_PLACEHOLDER_URL, APP_URL } from "@/lib/constants";

export function ClinicPage() {
  const { slug = "indore-family-clinic" } = useParams();
  const { clinic, doctor, queue, entries, loading, error } = useClinicData(slug);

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
        <p className="text-muted-foreground">Loading clinic…</p>
      </div>
    );
  }

  if (error || !clinic || !queue) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <p className="text-destructive">{error ?? "Clinic not found"}</p>
        <Button asChild variant="outline">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    );
  }

  const qrUrl = `${APP_URL}/clinic/${clinic.slug}`;

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> QueueDoc
          </Link>
          <Badge variant="outline" className="gap-1.5">
            <Stethoscope className="h-3 w-3" /> {clinic.name}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <section className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight">{doctor?.users?.name ?? "Doctor"}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{doctor?.specialization}</span>
            <span className="flex items-center gap-0.5">
              <Star className="h-3.5 w-3.5 fill-warning text-warning" /> 4.8
            </span>
          </div>
          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4" /> {clinic.address}
              {clinic.city ? `, ${clinic.city}` : ""}
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4" /> {clinic.phone}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              {formatTime(clinic.opening_time)} – {formatTime(clinic.closing_time)}
            </p>
          </div>
        </section>

        <LiveQueuePanel
          clinic={clinic}
          queue={queue}
          entries={entries}
          showJoin
          joinUrl={`/clinic/${clinic.slug}/join`}
        />

        {APP_IS_PLACEHOLDER_URL && (
          <Card className="mt-4 border-warning/40 bg-warning/10">
            <CardContent className="p-4 text-xs text-muted-foreground">
              <p className="font-semibold text-warning">QR code uses a placeholder URL</p>
              <p className="mt-1">
                This QR points to <code className="rounded bg-muted px-1">{APP_URL}</code>.
                Set <code className="rounded bg-muted px-1">VITE_APP_URL</code> to the real
                deployed app URL before printing it.
              </p>
            </CardContent>
          </Card>
        )}

        <Card className="mt-4">
          <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
            <p className="text-sm font-medium">Scan to join the queue</p>
            <QRCodeSVG value={qrUrl} size={180} level="M" className="rounded-lg border p-2" />
            <p className="text-xs text-muted-foreground">
              Patients scan this at reception — or from anywhere — and join the queue instantly.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
