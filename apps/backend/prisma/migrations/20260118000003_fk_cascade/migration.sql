-- Drop existing foreign key constraint
ALTER TABLE guesses DROP CONSTRAINT guesses_player_id_fkey;

-- Re-add with CASCADE on delete and update
-- When a player is deleted, their guesses are also deleted
ALTER TABLE guesses
  ADD CONSTRAINT guesses_player_id_fkey
    FOREIGN KEY (player_id) REFERENCES players(id)
    ON DELETE CASCADE ON UPDATE CASCADE;
