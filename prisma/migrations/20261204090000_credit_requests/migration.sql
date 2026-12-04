-- Demo kataloqun silinməsi (onlayn mağazadan kredit sorğusu sisteminə keçid).
-- Miqrasiya anında bazada yalnız seed-in yaratdığı demo yazılar var idi;
-- real (isDemo = false) yazılar silinmir.
DELETE FROM "Product" WHERE "isDemo";
DELETE FROM "Brand" b WHERE b."isDemo" AND NOT EXISTS (SELECT 1 FROM "Product" p WHERE p."brandId" = b.id);
DELETE FROM "Category" WHERE "isDemo";
DELETE FROM "Collection" WHERE "isDemo";

-- CreateEnum
CREATE TYPE "CreditRequestStatus" AS ENUM ('NEW', 'CONTACTED', 'REVIEWING', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ContactRelation" AS ENUM ('FATHER', 'MOTHER', 'BROTHER', 'SISTER', 'SPOUSE', 'CHILD', 'MATERNAL_UNCLE', 'PATERNAL_UNCLE', 'MATERNAL_AUNT', 'PATERNAL_AUNT', 'RELATIVE', 'FRIEND', 'COLLEAGUE', 'NEIGHBOR', 'OTHER');

-- CreateEnum
CREATE TYPE "ActorKind" AS ENUM ('CUSTOMER', 'SELLER', 'ADMIN', 'SYSTEM');

-- CreateEnum
CREATE TYPE "RequestEventType" AS ENUM ('CREATED', 'STATUS', 'NOTE', 'ASSIGNED', 'DOCUMENT_VIEW');

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_customerId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_orderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderItem" DROP CONSTRAINT "OrderItem_productId_fkey";

-- DropForeignKey
ALTER TABLE "Review" DROP CONSTRAINT "Review_productId_fkey";

-- DropIndex
DROP INDEX "Product_priceQepik_idx";

-- DropIndex
DROP INDEX "Customer_email_idx";

-- AlterTable
ALTER TABLE "Brand" DROP COLUMN "isDemo";

-- AlterTable
ALTER TABLE "Category" DROP COLUMN "isDemo";

-- AlterTable
ALTER TABLE "Collection" DROP COLUMN "isDemo";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "isDemo",
DROP COLUMN "oldPriceQepik",
ADD COLUMN     "cashDiscountQepik" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "creditDiscountQepik" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "creditPriceQepik" INTEGER NOT NULL,
ADD COLUMN     "finalPriceQepik" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Customer" DROP COLUMN "address",
DROP COLUMN "city",
DROP COLUMN "email",
DROP COLUMN "notes",
ADD COLUMN     "failedLogins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "lastLoginAt" TIMESTAMP(3),
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "passwordHash" TEXT NOT NULL,
ADD COLUMN     "sellerId" TEXT;

-- AlterTable
ALTER TABLE "AdminUser" ADD COLUMN     "failedLogins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockedUntil" TIMESTAMP(3);

-- DropTable
DROP TABLE "Order";

-- DropTable
DROP TABLE "OrderItem";

-- DropTable
DROP TABLE "Discount";

-- DropTable
DROP TABLE "Review";

-- DropTable
DROP TABLE "NewsletterSubscriber";

-- DropEnum
DROP TYPE "OrderStatus";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "PaymentStatus";

-- DropEnum
DROP TYPE "DiscountType";

-- CreateTable
CREATE TABLE "Seller" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT,
    "code" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Seller_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SellerVisit" (
    "sellerId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SellerVisit_pkey" PRIMARY KEY ("sellerId","day")
);

-- CreateTable
CREATE TABLE "CreditRequest" (
    "id" TEXT NOT NULL,
    "requestNo" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "sellerId" TEXT,
    "status" "CreditRequestStatus" NOT NULL DEFAULT 'NEW',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "idFrontPath" TEXT NOT NULL,
    "idBackPath" TEXT NOT NULL,
    "hasActiveDelay" BOOLEAN NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL,
    "termMonths" INTEGER NOT NULL,
    "cashTotalQepik" INTEGER NOT NULL,
    "creditTotalQepik" INTEGER NOT NULL,
    "monthlyQepik" INTEGER NOT NULL,
    "closeReason" TEXT,
    "nextCallAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditRequestItem" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "productId" TEXT,
    "brandName" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "cashPriceQepik" INTEGER NOT NULL,
    "creditPriceQepik" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "CreditRequestItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditContact" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "relation" "ContactRelation" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CreditContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditRequestEvent" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "type" "RequestEventType" NOT NULL,
    "status" "CreditRequestStatus",
    "note" TEXT,
    "actorKind" "ActorKind" NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditRequestEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Seller_email_key" ON "Seller"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Seller_code_key" ON "Seller"("code");

-- CreateIndex
CREATE UNIQUE INDEX "CreditRequest_requestNo_key" ON "CreditRequest"("requestNo");

-- CreateIndex
CREATE INDEX "CreditRequest_sellerId_status_createdAt_idx" ON "CreditRequest"("sellerId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "CreditRequest_status_createdAt_idx" ON "CreditRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CreditRequest_customerId_idx" ON "CreditRequest"("customerId");

-- CreateIndex
CREATE INDEX "CreditRequest_phone_idx" ON "CreditRequest"("phone");

-- CreateIndex
CREATE INDEX "CreditRequestItem_requestId_idx" ON "CreditRequestItem"("requestId");

-- CreateIndex
CREATE INDEX "CreditContact_requestId_idx" ON "CreditContact"("requestId");

-- CreateIndex
CREATE INDEX "CreditRequestEvent_requestId_createdAt_idx" ON "CreditRequestEvent"("requestId", "createdAt");

-- CreateIndex
CREATE INDEX "Product_finalPriceQepik_idx" ON "Product"("finalPriceQepik");

-- CreateIndex
CREATE INDEX "Customer_sellerId_idx" ON "Customer"("sellerId");

-- AddForeignKey
ALTER TABLE "SellerVisit" ADD CONSTRAINT "SellerVisit_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditRequest" ADD CONSTRAINT "CreditRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditRequest" ADD CONSTRAINT "CreditRequest_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "Seller"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditRequestItem" ADD CONSTRAINT "CreditRequestItem_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "CreditRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditRequestItem" ADD CONSTRAINT "CreditRequestItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditContact" ADD CONSTRAINT "CreditContact_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "CreditRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditRequestEvent" ADD CONSTRAINT "CreditRequestEvent_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "CreditRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

