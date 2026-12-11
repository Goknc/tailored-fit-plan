-- CreateEnum
CREATE TYPE "PortionStyle" AS ENUM ('VARIED', 'LARGE');

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "portionStyle" "PortionStyle" NOT NULL DEFAULT 'VARIED';

-- AlterTable
ALTER TABLE "Program" ADD COLUMN     "daysPerWeek" INTEGER;
