import { useState } from "react";
import { Card, Input, Button, Tag, Alert, Typography, Divider } from "antd";
import {
  RocketOutlined,
  SendOutlined,
  HourglassOutlined,
} from "@ant-design/icons";
import { useRoomStore } from "../../store/roomStore";
import { useUserStore } from "../../store/userStore";
import { startRound, advanceRound, submitPrompt } from "../../lib/api";

const { Text, Title } = Typography;

export function RoundPanel() {
  const currentRound = useRoomStore((s) => s.currentRound);
  const room = useRoomStore((s) => s.room);
  const isHost = useUserStore((s) => s.isHost);
  const token = useUserStore((s) => s.token);

  const [roundPrompt, setRoundPrompt] = useState("");
  const [submissionText, setSubmissionText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!room) return null;

  const handleStartRound = async () => {
    if (!token || !roundPrompt.trim()) return;
    setLoading(true);
    setError("");
    try {
      await startRound(room.code, roundPrompt, token);
      setRoundPrompt("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to start round");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRound = async () => {
    if (!token || !currentRound) return;
    setLoading(true);
    try {
      await advanceRound(room.code, currentRound.id, "complete", token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to complete round");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitPrompt = async () => {
    if (!token || !currentRound || !submissionText.trim()) return;
    setLoading(true);
    setError("");
    try {
      await submitPrompt(currentRound.id, submissionText, token);
      setSubmissionText("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="animate-fade-in">
      {!currentRound && isHost && (
        <div>
          <Title level={4} style={{ marginBottom: 4 }}>
            Start a New Round
          </Title>
          <Text type="secondary" style={{ display: "block", marginBottom: 20 }}>
            Enter a creative challenge prompt for participants to respond to.
          </Text>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                id="round-prompt"
                placeholder="e.g., Write a haiku about technology..."
                value={roundPrompt}
                onChange={(e) => setRoundPrompt(e.target.value)}
                onPressEnter={handleStartRound}
                size="large"
              />
            </div>
            <Button
              id="start-round"
              type="primary"
              onClick={handleStartRound}
              loading={loading}
              disabled={!roundPrompt.trim()}
              size="large"
              icon={<RocketOutlined />}
            >
              Start Round
            </Button>
          </div>
        </div>
      )}

      {!currentRound && !isHost && (
        <div className="text-center py-7">
          <HourglassOutlined
            style={{ fontSize: 40, color: "#a1a1aa", marginBottom: 12 }}
          />
          <Text type="secondary" style={{ display: "block", fontSize: 15 }}>
            Waiting for the host to start a round...
          </Text>
        </div>
      )}

      {currentRound && (
        <div>
          <div className="flex items-start sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3 flex-wrap">
              <Title level={4} style={{ marginBottom: 0 }}>
                Current Round
              </Title>
              <Tag
                color={currentRound.status === "active" ? "success" : "default"}
                style={{
                  borderRadius: 999,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  fontSize: 11,
                  letterSpacing: "0.05em",
                }}
              >
                {currentRound.status === "active" && (
                  <span className="relative inline-flex mr-1.5">
                    <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-current opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                  </span>
                )}
                {currentRound.status.toUpperCase()}
              </Tag>
            </div>
            {isHost && currentRound.status === "active" && (
              <Button onClick={handleCompleteRound} loading={loading}>
                Complete Round
              </Button>
            )}
          </div>

          <Alert
            message={
              <Text
                type="secondary"
                style={{
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 700,
                }}
              >
                Challenge Prompt
              </Text>
            }
            description={
              <Text strong style={{ fontSize: 15 }}>
                {currentRound.prompt}
              </Text>
            }
            type="info"
            style={{ borderRadius: 12, marginBottom: 20 }}
            showIcon={false}
          />

          {!isHost && currentRound.status === "active" && (
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input
                  id="submission-prompt"
                  placeholder="Enter your creative prompt..."
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  onPressEnter={handleSubmitPrompt}
                  size="large"
                />
              </div>
              <Button
                id="submit-prompt"
                type="primary"
                onClick={handleSubmitPrompt}
                loading={loading}
                disabled={!submissionText.trim()}
                size="large"
                icon={<SendOutlined />}
              >
                Submit
              </Button>
            </div>
          )}

          {isHost && currentRound.status === "complete" && (
            <>
              <Divider />
              <Text
                type="secondary"
                strong
                style={{ display: "block", marginBottom: 12, fontSize: 13 }}
              >
                Start Next Round
              </Text>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <Input
                    id="next-round-prompt"
                    placeholder="Enter the next challenge..."
                    value={roundPrompt}
                    onChange={(e) => setRoundPrompt(e.target.value)}
                    onPressEnter={handleStartRound}
                    size="large"
                  />
                </div>
                <Button
                  id="start-next-round"
                  type="primary"
                  onClick={handleStartRound}
                  loading={loading}
                  disabled={!roundPrompt.trim()}
                  size="large"
                  icon={<RocketOutlined />}
                >
                  Next Round
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          closable
          onClose={() => setError("")}
          style={{ marginTop: 16, borderRadius: 12 }}
        />
      )}
    </Card>
  );
}
