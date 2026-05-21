import { create } from "zustand";
import type {
  Room,
  Round,
  Submission,
  Job,
  User,
  WSEvent,
  Score,
} from "../types";

interface RoomStore {
  room: Room | null;
  currentRound: Round | null;
  participants: User[];
  submissions: Submission[];
  jobs: Record<string, Job>;
  scores: Record<string, Score>;

  setRoom: (room: Room) => void;
  setCurrentRound: (round: Round | null) => void;
  setParticipants: (participants: User[]) => void;
  setSubmissions: (submissions: Submission[]) => void;
  addSubmission: (submission: Submission) => void;
  updateJob: (jobId: string, updates: Partial<Job>) => void;
  reset: () => void;
  hydrate: () => void;

  applyEvent: (event: WSEvent) => void;
  applySnapshot: (payload: {
    room?: Room | null;
    currentRound?: Round | null;
    participants?: User[];
    submissions?: Submission[];
    jobs?: Job[] | Record<string, Job>;
    scores?: Record<string, Score>;
  }) => void;
}

const saveCache = (state: Partial<RoomStore>) => {
  try {
    sessionStorage.setItem(
      "roomCache",
      JSON.stringify({
        room: state.room || null,
        currentRound: state.currentRound || null,
        participants: state.participants || [],
        submissions: state.submissions || [],
        jobs: state.jobs || {},
        scores: state.scores || {},
      }),
    );
    if (state.room?.code) {
      sessionStorage.setItem("activeRoomCode", state.room.code);
    }
  } catch {}
};

