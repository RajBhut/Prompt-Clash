import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Button, Alert, Typography } from "antd";
import {
  ThunderboltOutlined,
  ArrowLeftOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
} from "@ant-design/icons";
import { useUserStore } from "../store/userStore";
import { createRoom } from "../lib/api";

const { Title, Text } = Typography;

export function CreateRoom() {
  const token = useUserStore((s) => s.token);
  const user = useUserStore((s) => s.user);
  const hydrated = useUserStore((s) => s.hydrated);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!hydrated) {
    return null;
  }

  if (!user || !token) {
    navigate("/");
    return null;
  }

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    try {
      const room = await createRoom(token);
      navigate(`/room/${room.code}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const features = [
    {
      icon: <CheckCircleFilled className="text-zinc-950" />,
      text: "Start and manage rounds",
    },
    {
      icon: <CheckCircleFilled className="text-zinc-950" />,
      text: "Set creative challenges",
    },
    {
      icon: <CheckCircleFilled className="text-zinc-950" />,
      text: "Score and eliminate submissions",
    },
    {
      icon: <CloseCircleFilled className="text-zinc-400" />,
      text: "Submit your own prompts",
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="relative w-full max-w-lg">
        <div className="text-center mb-10 animate-fade-in">
          <Button
            type="text"
            onClick={() => navigate("/")}
            icon={<ArrowLeftOutlined />}
            style={{ marginBottom: 16 }}
          >
            Back to Home
          </Button>
          <Title level={2} style={{ marginBottom: 8 }}>
            Create a Prompt Clash room
          </Title>
          <Text type="secondary">
            You'll become the host. Share the room code with participants.
          </Text>
        </div>

        <Card
          className="animate-fade-in text-center"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="space-y-5">
            <div className="py-4">
              <Text
                type="secondary"
                style={{ display: "block", marginBottom: 8 }}
              >
                You'll be the host as:
              </Text>
              <Text strong style={{ fontSize: 18, display: "block" }}>
                {user.display_name}
              </Text>
              <Text type="secondary" style={{ fontSize: 12 }}>
                {user.email}
              </Text>
            </div>

            <div
              style={{
                background: "#fafafa",
                border: "1px solid #e4e4e7",
                borderRadius: 12,
                padding: 20,
                textAlign: "left",
              }}
            >
              <Text
                type="secondary"
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 700,
                  display: "block",
                  marginBottom: 12,
                }}
              >
                As Host, you can:
              </Text>
              <div className="space-y-2">
                {features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    {f.icon}
                    <span>{f.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <Alert
                message={error}
                type="error"
                showIcon
                closable
                onClose={() => setError("")}
                style={{ borderRadius: 12 }}
              />
            )}

            <Button
              id="confirm-create-room"
              type="primary"
              onClick={handleCreate}
              loading={loading}
              size="large"
              block
              icon={<ThunderboltOutlined />}
            >
              Create Room Now
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
