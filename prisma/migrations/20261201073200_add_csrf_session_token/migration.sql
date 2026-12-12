/*
  Warnings:

  - You are about to drop the column `crsfTokenHash` on the `AuthSession` table. All the data in the column will be lost.
  - Added the required column `csrfTokenHash` to the `AuthSession` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AuthSession" DROP COLUMN "crsfTokenHash",
ADD COLUMN     "csrfTokenHash" CHAR(64) NOT NULL;
