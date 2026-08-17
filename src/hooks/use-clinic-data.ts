import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { sortByToken } from "@/lib/queue";
import type {
  Clinic,
  ClinicData,
  DoctorProfile,
  Queue,
  QueueEntryFull,
} from "@/lib/types";

interface ClinicDataState {
  clinic: Clinic | null;
  doctor: DoctorProfile | null;
  queue: Queue | null;
  entries: QueueEntryFull[];
  loading: boolean;
  error: string | null;
  ready: boolean;
}

export function useClinicData(clinicSlug: string) {
  const [state, setState] = useState<ClinicDataState>({
    clinic: null,
    doctor: null,
    queue: null,
    entries: [],
    loading: true,
    error: null,
    ready: false,
  });
  const queueIdRef = useRef<string | null>(null);
  const clinicIdRef = useRef<string | null>(null);
  const readyRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!supabase) return;
    try {
      const { data: today, error: todayError } = await supabase.rpc("get_today_queue", {
        p_slug: clinicSlug,
      });
      if (todayError) throw todayError;
      const { clinic, queue } = today as unknown as ClinicData;
      if (!clinic || !queue) throw new Error("Clinic not found");

      const [doctorRes, entriesRes] = await Promise.all([
        supabase
          .from("doctors")
          .select("*, users(name, avatar_url)")
          .eq("id", clinic.doctor_id)
          .single(),
        supabase
          .from("queue_entries")
          .select("*")
          .eq("queue_id", queue.id)
          .order("token_number", { ascending: true }),
      ]);
      if (doctorRes.error) throw doctorRes.error;
      if (entriesRes.error) throw entriesRes.error;

      queueIdRef.current = queue.id;
      clinicIdRef.current = clinic.id;
      readyRef.current = true;
      setState({
        clinic,
        doctor: doctorRes.data,
        queue,
        entries: (entriesRes.data ?? []).sort(sortByToken),
        loading: false,
        error: null,
        ready: true,
      });
    } catch (err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load clinic data",
      }));
    }
  }, [clinicSlug]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const client = supabase;
    if (!client || !readyRef.current) return;
    const queueId = queueIdRef.current;
    const clinicId = clinicIdRef.current;
    if (!queueId || !clinicId) return;

    const channel = client
      .channel(`clinic-${clinicSlug}`)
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
        {
          event: "*",
          schema: "public",
          table: "queues",
          filter: `id=eq.${queueId}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "clinics",
          filter: `id=eq.${clinicId}`,
        },
        () => void refresh(),
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [clinicSlug, refresh, state.ready]);

  return { ...state, refresh };
}