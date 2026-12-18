-- Refresh-token reuse detection (docs/auth.md#refresh-and-logout): the hash of the token rotated
-- away last. Seeing it again means the token was stolen, so the session is deleted.
ALTER TABLE "admin_session" ADD COLUMN "previous_token_hash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "admin_session_previous_token_hash_key" ON "admin_session"("previous_token_hash");
