-- AlterTable
ALTER TABLE "consultation_timings" ADD COLUMN     "queue_entry_id" UUID,
ALTER COLUMN "encounter_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "queue_entries" ADD COLUMN     "cancelled_at" TIMESTAMPTZ(3),
ADD COLUMN     "completed_at" TIMESTAMPTZ(3),
ADD COLUMN     "consultation_started_at" TIMESTAMPTZ(3),
ADD COLUMN     "is_walk_in" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "queue_predictions" ADD COLUMN     "active_remaining_minutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "baseline_minutes" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "basis" VARCHAR(20) NOT NULL DEFAULT 'fallback',
ADD COLUMN     "sample_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "waiting_ahead" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "consultation_timings_queue_entry_id_key" ON "consultation_timings"("queue_entry_id");

-- AddForeignKey
ALTER TABLE "consultation_timings" ADD CONSTRAINT "consultation_timings_queue_entry_id_fkey" FOREIGN KEY ("queue_entry_id") REFERENCES "queue_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve a parent reference whether a timing originates in queue or clinical care.
ALTER TABLE "consultation_timings" ADD CONSTRAINT "consultation_timings_parent_check" CHECK ("encounter_id" IS NOT NULL OR "queue_entry_id" IS NOT NULL);
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_timing_order_check" CHECK ("completed_at" IS NULL OR ("consultation_started_at" IS NOT NULL AND "completed_at" >= "consultation_started_at"));
ALTER TABLE "queue_predictions" ADD CONSTRAINT "queue_predictions_explanation_check" CHECK ("waiting_ahead" >= 0 AND "baseline_minutes" > 0 AND "active_remaining_minutes" >= 0 AND "sample_count" >= 0 AND "basis" IN ('fallback', 'doctor_median'));
