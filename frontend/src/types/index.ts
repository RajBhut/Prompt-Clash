export interface User {
  id: string;
  email: string;
  display_name: string;
}

export interface Room {
  id: string;
  code: string;
  host_id: string;
  status: "waiting" | "active" | "closed";
  created_at: string;
  host: User;
  participants: User[];
  current_round: Round | null;
}

export interface Round {
  id: string;
  room_id: string;
  prompt: string;
  status: "pending" | "active" | "complete";
  created_at: string;
}

export interface Submission {
  id: string;
  round_id: string;
  participant_id: string;
  prompt_text: string;
  created_at: string;
  participant_name?: string;
  job_id?: string;
  job_status?: JobStatus;
  job_output?: string;
  job_error?: string;
}

export type JobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "timed_out";

export interface Job {
  id: string;
  submission_id: string;
  status: JobStatus;
  output?: string;
  error?: string;
  started_at?: string;
  completed_at?: string;
}

export interface Score {
  id: string;
  submission_id: string;
  scored_by: string;
  value: number;
  eliminated: boolean;
  note?: string;
}

export type WSEventType =
  | "round_started"
  | "round_advanced"
  | "submission_added"
  | "job_queued"
  | "job_running"
  | "job_completed"
  | "job_failed"
  | "score_updated"
  | "participant_joined"
  | "room_snapshot"
  | "connected"
  | "error";

export interface WSEvent {
  type: WSEventType;
  payload: Record<string, unknown>;
}

export interface LoginRequest {
  email: string;
  password: string;
  display_name?: string;
}

export interface LoginResponse {
  user_id: string;
  email: string;
  display_name: string;
  token: string;
  created: boolean;
}
