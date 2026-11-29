BEGIN;

CREATE TYPE "ExpenseFamily" AS ENUM ('PARTNER_ONE', 'PARTNER_TWO');

ALTER TABLE "Expense"
  ADD COLUMN "payingFamily" "ExpenseFamily",
  ADD COLUMN "splitBetweenFamilies" BOOLEAN NOT NULL DEFAULT false;

COMMIT;
