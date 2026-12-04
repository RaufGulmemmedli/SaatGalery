ALTER TABLE "Customer" ADD COLUMN "sellerMovedAt" TIMESTAMP(3);

-- Köhnə onlayn mağaza mətnləri: yalnız dəyişdirilməmiş qaralamalar silinir
-- (admin redaktə etdiyi mətnə toxunulmur). Sayt yeni standart şablonu göstərir.
DELETE FROM "SitePage" WHERE "isDraft" AND (
  ("slug" = 'about'   AND "body" LIKE '%seçilmiş lüks saat kolleksiyaları%') OR
  ("slug" = 'privacy' AND "body" LIKE '%Sifariş zamanı ad, telefon%') OR
  ("slug" = 'terms'   AND "body" LIKE '%Sifariş təsdiqlənərkən%')
);
DELETE FROM "SitePage" WHERE "slug" IN ('shipping', 'returns') AND "isDraft";

ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
