from enum import Enum
from typing import Any, Dict


class EventType(str, Enum):
    """All WebSocket event types as defined in the spec."""
    ROUND_STARTED = "round_started"
    ROUND_ADVANCED = "round_advanced"
    SUBMISSION_ADDED = "submission_added"
    JOB_QUEUED = "job_queued"
    JOB_RUNNING = "job_running"
    JOB_COMPLETED = "job_completed"
    JOB_FAILED = "job_failed"
    SCORE_UPDATED = "score_updated"
    PARTICIPANT_JOINED = "participant_joined"

    JOIN_ROOM = "join_room"


def create_event(event_type: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    """Create a standardized WebSocket event message."""
    return {
        "type": event_type,
        "payload": payload,
    }
