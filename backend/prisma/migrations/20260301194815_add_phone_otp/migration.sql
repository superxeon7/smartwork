-- AlterTable
ALTER TABLE "users" ADD COLUMN "otpCode" TEXT;
ALTER TABLE "users" ADD COLUMN "otpExpiry" DATETIME;
ALTER TABLE "users" ADD COLUMN "phone" TEXT;
