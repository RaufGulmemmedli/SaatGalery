-- Satıcının müraciət forması: hesabsız sorğu və müştərinin status linki.
-- Köhnə kodla uyğundur: yeni sütunun default dəyəri var, mövcud sətirlərə də yazılır.

ALTER TABLE "CreditRequest" ALTER COLUMN "customerId" DROP NOT NULL;

ALTER TABLE "CreditRequest"
  ADD COLUMN "trackToken" TEXT NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '');

CREATE UNIQUE INDEX "CreditRequest_trackToken_key" ON "CreditRequest"("trackToken");
