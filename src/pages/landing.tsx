import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Clock,
  QrCode,
  Ticket,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CLINIC_SLUG } from "@/lib/constants";

const FEATURES = [
  {
    icon: Clock,
    title: "Live Queue",
    text: "Patients see their position in real time — no more hours waiting in the lobby.",
  },
  {
    icon: Ticket,
    title: "Digital Tokens",
    text: "Replace paper tokens with a digital queue. Patients join from their phone before arriving.",
  },
  {
    icon: Bell,
    title: "Patient Notifications",
    text: "Patients get a heads-up when they're getting close, so they arrive right on time.",
  },
  {
    icon: QrCode,
    title: "QR Check-In",
    text: "Patients scan a QR at reception or on a flyer and join the queue instantly.",
  },
];

const STATS = [
  { value: "12", label: "patients waiting, tracked live" },
  { value: "45 min", label: "becomes a known estimate" },
  { value: "0", label: "phone calls asking when it's their turn" },
];

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
              Q
            </span>
            QueueDoc
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Button asChild variant="outline" size="sm">
              <Link to={`/clinic/${CLINIC_SLUG}`}>Patient View</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/staff">Staff Dashboard</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-4 pt-20 pb-12 text-center">
          <p className="mx-auto mb-4 inline-block rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium text-muted-foreground">
            Real-time queue system for clinics
          </p>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
            Stop Making Patients Wait.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Give your patients a live view of your queue so they know exactly when
            to come in. They join remotely, track their token, and arrive when
            it's almost their turn.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to={`/clinic/${CLINIC_SLUG}`}>
                See the Live Demo <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/staff">Try the Staff Dashboard</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16">
          <div className="grid gap-4 sm:grid-cols-3">
            {STATS.map((s) => (
              <Card key={s.label}>
                <CardContent className="p-6 text-center">
                  <p className="text-3xl font-extrabold tracking-tight">{s.value}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-20">
          <h2 className="text-center text-2xl font-bold tracking-tight sm:text-3xl">
            How it works
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <Card key={f.title}>
                <CardContent className="flex gap-4 p-6">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="border-t">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-14 text-center">
            <Users className="h-8 w-8 text-primary" />
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Less crowding. Fewer phone calls. Happier patients.
            </h2>
            <p className="max-w-xl text-muted-foreground">
              Open the patient view, join the queue with a token, then open the
              staff dashboard and call patients through — both update live.
            </p>
            <Button asChild size="lg" className="mt-2">
              <Link to={`/clinic/${CLINIC_SLUG}`}>Start the demo <ArrowRight /></Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        QueueDoc — demo pilot build. Indore Family Clinic
      </footer>
    </div>
  );
}
