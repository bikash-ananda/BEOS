CREATE TABLE "AuthOtp" (
    "id" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthOtp_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AuthOtp_purpose_destination_key"
ON "AuthOtp"("purpose", "destination");

CREATE INDEX "AuthOtp_expiresAt_idx"
ON "AuthOtp"("expiresAt");
