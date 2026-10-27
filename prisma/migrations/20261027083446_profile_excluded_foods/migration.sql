-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "excludedFoods" TEXT[] DEFAULT ARRAY[]::TEXT[];
