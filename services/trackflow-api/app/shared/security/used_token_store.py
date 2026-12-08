"""TinyDB-backed store for invalidated password-reset tokens."""

from __future__ import annotations

from datetime import datetime, timezone

from tinydb import Query, TinyDB


class UsedTokenStore:
    """Persistantly records used password-reset token IDs.

    When a reset token is consumed its ``jti`` (JWT unique
    identifier) is stored so that the same token cannot be
    replayed.
    """

    def __init__(self, database: TinyDB, table_name: str = "reset_tokens") -> None:
        self._table = database.table(table_name)

    def mark_used(self, jti: str) -> None:
        """Record a token identifier as consumed."""
        self._table.insert({"jti": jti, "used_at": datetime.now(timezone.utc).isoformat()})

    def is_used(self, jti: str) -> bool:
        """Return True when a token identifier has already been consumed."""
        return self._table.contains(Query().jti == jti)

    def prune_expired(self, expiry_threshold: datetime) -> None:
        """Remove entries older than ``expiry_threshold``.

        Call this periodically (or on startup) to stop the table
        growing indefinitely.
        """
        self._table.remove(
            Query().used_at < expiry_threshold.isoformat()
        )