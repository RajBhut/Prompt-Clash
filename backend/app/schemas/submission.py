from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class SubmissionCreate(BaseModel):
    """Request to submit a prompt."""
    prompt_text: str


class SubmissionResponse(BaseModel):
    id: str
    round_id: str
    participant_id: str
    prompt_text: str
    created_at: datetime
    participant_name: Optional[str] = None
    job_id: Optional[str] = None
    job_status: Optional[str] = None
    job_output: Optional[str] = None
    job_error: Optional[str] = None

    class Config:
        from_attributes = True


class SubmissionWithJobResponse(BaseModel):
    submission: SubmissionResponse
    job_id: str
