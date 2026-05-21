from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.score import Score
from app.models.submission import Submission


async def score_submission(
    db: AsyncSession,
    submission_id: str,
    scored_by: str,
    value: int = 0,
    eliminated: bool = False,
    note: str | None = None,
) -> Score:
    """Create or update a score for a submission."""
    result = await db.execute(
        select(Score).where(
            Score.submission_id == submission_id,
            Score.scored_by == scored_by,
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        existing.value = value
        existing.eliminated = eliminated
        existing.note = note
        await db.flush()
        return existing

    score = Score(
        submission_id=submission_id,
        scored_by=scored_by,
        value=value,
        eliminated=eliminated,
        note=note,
    )
    db.add(score)
    await db.flush()
    return score
