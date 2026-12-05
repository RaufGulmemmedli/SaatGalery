-- Cəhd sayğacları bazada: Vercel-in bütün instansiyaları eyni limiti görür.
-- Açarda IP və ya hesab id-si açıq saxlanmır (HMAC).
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;
