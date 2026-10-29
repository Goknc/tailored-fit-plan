-- CreateEnum
CREATE TYPE "FoodCategory" AS ENUM ('BREAKFAST', 'BREAD', 'SOUP', 'MEAT', 'FISH', 'VEGETABLE', 'SALAD', 'LEGUME', 'GRAIN', 'PASTRY', 'DESSERT', 'DRINK', 'DAIRY', 'SNACK', 'FRUIT', 'BASIC');

-- CreateEnum
CREATE TYPE "ServingUnit" AS ENUM ('PLATE', 'BOWL', 'PIECE', 'SLICE', 'PORTION', 'GLASS', 'TEA_GLASS', 'CUP_SMALL', 'TABLESPOON', 'TEASPOON', 'HANDFUL', 'CAN', 'SCOOP');

-- CreateEnum
CREATE TYPE "FoodTag" AS ENUM ('MEAT', 'FISH', 'DAIRY', 'EGG', 'GLUTEN', 'HIGH_FODMAP', 'HONEY');

-- CreateEnum
CREATE TYPE "FoodSource" AS ENUM ('ESTIMATE', 'USDA');

-- CreateTable
CREATE TABLE "Food" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "nameTr" TEXT NOT NULL,
    "category" "FoodCategory" NOT NULL,
    "servingUnit" "ServingUnit" NOT NULL,
    "servingGrams" INTEGER NOT NULL,
    "kcal" INTEGER NOT NULL,
    "proteinG" DOUBLE PRECISION NOT NULL,
    "carbG" DOUBLE PRECISION NOT NULL,
    "fatG" DOUBLE PRECISION NOT NULL,
    "tags" "FoodTag"[],
    "source" "FoodSource" NOT NULL DEFAULT 'ESTIMATE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Food_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Food_key_key" ON "Food"("key");

-- CreateIndex
CREATE INDEX "Food_category_idx" ON "Food"("category");
