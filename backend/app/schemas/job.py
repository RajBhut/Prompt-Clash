from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class JobResponse(BaseModel):
    id: str
    submission_id: str
    status: str
    output: Optional[str] = None
    error: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ScoreCreate(BaseModel):
    """Request to score or eliminate a submission."""
    value: int = 0
    eliminated: bool = False
    note: Optional[str] = None


class ScoreResponse(BaseModel):
    id: str
    submission_id: str
    scored_by: str
    value: int
    eliminated: bool
    note: Optional[str] = None

    class Config:
        from_attributes = True
