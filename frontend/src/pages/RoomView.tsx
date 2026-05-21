import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Card, Spin, Result, Typography, Tag } from "antd";
import {
  ArrowLeftOutlined,
  CrownOutlined,
  PlayCircleOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import { useUserStore } from "../store/userStore";
import { useRoomStore } from "../store/roomStore";
import { useRoom } from "../hooks/useRoom";
import { useWebSocket } from "../hooks/useWebSocket";
import { joinRoom } from "../lib/api";
import { RoomHeader } from "../components/room/RoomHeader";
import { RoundPanel } from "../components/room/RoundPanel";
import { SubmissionCard } from "../components/room/SubmissionCard";

const { Text, Title } = Typography;

export function RoomView() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const user = useUserStore((s) => s.user);
  const token = useUserStore((s) => s.token);
  const isHost = useUserStore((s) => s.isHost);
  const hydrated = useUserStore((s) => s.hydrated);
  const room = useRoomStore((s) => s.room);
  const submissions = useRoomStore((s) => s.submissions);
  const reset = useRoomStore((s) => s.reset);

  const { loading, error, refetch } = useRoom(code || null);
  useWebSocket(code || null);

  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState("");
  const [autoJoining, setAutoJoining] = useState(false);
  const isPageUnloadingRef = useRef(false);
  const autoJoinAttemptedRef = useRef(false);

  const hasCachedSession = useRef(false);
  useEffect(() => {
    try {
      const cacheStr = sessionStorage.getItem("roomCache");
      if (cacheStr) {
        const cache = JSON.parse(cacheStr);
        if (cache.room && cache.room.code === code) {
          hasCachedSession.current = true;
        }
      }
    } catch {}
  }, [code]);

  useEffect(() => {
    const markUnloading = () => {
      isPageUnloadingRef.current = true;
    };

    window.addEventListener("beforeunload", markUnloading);
    window.addEventListener("pagehide", markUnloading);

    return () => {
      window.removeEventListener("beforeunload", markUnloading);
      window.removeEventListener("pagehide", markUnloading);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!user || !token) {
      navigate("/");
    }
  }, [user, token, hydrated, navigate]);

  useEffect(() => {
    return () => {
      if (!isPageUnloadingRef.current) {
        reset();
      }
    };
  }, [reset]);

  const isInRoom =
    room &&
    user &&
    (room.host_id === user.id ||
      room.participants.some((p) => p.id === user.id));

  const wasInRoomBeforeRefresh = hasCachedSession.current && room && user;

  const handleJoin = async () => {
    if (!code || !token) return;
    setJoining(true);
    setJoinError("");
    try {
      await joinRoom(code, token);
      await refetch();
    } catch (err: unknown) {
      setJoinError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setJoining(false);
    }
  };

  useEffect(() => {
    if (
      !code ||
      !token ||
      !user ||
      !room ||
      isInRoom ||
      room.host_id === user.id ||
      wasInRoomBeforeRefresh
    ) {
      return;
    }

    if (autoJoinAttemptedRef.current) {
      return;
    }

    autoJoinAttemptedRef.current = true;
    setAutoJoining(true);
    setJoinError("");

    joinRoom(code, token)
      .then(() => refetch())
      .catch((err: unknown) => {
        setJoinError(
          err instanceof Error ? err.message : "Failed to join room",
        );
      })
      .finally(() => {
        setAutoJoining(false);
      });
  }, [code, token, user, room, isInRoom, wasInRoomBeforeRefresh, refetch]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin indicator={<LoadingOutlined spin style={{ fontSize: 36 }} />} />
      </div>
    );
  }

  if (!user || !token) return null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <Spin indicator={<LoadingOutlined spin style={{ fontSize: 36 }} />} />
          <Text type="secondary" style={{ display: "block", marginTop: 16 }}>
            {hasCachedSession.current
              ? "Reconnecting to room..."
              : "Loading room..."}
          </Text>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8">
        <Result
          status="error"
          title="Room Not Found"
          subTitle={error}
          extra={
            <Button type="primary" onClick={() => navigate("/")}>
              Back to Home
            </Button>
          }
        />
      </div>
    );
  }

  if (!room) return null;

  if (!isInRoom && !wasInRoomBeforeRefresh) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8">
        <Card
          className="animate-fade-in"
          style={{ maxWidth: 420, width: "100%", textAlign: "center" }}
        >
          <Title level={3} style={{ marginBottom: 8 }}>
            Join Battle Room
          </Title>
          <Text type="secondary" style={{ display: "block", marginBottom: 4 }}>
            Room Code:
          </Text>
          <Text
            code
            strong
            style={{
              fontSize: 24,
              letterSpacing: "0.15em",
              display: "block",
              marginBottom: 8,
            }}
          >
            {room.code}
          </Text>
          <Text type="secondary" style={{ display: "block", marginBottom: 20 }}>
            Hosted by <Text strong>{room.host.display_name}</Text>
          </Text>

          {autoJoining && (
            <div
              style={{
                background: "#fafafa",
                border: "1px solid #e4e4e7",
                borderRadius: 12,
                padding: "8px 12px",
                marginBottom: 16,
                fontSize: 14,
              }}
            >
              <Spin size="small" style={{ marginRight: 8 }} />
              Rejoining room...
            </div>
          )}

          {joinError && (
            <div
              style={{
                background: "#fff1f0",
                border: "1px solid #ffccc7",
                borderRadius: 12,
                padding: "8px 12px",
                marginBottom: 16,
                fontSize: 14,
                color: "#cf1322",
              }}
            >
              {joinError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              onClick={() => navigate("/")}
              className="flex-1"
              size="large"
            >
              Cancel
            </Button>
            <Button
              type="primary"
              onClick={handleJoin}
              loading={joining || autoJoining}
              className="flex-1"
              size="large"
              id="join-room-confirm"
            >
              Join as Participant
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
        <div className="flex items-center justify-between pt-1">
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate("/")}
          >
            Home
          </Button>
          <Tag
            icon={isHost ? <CrownOutlined /> : <PlayCircleOutlined />}
            color={isHost ? "#0a0a0a" : "default"}
            style={{ borderRadius: 999, fontWeight: 600 }}
          >
            {isHost ? "You are the Host" : "You are a Participant"}
          </Tag>
        </div>

        <RoomHeader />

        <RoundPanel />

        {submissions.length > 0 && (
          <div className="pt-1">
            <Text
              type="secondary"
              strong
              style={{
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                display: "block",
                marginBottom: 16,
              }}
            >
              Submissions ({submissions.length})
            </Text>
            <div className="space-y-4">
              {submissions.map((sub, i) => (
                <div key={sub.id} style={{ animationDelay: `${i * 0.05}s` }}>
                  <SubmissionCard submission={sub} />
                </div>
              ))}
            </div>
          </div>
        )}

        {submissions.length === 0 && room && (
          <Card style={{ textAlign: "center", padding: "32px 0" }}>
            <Text type="secondary" style={{ fontSize: 15 }}>
              {!useRoomStore.getState().currentRound
                ? "No round has started yet. Waiting for the host..."
                : "No submissions yet. Waiting for participants..."}
            </Text>
          </Card>
        )}
      </div>
    </div>
  );
}
