-- Needed for the GiST exclusion constraint below.
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Structural overbooking guard: no two active bookings for the same barber
-- may have overlapping time ranges. This is the authoritative check —
-- application code only pre-validates for UX.
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "barber_id" WITH =,
    tstzrange("scheduled_at", "ends_at") WITH &&
  ) WHERE ("status" IN ('waiting', 'in_progress'));

-- Queue position recompute trigger: keeps "queue_position" as a dense rank
-- (by scheduled_at) over each barber's active bookings for a given day, and
-- clears it once a booking leaves the active queue.
CREATE OR REPLACE FUNCTION public.recompute_queue_positions()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
DECLARE
  affected_barber TEXT;
  affected_day DATE;
BEGIN
  affected_barber := COALESCE(NEW."barber_id", OLD."barber_id");
  affected_day := (COALESCE(NEW."scheduled_at", OLD."scheduled_at")) AT TIME ZONE 'utc';

  WITH ranked AS (
    SELECT "id", ROW_NUMBER() OVER (ORDER BY "scheduled_at") AS rn
    FROM "bookings"
    WHERE "barber_id" = affected_barber
      AND "status" IN ('waiting', 'in_progress')
      AND "scheduled_at"::date = affected_day
  )
  UPDATE "bookings" b
  SET "queue_position" = ranked.rn
  FROM ranked
  WHERE b."id" = ranked."id";

  -- Clear stale positions for bookings that dropped out of the active queue.
  UPDATE "bookings"
  SET "queue_position" = NULL
  WHERE "barber_id" = affected_barber
    AND "status" NOT IN ('waiting', 'in_progress')
    AND "queue_position" IS NOT NULL;

  RETURN NULL;
END;
$$;

CREATE TRIGGER "bookings_recompute_queue_positions"
  AFTER INSERT OR UPDATE OF "status", "scheduled_at" OR DELETE ON "bookings"
  FOR EACH ROW EXECUTE FUNCTION public.recompute_queue_positions();
