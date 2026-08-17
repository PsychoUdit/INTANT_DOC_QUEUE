export type QueueStatus = "NOT_STARTED" | "ACTIVE" | "PAUSED" | "COMPLETED";

export type EntryStatus =
  | "WAITING"
  | "CALLED"
  | "CONSULTING"
  | "COMPLETED"
  | "SKIPPED"
  | "CANCELLED"
  | "NO_SHOW";

export interface Clinic {
  id: string;
  doctor_id: string;
  name: string;
  slug: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  opening_time: string | null;
  closing_time: string | null;
  avg_consult_min: number;
}

export interface DoctorProfile {
  id: string;
  user_id: string | null;
  specialization: string;
  registration_number: string | null;
  bio: string | null;
  consultation_fee: number | null;
  verification_status: string;
  users?: {
    name: string;
    avatar_url: string | null;
  } | null;
}

export interface Queue {
  id: string;
  clinic_id: string;
  doctor_id: string;
  queue_date: string;
  status: QueueStatus;
  current_token: number | null;
  started_at: string | null;
  ended_at: string | null;
}

export interface QueueEntryPublic {
  id: string;
  queue_id: string;
  token_number: number;
  status: EntryStatus;
  joined_at: string;
  called_at: string | null;
  consultation_started_at: string | null;
  completed_at: string | null;
}

export interface QueueEntryFull extends QueueEntryPublic {
  patient_id: string | null;
  name: string;
  phone: string;
  age: number | null;
  gender: string | null;
  reason: string | null;
  estimated_wait_time: number | null;
}

export interface JoinQueueResult {
  entry_id: string;
  queue_id: string;
  token_number: number;
  status: EntryStatus;
  patients_ahead: number;
  estimated_wait: number;
}

export interface ClinicData {
  clinic: Clinic;
  queue: Queue;
}
