import { useEffect, useRef, useCallback } from "react";
import { WS_URL } from "../lib/constants";
import { useRoomStore } from "../store/roomStore";
import { useUserStore } from "../store/userStore";
import type { WSEvent } from "../types";

export function useWebSocket(roomCode: string | null) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shouldReconnectRef = useRef(true);
  const applyEvent = useRoomStore((s) => s.applyEvent);
  const applySnapshot = useRoomStore((s) => s.applySnapshot);
  const token = useUserStore((s) => s.token);

  const connect = useCallback(() => {
    if (!roomCode || !token || !shouldReconnectRef.current) return;

    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(`${WS_URL}/ws/${roomCode}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log(`[WS] Connected to room ${roomCode}`);

      ws.send(
        JSON.stringify({
          type: "join_room",
          room_code: roomCode,
          token,
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const data: WSEvent = JSON.parse(event.data);
        console.log("[WS] Event:", data.type, data.payload);
        if (data.type === "room_snapshot") {
          applySnapshot(data.payload as Parameters<typeof applySnapshot>[0]);
          return;
        }
        applyEvent(data);
      } catch (e) {
        console.error("[WS] Failed to parse message:", e);
      }
    };

    ws.onclose = (event) => {
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      console.log(`[WS] Disconnected (code: ${event.code})`);

      if (!shouldReconnectRef.current) return;

      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
      }

      if (roomCode) {
        reconnectTimer.current = setTimeout(() => {
          reconnectTimer.current = null;
          console.log("[WS] Reconnecting...");
          connect();
        }, 1000);
      }
    };

    ws.onerror = (error) => {
      console.error("[WS] Error:", error);
    };
  }, [roomCode, token, applyEvent, applySnapshot]);

  useEffect(() => {
    shouldReconnectRef.current = true;
    connect();

    return () => {
      shouldReconnectRef.current = false;
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);

  return wsRef;
}
