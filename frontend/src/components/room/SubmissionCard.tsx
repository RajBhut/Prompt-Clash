import { Card, Tag, Spin, Alert, Typography } from "antd";
import type { Submission, Score } from "../../types";
import { useRoomStore } from "../../store/roomStore";
import { useUserStore } from "../../store/userStore";
import { JobStatusBadge } from "./JobStatusBadge";
import { ScoreControls } from "./ScoreControls";

const { Text } = Typography;

interface SubmissionCardProps {
  submission: Submission;
}

export function SubmissionCard({ submission }: SubmissionCardProps) {
  const jobs = useRoomStore((s) => s.jobs);
  const scores = useRoomStore((s) => s.scores);
  const isHost = useUserStore((s) => s.isHost);

  const job = submission.job_id ? jobs[submission.job_id] : null;
  const jobStatus = job?.status || submission.job_status || "queued";
  const jobOutput = job?.output || submission.job_output;
  const jobError = job?.error || submission.job_error;
  const score = scores[submission.id] as Score | undefined;

  return (
    <Card style={{ borderRadius: 12 }} bodyStyle={{ padding: 16 }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <Text strong style={{ display: "block" }}>
            {submission.participant_name || "Participant"}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {new Date(submission.created_at).toLocaleTimeString()}
          </Text>
        </div>
        <JobStatusBadge status={jobStatus} />
      </div>

      <div style={{ marginBottom: 14 }}>
        <Text
          type="secondary"
          style={{ fontSize: 12, display: "block", marginBottom: 4 }}
        >
          Prompt
        </Text>
        <Text style={{ lineHeight: 1.6 }}>{submission.prompt_text}</Text>
      </div>

      {jobStatus === "running" && (
        <div className="flex items-center gap-2 py-4">
          <Spin size="small" />
          <Text type="secondary">Generating</Text>
        </div>
      )}

      {jobStatus === "completed" && jobOutput && (
        <Alert
          message="Generated output"
          description={
            <Text style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
              {jobOutput}
            </Text>
          }
          type="success"
          style={{ borderRadius: 12, marginBottom: 0 }}
          showIcon={false}
        />
      )}

      {(jobStatus === "failed" || jobStatus === "timed_out") && (
        <Alert
          message="Generation Failed"
          description={jobError || "Unknown error occurred"}
          type="error"
          showIcon
          style={{ borderRadius: 12 }}
        />
      )}

      {score && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Text type="secondary" style={{ fontSize: 12 }}>
            Score:
          </Text>
          <Text strong>{score.value}/10</Text>
          {score.eliminated && (
            <Tag
              color="error"
              style={{ borderRadius: 999, fontWeight: 600, margin: 0 }}
            >
              ELIMINATED
            </Tag>
          )}
          {score.note && (
            <Text type="secondary" italic style={{ fontSize: 12 }}>
              — {score.note}
            </Text>
          )}
        </div>
      )}

      {isHost && jobStatus === "completed" && (
        <ScoreControls submissionId={submission.id} currentScore={score} />
      )}
    </Card>
  );
}
