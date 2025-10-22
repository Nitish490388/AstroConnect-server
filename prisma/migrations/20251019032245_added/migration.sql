/*
  Warnings:

  - You are about to drop the column `appointmentId` on the `ChatMessage` table. All the data in the column will be lost.
  - You are about to drop the column `attachmentUrl` on the `ChatMessage` table. All the data in the column will be lost.
  - You are about to drop the column `message` on the `ChatMessage` table. All the data in the column will be lost.
  - Added the required column `content` to the `ChatMessage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `roomId` to the `ChatMessage` table without a default value. This is not possible if the table is not empty.
  - Added the required column `senderRole` to the `ChatMessage` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."ChatMessage" DROP CONSTRAINT "ChatMessage_appointmentId_fkey";

-- AlterTable
ALTER TABLE "public"."ChatMessage" DROP COLUMN "appointmentId",
DROP COLUMN "attachmentUrl",
DROP COLUMN "message",
ADD COLUMN     "content" TEXT NOT NULL,
ADD COLUMN     "roomId" INTEGER NOT NULL,
ADD COLUMN     "senderRole" "public"."Role" NOT NULL;

-- CreateTable
CREATE TABLE "public"."ChatRoom" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "astrologerId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChatRoom_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChatRoom_userId_astrologerId_key" ON "public"."ChatRoom"("userId", "astrologerId");

-- AddForeignKey
ALTER TABLE "public"."ChatRoom" ADD CONSTRAINT "ChatRoom_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ChatRoom" ADD CONSTRAINT "ChatRoom_astrologerId_fkey" FOREIGN KEY ("astrologerId") REFERENCES "public"."Astrologer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ChatMessage" ADD CONSTRAINT "ChatMessage_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "public"."ChatRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
