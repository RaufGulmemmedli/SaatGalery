-- Nağd alış: sorğuya alış növü əlavə olunur. Köhnə sətirlər "CREDIT" qalır.
CREATE TYPE "PaymentType" AS ENUM ('CREDIT', 'CASH');

ALTER TABLE "CreditRequest"
  ADD COLUMN "paymentType" "PaymentType" NOT NULL DEFAULT 'CREDIT',
  ALTER COLUMN "idFrontPath" DROP NOT NULL,
  ALTER COLUMN "idBackPath" DROP NOT NULL,
  ALTER COLUMN "termMonths" DROP NOT NULL,
  ALTER COLUMN "monthlyQepik" DROP NOT NULL;

-- Kredit sorğusunda vəsiqə şəkilləri və ödəniş cədvəli mütləq olaraq qalır.
ALTER TABLE "CreditRequest"
  ADD CONSTRAINT "CreditRequest_credit_fields_check" CHECK (
    "paymentType" = 'CASH' OR (
      "idFrontPath" IS NOT NULL AND "idBackPath" IS NOT NULL AND
      "termMonths" IS NOT NULL AND "monthlyQepik" IS NOT NULL
    )
  );