export const useRoomStore = create<RoomStore>((set, get) => ({
  room: null,
  currentRound: null,
  participants: [],
  submissions: [],
  jobs: {},
  scores: {},

  setRoom: (room) => {
    const newState = { room, participants: room.participants || [] };
    saveCache(newState);
    set(newState);
  },

  setCurrentRound: (round) => {
    const newState = { ...get(), currentRound: round };
    saveCache(newState);
    set({ currentRound: round });
  },

  setParticipants: (participants) => {
    const newState = { ...get(), participants };
    saveCache(newState);
    set({ participants });
  },

  setSubmissions: (submissions) => {
    const jobs: Record<string, Job> = {};
    for (const s of submissions) {
      if (s.job_id) {
        jobs[s.job_id] = {
          id: s.job_id,
          submission_id: s.id,
          status: s.job_status || "queued",
          output: s.job_output,
          error: s.job_error,
        };
      }
    }
    const newState = {
      ...get(),
      submissions,
      jobs: { ...get().jobs, ...jobs },
    };
    saveCache(newState);
    set({ submissions, jobs: { ...get().jobs, ...jobs } });
  },

  addSubmission: (submission) => {
    const newState = {
      ...get(),
      submissions: [...get().submissions, submission],
    };
    saveCache(newState);
    set({ submissions: newState.submissions });
  },

  updateJob: (jobId, updates) => {
    const newJobs = {
      ...get().jobs,
      [jobId]: { ...get().jobs[jobId], ...updates } as Job,
    };
    const newState = { ...get(), jobs: newJobs };
    saveCache(newState);
    set({ jobs: newJobs });
  },

  reset: () => {
    sessionStorage.removeItem("roomCache");
    sessionStorage.removeItem("activeRoomCode");
    sessionStorage.removeItem("isHost");
    set({
      room: null,
      currentRound: null,
      participants: [],
      submissions: [],
      jobs: {},
      scores: {},
    });
  },

  hydrate: () => {
    try {
      const cacheStr = sessionStorage.getItem("roomCache");
      if (cacheStr) {
        const cache = JSON.parse(cacheStr);
        set({
          room: cache.room,
          currentRound: cache.currentRound,
          participants: cache.participants || [],
          submissions: cache.submissions || [],
          jobs: cache.jobs || {},
          scores: cache.scores || {},
        });
      }
    } catch {}
  },

  applyEvent: (event) => {
    const state = get();

    switch (event.type) {
      case "round_started":
      case "round_advanced": {
        const round = event.payload.round as Round;
        const newState = { ...state, currentRound: round };
        if (event.type === "round_started") {
          newState.submissions = [];
          newState.jobs = {};
        }
        saveCache(newState);
        set({
          currentRound: round,
          ...(event.type === "round_started"
            ? { submissions: [], jobs: {} }
            : {}),
        });
        break;
      }

      case "submission_added": {
        const sub = event.payload.submission as Submission;
        if (!state.submissions.find((s) => s.id === sub.id)) {
          const newSubmissions = [...state.submissions, sub];
          const newJobs = sub.job_id
            ? {
                ...state.jobs,
                [sub.job_id]: {
                  id: sub.job_id,
                  submission_id: sub.id,
                  status: sub.job_status || "queued",
                },
              }
            : state.jobs;
          const newState = {
            ...state,
            submissions: newSubmissions,
            jobs: newJobs,
          };
          saveCache(newState);
          set({ submissions: newSubmissions, jobs: newJobs });
        }
        break;
      }

      case "job_queued": {
        const { job_id, submission_id } = event.payload as {
          job_id: string;
          submission_id: string;
        };
        const newJobs = {
          ...state.jobs,
          [job_id]: {
            id: job_id,
            submission_id,
            status: "queued" as const,
          },
        };
        const newState = { ...state, jobs: newJobs };
        saveCache(newState);
        set({ jobs: newJobs });
        break;
      }

      case "job_running": {
        const { job_id } = event.payload as { job_id: string };
        const existing = state.jobs[job_id];
        const newJobs = {
          ...state.jobs,
          [job_id]: {
            ...existing,
            id: job_id,
            status: "running" as const,
          } as Job,
        };
        const newState = { ...state, jobs: newJobs };
        saveCache(newState);
        set({ jobs: newJobs });
        break;
      }

      case "job_completed": {
        const { job_id, output } = event.payload as {
          job_id: string;
          output: string;
        };
        const existing = state.jobs[job_id];
        const newJobs = {
          ...state.jobs,
          [job_id]: {
            ...existing,
            id: job_id,
            status: "completed" as const,
            output,
          } as Job,
        };
        const newState = { ...state, jobs: newJobs };
        saveCache(newState);
        set({ jobs: newJobs });
        break;
      }

      case "job_failed": {
        const { job_id, error } = event.payload as {
          job_id: string;
          error: string;
        };
        const existing = state.jobs[job_id];
        const newJobs = {
          ...state.jobs,
          [job_id]: {
            ...existing,
            id: job_id,
            status: "failed" as const,
            error,
          } as Job,
        };
        const newState = { ...state, jobs: newJobs };
        saveCache(newState);
        set({ jobs: newJobs });
        break;
      }

      case "score_updated": {
        const { submission_id, score } = event.payload as {
          submission_id: string;
          score: Score;
        };
        const newScores = {
          ...state.scores,
          [submission_id]: score,
        };
        const newState = { ...state, scores: newScores };
        saveCache(newState);
        set({ scores: newScores });
        break;
      }

      case "participant_joined": {
        const user = event.payload.user as User;
        if (!state.participants.find((p) => p.id === user.id)) {
          const newParticipants = [...state.participants, user];
          const newState = { ...state, participants: newParticipants };
          saveCache(newState);
          set({ participants: newParticipants });
        }
        break;
      }

      case "room_snapshot": {
        const payload = event.payload as {
          room?: Room | null;
          currentRound?: Round | null;
          participants?: User[];
          submissions?: Submission[];
          jobs?: Job[] | Record<string, Job>;
          scores?: Record<string, Score>;
        };

        const jobs = Array.isArray(payload.jobs)
          ? Object.fromEntries(payload.jobs.map((job) => [job.id, job]))
          : payload.jobs || {};

        const newState = {
          ...state,
          room: payload.room || state.room,
          currentRound: payload.currentRound ?? state.currentRound,
          participants: payload.participants || state.participants,
          submissions: payload.submissions || state.submissions,
          jobs,
          scores: payload.scores || state.scores,
        };
        saveCache(newState);
        set({
          room: newState.room,
          currentRound: newState.currentRound,
          participants: newState.participants,
          submissions: newState.submissions,
          jobs: newState.jobs,
          scores: newState.scores,
        });
        break;
      }
    }
  },

  applySnapshot: (payload) => {
    const jobs = Array.isArray(payload.jobs)
      ? Object.fromEntries(payload.jobs.map((job) => [job.id, job]))
      : payload.jobs || {};

    const newState = {
      ...get(),
      room: payload.room ?? get().room,
      currentRound: payload.currentRound ?? get().currentRound,
      participants: payload.participants || get().participants,
      submissions: payload.submissions || get().submissions,
      jobs,
      scores: payload.scores || get().scores,
    };

    saveCache(newState);
    set({
      room: newState.room,
      currentRound: newState.currentRound,
      participants: newState.participants,
      submissions: newState.submissions,
      jobs: newState.jobs,
      scores: newState.scores,
    });
  },
}));
