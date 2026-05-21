from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class RoundCreate(BaseModel):
    """Request to start a new round."""
    prompt: str


class RoundUpdate(BaseModel):
    """Request to advance round state."""
    status: str


class RoundResponse(BaseModel):
    id: str
    room_id: str
    prompt: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
