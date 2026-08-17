import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { STAFF_PIN } from "@/lib/constants";

const STAFF_SESSION_KEY = "queuedoc_staff_session";

export function isStaffAuthed() {
  return sessionStorage.getItem(STAFF_SESSION_KEY) === "1";
}

export function StaffGate() {
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === STAFF_PIN) {
      sessionStorage.setItem(STAFF_SESSION_KEY, "1");
      navigate("/staff/dashboard", { replace: true });
    } else {
      setError(true);
      setPin("");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Staff Dashboard</CardTitle>
          <p className="text-sm text-muted-foreground">
            Enter the clinic PIN to manage the queue
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <Input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="• • • •"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ""));
                setError(false);
              }}
              className={`text-center text-2xl tracking-[0.5em] ${error ? "border-destructive" : ""}`}
              autoFocus
            />
            {error && (
              <p className="text-center text-sm text-destructive">Incorrect PIN. Try again.</p>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={pin.length !== 4}>
              Unlock
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Demo PIN: <code className="rounded bg-muted px-1">{STAFF_PIN}</code> (set via{" "}
              <code className="rounded bg-muted px-1">VITE_STAFF_PIN</code>)
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
