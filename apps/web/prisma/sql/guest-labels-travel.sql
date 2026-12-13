-- Guest relationship label (Family / Friends), travel plans and hotel stay.
-- Additive only: every column is nullable except needsPickup (defaults to false), so the
-- currently deployed build keeps working before and after this runs. Safe to re-run.
BEGIN;
ALTER TABLE "Guest"
ADD COLUMN IF NOT EXISTS "relationship" TEXT,
ADD COLUMN IF NOT EXISTS "arrivalDate" TEXT,
ADD COLUMN IF NOT EXISTS "arrivalTime" TEXT,
ADD COLUMN IF NOT EXISTS "arrivalMode" TEXT,
ADD COLUMN IF NOT EXISTS "arrivalDetails" TEXT,
ADD COLUMN IF NOT EXISTS "departureDate" TEXT,
ADD COLUMN IF NOT EXISTS "departureTime" TEXT,
ADD COLUMN IF NOT EXISTS "departureMode" TEXT,
ADD COLUMN IF NOT EXISTS "departureDetails" TEXT,
ADD COLUMN IF NOT EXISTS "needsPickup" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "hotelName" TEXT,
ADD COLUMN IF NOT EXISTS "roomNumber" TEXT,
ADD COLUMN IF NOT EXISTS "hotelCheckIn" TEXT,
ADD COLUMN IF NOT EXISTS "hotelCheckOut" TEXT,
ADD COLUMN IF NOT EXISTS "roomSharedWith" TEXT;
COMMIT;
