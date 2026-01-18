-- Enable btree_gist extension (required for EXCLUDE constraint with non-equality operators)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Enforce one pending guess per player at database level
-- This is a safety net in addition to application-level checks
ALTER TABLE guesses
  ADD CONSTRAINT one_pending_guess_per_player
    EXCLUDE USING gist (player_id WITH =)
    WHERE (resolved_at IS NULL);
