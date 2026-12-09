"""Short-lived signed password-reset token helpers."""

from __future__ import annotations

import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv

load_dotenv()

RESET_TOKEN_EXPIRES_MINUTES = 60  # 1 hour

JWT_SECRET = os.getenv("TRACKFLOW_JWT_SECRET")
JWT_ALGORITHM = "HS256"


def create_reset_token(user_id: str) -> str:
    """Create a signed short-lived token for password reset.

    The token includes a unique ``jti`` claim so consumers can
    detect re-use and a ``type`` claim to distinguish it from
    ordinary access tokens.
    """
    if not JWT_SECRET:
        raise RuntimeError("TRACKFLOW_JWT_SECRET must be set to enable authentication.")
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=RESET_TOKEN_EXPIRES_MINUTES
    )
    return jwt.encode(
        {
            "sub": user_id,
            "jti": str(uuid.uuid4()),
            "type": "password_reset",
            "exp": expires_at,
        },
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )


def decode_reset_token(token: str) -> dict | None:
    """Decode and validate a password-reset token.

    Returns the decoded payload on success, or ``None`` if the
    token is invalid, expired, or is not a reset token.
    """
    if not JWT_SECRET:
        raise RuntimeError("TRACKFLOW_JWT_SECRET must be set to enable authentication.")
    try:
        payload: dict = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "password_reset":
            return None
        return payload
    except jwt.InvalidTokenError:
        return None