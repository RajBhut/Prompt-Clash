import { Tag } from "antd";
import type { JobStatus } from "../../types";

interface JobStatusBadgeProps {
  status: JobStatus;
}

export function JobStatusBadge({ status }: JobStatusBadgeProps) {
  const config: Record<
    JobStatus,
    {
      label: string;
      color: string;
    }
  > = {
    queued: { label: "Queued", color: "default" },
    running: { label: "Running", color: "processing" },
    completed: { label: "Completed", color: "success" },
    failed: { label: "Failed", color: "error" },
    timed_out: { label: "Timed Out", color: "warning" },
  };

  const { label, color } = config[status] || config.queued;

  return (
    <Tag
      color={color}
      style={{
        borderRadius: 999,
        fontWeight: 600,
        textTransform: "uppercase",
        fontSize: 11,
        letterSpacing: "0.04em",
        margin: 0,
      }}
    >
      {label}
    </Tag>
  );
}
