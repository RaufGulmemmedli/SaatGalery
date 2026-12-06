-- E-poçtla şifrə bərpası. Yeni cədvəl, köhnə kodla uyğundur.
-- Tokenin özü saxlanmır, yalnız HMAC-i; link bir dəfə işləyir (istifadədə silinir).
CREATE TYPE "ResetAccount" AS ENUM ('ADMIN', 'SELLER');

CREATE TABLE "PasswordReset" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "account" "ResetAccount" NOT NULL,
    "accountId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");
CREATE INDEX "PasswordReset_account_accountId_idx" ON "PasswordReset"("account", "accountId");
CREATE INDEX "PasswordReset_expiresAt_idx" ON "PasswordReset"("expiresAt");

ALTER TABLE "PasswordReset" ENABLE ROW LEVEL SECURITY;
