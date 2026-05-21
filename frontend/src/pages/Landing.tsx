import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, Button, Input, Typography } from "antd";
import {
  PlusCircleOutlined,
  LoginOutlined,
  LogoutOutlined,
} from "@ant-design/icons";
import { useUserStore } from "../store/userStore";
import { LoginForm } from "../components/auth/LoginForm";

const { Title, Text } = Typography;

export function Landing() {
  const user = useUserStore((s) => s.user);
  const logout = useUserStore((s) => s.logout);
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState("");

  useEffect(() => {
    if (user) {
      const activeRoomCode = sessionStorage.getItem("activeRoomCode");
      if (activeRoomCode) {
        navigate(`/room/${activeRoomCode}`, { replace: true });
      }
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="relative w-full max-w-lg">
          <div className="text-center mb-10 animate-fade-in">
            <Title level={1} style={{ marginBottom: 8 }}>
              Prompt Clash
            </Title>
            <Text type="secondary" style={{ fontSize: 16 }}>
              Compete in AI-powered creative challenges
            </Text>
          </div>

          <Card className="animate-fade-in" style={{ animationDelay: "0.1s" }}>
            <Title level={4} style={{ marginBottom: 16 }}>
              Sign In or Create Account
            </Title>
            <LoginForm />
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="relative w-full max-w-lg">
        <div className="text-center mb-10 animate-fade-in">
          <Title level={2} style={{ marginBottom: 8 }}>
            Prompt Clash
          </Title>
          <Title level={3} style={{ marginBottom: 8 }}>
            Welcome back!
          </Title>
          <Text type="secondary">
            Signed in as <Text strong>{user.display_name}</Text>
          </Text>
        </div>

        <div
          className="space-y-5 animate-fade-in"
          style={{ animationDelay: "0.1s" }}
        >
          <Card hoverable>
            <Title level={5} style={{ marginBottom: 8 }}>
              Create a Prompt Clash room
            </Title>
            <Text
              type="secondary"
              style={{ display: "block", marginBottom: 20 }}
            >
              Start a new room and become the host. Share the code with others.
            </Text>
            <Button
              id="create-room-btn"
              type="primary"
              onClick={() => navigate("/room/create")}
              block
              size="large"
              icon={<PlusCircleOutlined />}
            >
              Create Room
            </Button>
          </Card>

          <Card hoverable>
            <Title level={5} style={{ marginBottom: 8 }}>
              Join a Prompt Clash room
            </Title>
            <Text
              type="secondary"
              style={{ display: "block", marginBottom: 20 }}
            >
              Enter a room code to join as a participant.
            </Text>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  id="join-code-input"
                  placeholder="Enter room code (e.g., TEST01)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onPressEnter={() => {
                    if (joinCode.trim()) {
                      navigate(`/room/${joinCode.trim()}`);
                    }
                  }}
                  size="large"
                />
              </div>
              <Button
                id="join-room-btn"
                type="primary"
                onClick={() => {
                  if (joinCode.trim()) navigate(`/room/${joinCode.trim()}`);
                }}
                disabled={!joinCode.trim()}
                size="large"
                icon={<LoginOutlined />}
                style={{ minWidth: 120 }}
              >
                Join
              </Button>
            </div>
          </Card>
        </div>

        <div
          className="text-center mt-8 animate-fade-in"
          style={{ animationDelay: "0.2s" }}
        >
          <Button
            type="text"
            onClick={logout}
            id="logout-btn"
            icon={<LogoutOutlined />}
          >
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
