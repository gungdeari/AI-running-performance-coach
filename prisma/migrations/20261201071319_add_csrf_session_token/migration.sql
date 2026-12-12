/*
  Warnings:

  - Added the required column `crsfTokenHash` to the `AuthSession` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AuthSession" ADD COLUMN     "crsfTokenHash" CHAR(64) NOT NULL;
