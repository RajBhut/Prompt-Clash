from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class RoomCreate(BaseModel):
    """Request to create a new room."""
    pass


class RoomResponse(BaseModel):
    id: str
    code: str
    host_id: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class RoomDetailResponse(BaseModel):
    id: str
    code: str
    host_id: str
    status: str
    created_at: datetime
    host: "UserBrief"
    participants: list["UserBrief"]
    current_round: Optional["RoundResponse"] = None

    class Config:
        from_attributes = True


class RoomJoinRequest(BaseModel):
    """Request to join a room (no body needed, auth handles identity)."""
    pass


class UserBrief(BaseModel):
    id: str
    display_name: str
    email: str

    class Config:
        from_attributes = True


from app.schemas.round import RoundResponse

RoomDetailResponse.model_rebuild()
