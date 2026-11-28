BEGIN;

-- CreateTable
CREATE TABLE "FamilyAccessCode" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilyAccessCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyAccessProfile" (
    "id" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "phone" TEXT NOT NULL,

    CONSTRAINT "FamilyAccessProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FamilyAccessCode_weddingId_key" ON "FamilyAccessCode"("weddingId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyAccessCode_codeHash_key" ON "FamilyAccessCode"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyAccessProfile_userId_key" ON "FamilyAccessProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyAccessProfile_codeId_phone_key" ON "FamilyAccessProfile"("codeId", "phone");

-- AddForeignKey
ALTER TABLE "FamilyAccessCode" ADD CONSTRAINT "FamilyAccessCode_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyAccessProfile" ADD CONSTRAINT "FamilyAccessProfile_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "FamilyAccessCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyAccessProfile" ADD CONSTRAINT "FamilyAccessProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT;
