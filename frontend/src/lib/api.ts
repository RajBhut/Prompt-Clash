import { API_URL } from "./constants";
import type {
  LoginRequest,
  LoginResponse,
  Room,
  Round,
  Submission,
  Job,
  Score,
} from "../types";

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ detail: "Unknown error" }));
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

export async function login(data: LoginRequest): Promise<LoginResponse> {
  return apiFetch<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function logout(token: string): Promise<void> {
  await apiFetch("/auth/logout", { method: "POST" }, token);
}

export async function createRoom(token: string): Promise<Room> {
  return apiFetch<Room>("/rooms", { method: "POST" }, token);
}

export async function getRoom(code: string, token: string): Promise<Room> {
  return apiFetch<Room>(`/rooms/${code}`, {}, token);
}

export async function joinRoom(
  code: string,
  token: string,
): Promise<{ message: string; room_code: string }> {
  return apiFetch(`/rooms/${code}/join`, { method: "POST" }, token);
}

export async function startRound(
  roomCode: string,
  prompt: string,
  token: string,
): Promise<Round> {
  return apiFetch<Round>(
    `/rooms/${roomCode}/rounds`,
    {
      method: "POST",
      body: JSON.stringify({ prompt }),
    },
    token,
  );
}

export async function advanceRound(
  roomCode: string,
  roundId: string,
  status: string,
  token: string,
): Promise<Round> {
  return apiFetch<Round>(
    `/rooms/${roomCode}/rounds/${roundId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
    token,
  );
}

export async function submitPrompt(
  roundId: string,
  promptText: string,
  token: string,
): Promise<{ submission: Submission; job_id: string }> {
  return apiFetch(
    `/rounds/${roundId}/submissions`,
    {
      method: "POST",
      body: JSON.stringify({ prompt_text: promptText }),
    },
    token,
  );
}

export async function getSubmissions(
  roundId: string,
  token: string,
): Promise<Submission[]> {
  return apiFetch<Submission[]>(`/rounds/${roundId}/submissions`, {}, token);
}

export async function getJobStatus(jobId: string, token: string): Promise<Job> {
  return apiFetch<Job>(`/jobs/${jobId}`, {}, token);
}

export async function scoreSubmission(
  submissionId: string,
  data: { value: number; eliminated: boolean; note?: string },
  token: string,
): Promise<Score> {
  return apiFetch<Score>(
    `/submissions/${submissionId}/score`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
    token,
  );
}
