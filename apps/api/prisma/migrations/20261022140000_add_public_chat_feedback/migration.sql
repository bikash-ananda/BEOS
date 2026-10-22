CREATE TABLE "PublicChatFeedback" (
  "id" TEXT NOT NULL,
  "sourceId" VARCHAR(200) NOT NULL,
  "visitorKey" VARCHAR(64) NOT NULL,
  "helpful" BOOLEAN NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PublicChatFeedback_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PublicChatFeedback_sourceId_visitorKey_key"
  ON "PublicChatFeedback"("sourceId", "visitorKey");
CREATE INDEX "PublicChatFeedback_sourceId_createdAt_idx"
  ON "PublicChatFeedback"("sourceId", "createdAt");
