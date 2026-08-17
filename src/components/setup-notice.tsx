import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SetupNotice() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-warning/40 bg-warning/10 p-6 text-sm">
      <div className="mb-2 flex items-center gap-2 font-semibold text-warning">
        <AlertTriangle className="h-4 w-4" />
        Supabase not configured
      </div>
      <p className="text-muted-foreground">
        Add your <code className="rounded bg-muted px-1">VITE_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-muted px-1">VITE_SUPABASE_ANON_KEY</code> to{" "}
        <code className="rounded bg-muted px-1">.env.local</code>, then run the migration in{" "}
        <code className="rounded bg-muted px-1">supabase/migrations/0001_init.sql</code>.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        Full step-by-step setup is in the project README.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        onClick={() => window.location.reload()}
      >
        Reload after configuring
      </Button>
    </div>
  );
}
