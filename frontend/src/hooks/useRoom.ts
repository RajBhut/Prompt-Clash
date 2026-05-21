import { useCallback, useEffect, useState } from "react";
import { getRoom, getSubmissions } from "../lib/api";
import { useRoomStore } from "../store/roomStore";
import { useUserStore } from "../store/userStore";


export function useRoom(roomCode: string | null) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const token = useUserStore((s) => s.token);
  const setRoom = useRoomStore((s) => s.setRoom);
  const setCurrentRound = useRoomStore((s) => s.setCurrentRound);
  const setSubmissions = useRoomStore((s) => s.setSubmissions);
  const setIsHost = useUserStore((s) => s.setIsHost);
  const userId = useUserStore((s) => s.user?.id);

  const fetchRoom = useCallback(async () => {
    if (!roomCode || !token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const room = await getRoom(roomCode, token);
      setRoom(room);
      setCurrentRound(room.current_round || null);
      setIsHost(room.host_id === userId);

      
      if (room.current_round) {
        const subs = await getSubmissions(room.current_round.id, token);
        setSubmissions(subs);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to load room";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [
    roomCode,
    token,
    userId,
    setRoom,
    setCurrentRound,
    setSubmissions,
    setIsHost,
  ]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  return { loading, error, refetch: fetchRoom };
}
