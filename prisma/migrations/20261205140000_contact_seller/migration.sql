-- Əlaqə mesajı satıcıya bağlanır. Köhnə kodla uyğundur: hər iki sütun boş ola bilər.

ALTER TABLE "ContactMessage"
  ADD COLUMN "sellerId" TEXT,
  ADD COLUMN "sellerReadAt" TIMESTAMP(3);

ALTER TABLE "ContactMessage"
  ADD CONSTRAINT "ContactMessage_sellerId_fkey" FOREIGN KEY ("sellerId")
  REFERENCES "Seller"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ContactMessage_sellerId_createdAt_idx" ON "ContactMessage"("sellerId", "createdAt");
