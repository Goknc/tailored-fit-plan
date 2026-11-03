-- AlterTable
ALTER TABLE "Program" ADD COLUMN     "dietExplanation" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "MenuDay" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "menuIndex" INTEGER NOT NULL,

    CONSTRAINT "MenuDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MenuItem" (
    "id" TEXT NOT NULL,
    "menuDayId" TEXT NOT NULL,
    "meal" "Meal" NOT NULL,
    "foodId" TEXT NOT NULL,
    "servings" DECIMAL(3,1) NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "MenuItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MenuDay_programId_menuIndex_key" ON "MenuDay"("programId", "menuIndex");

-- AddForeignKey
ALTER TABLE "MenuDay" ADD CONSTRAINT "MenuDay_programId_fkey" FOREIGN KEY ("programId") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_menuDayId_fkey" FOREIGN KEY ("menuDayId") REFERENCES "MenuDay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuItem" ADD CONSTRAINT "MenuItem_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
