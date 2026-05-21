import { useState } from "react";
import { Card, Tag, Button, Tooltip, Typography, Avatar, Divider } from "antd";
import {
  CopyOutlined,
  CheckOutlined,
  TeamOutlined,
  CrownFilled,
} from "@ant-design/icons";
import { useRoomStore } from "../../store/roomStore";

const { Text } = Typography;

export function RoomHeader() {
  const room = useRoomStore((s) => s.room);
  const participants = useRoomStore((s) => s.participants);
  const [copied, setCopied] = useState(false);

  if (!room) return null;

  const statusConfig: Record<string, { color: string; label: string }> = {
    waiting: { color: "purple", label: "WAITING" },
    active: { color: "success", label: "ACTIVE" },
    closed: { color: "error", label: "CLOSED" },
  };

  const { color, label } = statusConfig[room.status] || statusConfig.waiting;

  const copyInviteLink = () => {
    const link = `${window.location.origin}/room/${room.code}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card
      className="animate-fade-in"
      styles={{ body: { padding: "20px 24px" } }}
    >
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <Text strong style={{ fontSize: 20 }}>
                Battle Room
              </Text>
              <Tag
                color={color}
                style={{
                  borderRadius: 999,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  fontSize: 11,
                  letterSpacing: "0.05em",
                }}
              >
                {room.status === "active" && (
                  <span className="relative inline-flex mr-1.5">
                    <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-current opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
                  </span>
                )}
                {label}
              </Tag>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Text type="secondary" style={{ fontSize: 14 }}>
                Code:
              </Text>
              <Text
                strong
                code
                style={{ fontSize: 18, letterSpacing: "0.1em" }}
              >
                {room.code}
              </Text>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-1.5">
            <TeamOutlined className="text-zinc-400" />
            <Text type="secondary">{participants.length + 1}</Text>
          </div>
          <Tooltip title={copied ? "Copied!" : "Copy invite link"}>
            <Button
              id="copy-invite-link"
              icon={copied ? <CheckOutlined /> : <CopyOutlined />}
              onClick={copyInviteLink}
              type={copied ? "primary" : "default"}
            >
              {copied ? "Copied!" : "Copy Link"}
            </Button>
          </Tooltip>
        </div>
      </div>

      {participants.length > 0 && (
        <>
          <Divider style={{ margin: "16px 0 12px" }} />
          <div>
            <Text
              type="secondary"
              style={{
                fontSize: 11,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                fontWeight: 700,
              }}
            >
              Participants
            </Text>
            <div className="flex flex-wrap gap-2 mt-2">
              <Tag
                icon={<CrownFilled />}
                color="#0a0a0a"
                style={{ borderRadius: 999, fontWeight: 600 }}
              >
                {room.host.display_name}
              </Tag>
              {participants.map((p) => (
                <Tag key={p.id} style={{ borderRadius: 999, fontWeight: 600 }}>
                  <Avatar
                    size={16}
                    style={{
                      backgroundColor: "#e4e4e7",
                      color: "#52525b",
                      fontSize: 10,
                      marginRight: 4,
                      verticalAlign: "middle",
                    }}
                  >
                    {p.display_name[0].toUpperCase()}
                  </Avatar>
                  {p.display_name}
                </Tag>
              ))}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
