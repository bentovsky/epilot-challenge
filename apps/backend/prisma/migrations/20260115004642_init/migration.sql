-- CreateTable
CREATE TABLE "players" (
    "id" UUID NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guesses" (
    "id" UUID NOT NULL,
    "player_id" UUID NOT NULL,
    "direction" VARCHAR(4) NOT NULL,
    "price_at_guess" DECIMAL(20,8) NOT NULL,
    "guessed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ,
    "resolved_price" DECIMAL(20,8),
    "result" VARCHAR(4),

    CONSTRAINT "guesses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_guesses_player_unresolved" ON "guesses"("player_id");

-- AddForeignKey
ALTER TABLE "guesses" ADD CONSTRAINT "guesses_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
