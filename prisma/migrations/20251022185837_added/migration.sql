/*
  Warnings:

  - A unique constraint covering the columns `[date,startTime]` on the table `Availability` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Availability_date_startTime_key" ON "public"."Availability"("date", "startTime");
