-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "limitations" TEXT[] DEFAULT ARRAY[]::TEXT[];
