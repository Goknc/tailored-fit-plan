-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "measurementSkippedOn" DATE,
ADD COLUMN     "trackMeasurements" BOOLEAN NOT NULL DEFAULT false;
