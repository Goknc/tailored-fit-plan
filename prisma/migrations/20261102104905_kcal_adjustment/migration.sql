-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "kcalAdjustment" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Program" ADD COLUMN     "adjustmentReviewedAt" TIMESTAMP(3),
ADD COLUMN     "kcalAdjustment" INTEGER NOT NULL DEFAULT 0;
