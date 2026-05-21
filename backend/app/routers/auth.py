from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from app.database import get_db
from app.services.auth_service import get_or_create_user, create_access_token

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    email: str
    password: str
    display_name: str | None = None


class LoginResponse(BaseModel):
    user_id: str
    email: str
    display_name: str
    token: str
    created: bool


@router.post("/login", response_model=LoginResponse)
async def login(request: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Sign in or create a new identity."""
    try:
        user, created = await get_or_create_user(
            db, request.email, request.password, request.display_name
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )

    token = create_access_token(user.id)

    return LoginResponse(
        user_id=user.id,
        email=user.email,
        display_name=user.display_name,
        token=token,
        created=created,
    )


@router.post("/logout")
async def logout():
    """Logout is handled client-side by clearing the token."""
    return {"message": "Logged out successfully"}
