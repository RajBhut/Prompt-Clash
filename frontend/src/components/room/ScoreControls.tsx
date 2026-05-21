import { useState } from "react";
import { Button, Slider, Input, Space } from "antd";
import { ScissorOutlined, CheckOutlined } from "@ant-design/icons";
import { scoreSubmission } from "../../lib/api";
import { useUserStore } from "../../store/userStore";

interface ScoreControlsProps {
  submissionId: string;
  currentScore?: { value: number; eliminated: boolean; note?: string };
}

export function ScoreControls({
  submissionId,
  currentScore,
}: ScoreControlsProps) {
  const token = useUserStore((s) => s.token);
  const [score, setScore] = useState(currentScore?.value ?? 0);
  const [note, setNote] = useState(currentScore?.note ?? "");
  const [loading, setLoading] = useState(false);
  const [eliminated, setEliminated] = useState(
    currentScore?.eliminated ?? false,
  );

  const handleScore = async () => {
    if (!token) return;
    setLoading(true);
    try {
      await scoreSubmission(
        submissionId,
        { value: score, eliminated, note: note || undefined },
        token,
      );
    } catch (err) {
      console.error("Failed to score:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleEliminate = async () => {
    if (!token) return;
    setLoading(true);
    try {
      await scoreSubmission(
        submissionId,
        { value: 0, eliminated: true, note: "Eliminated by host" },
        token,
      );
      setEliminated(true);
    } catch (err) {
      console.error("Failed to eliminate:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 pt-4" style={{ borderTop: "1px solid #e4e4e7" }}>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className="flex items-center gap-2 flex-1"
          style={{ minWidth: 220 }}
        >
          <span className="text-xs text-zinc-500 whitespace-nowrap font-bold">
            Score:
          </span>
          <Slider
            min={0}
            max={10}
            value={score}
            onChange={setScore}
            style={{ flex: 1 }}
            tooltip={{ formatter: (val) => `${val}/10` }}
          />
          <span className="text-sm font-mono font-bold text-zinc-950 w-6 text-center">
            {score}
          </span>
        </div>
        <Space.Compact>
          <Input
            placeholder="Note..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ width: 130 }}
            size="small"
          />
          <Button
            size="small"
            onClick={handleScore}
            loading={loading}
            icon={<CheckOutlined />}
          >
            Score
          </Button>
        </Space.Compact>
        <Button
          size="small"
          danger
          onClick={handleEliminate}
          loading={loading}
          disabled={eliminated}
          icon={<ScissorOutlined />}
        >
          {eliminated ? "Eliminated" : "Eliminate"}
        </Button>
      </div>
    </div>
  );
}
