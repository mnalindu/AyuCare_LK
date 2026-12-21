-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "QueueStatus" AS ENUM ('WAITING', 'CALLED', 'IN_CONSULTATION', 'COMPLETED', 'SKIPPED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EncounterStatus" AS ENUM ('OPEN', 'SIGNED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PrescriptionStatus" AS ENUM ('DRAFT', 'ISSUED', 'CANCELLED');

-- CreateTable
CREATE TABLE "doctor_schedules" (
    "id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "day_of_week" SMALLINT NOT NULL,
    "start_minute" SMALLINT NOT NULL,
    "end_minute" SMALLINT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "doctor_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "schedule_id" UUID,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
    "reason" VARCHAR(500),
    "created_by_id" UUID NOT NULL,
    "updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "queue_entries" (
    "id" UUID NOT NULL,
    "appointment_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "queue_date" DATE NOT NULL,
    "position" INTEGER NOT NULL,
    "status" "QueueStatus" NOT NULL DEFAULT 'WAITING',
    "checked_in_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "called_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "queue_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "queue_predictions" (
    "id" UUID NOT NULL,
    "queue_entry_id" UUID NOT NULL,
    "estimated_start_at" TIMESTAMPTZ(3),
    "estimated_wait_minutes" INTEGER NOT NULL,
    "generated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "queue_predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_encounters" (
    "id" UUID NOT NULL,
    "appointment_id" UUID NOT NULL,
    "queue_entry_id" UUID,
    "patient_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "status" "EncounterStatus" NOT NULL DEFAULT 'OPEN',
    "notes" TEXT,
    "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(3),
    "signed_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_encounters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultation_timings" (
    "id" UUID NOT NULL,
    "encounter_id" UUID NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "ended_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultation_timings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" UUID NOT NULL,
    "encounter_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "status" "PrescriptionStatus" NOT NULL DEFAULT 'DRAFT',
    "issued_at" TIMESTAMPTZ(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription_items" (
    "id" UUID NOT NULL,
    "prescription_id" UUID NOT NULL,
    "line_number" INTEGER NOT NULL,
    "medicine_name" VARCHAR(200) NOT NULL,
    "dose" VARCHAR(100) NOT NULL,
    "frequency" VARCHAR(100) NOT NULL,
    "duration_days" INTEGER,
    "quantity" INTEGER,
    "instructions" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prescription_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "doctor_schedules_doctor_id_day_of_week_is_active_idx" ON "doctor_schedules"("doctor_id", "day_of_week", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_schedules_id_doctor_id_key" ON "doctor_schedules"("id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "doctor_schedules_doctor_id_day_of_week_start_minute_key" ON "doctor_schedules"("doctor_id", "day_of_week", "start_minute");

-- CreateIndex
CREATE INDEX "appointments_doctor_id_starts_at_status_idx" ON "appointments"("doctor_id", "starts_at", "status");

-- CreateIndex
CREATE INDEX "appointments_patient_id_starts_at_idx" ON "appointments"("patient_id", "starts_at");

-- CreateIndex
CREATE INDEX "appointments_schedule_id_doctor_id_idx" ON "appointments"("schedule_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_id_patient_id_doctor_id_key" ON "appointments"("id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entries_appointment_id_key" ON "queue_entries"("appointment_id");

-- CreateIndex
CREATE INDEX "queue_entries_doctor_id_queue_date_status_idx" ON "queue_entries"("doctor_id", "queue_date", "status");

-- CreateIndex
CREATE INDEX "queue_entries_patient_id_queue_date_idx" ON "queue_entries"("patient_id", "queue_date");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entries_id_appointment_id_patient_id_doctor_id_key" ON "queue_entries"("id", "appointment_id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entries_appointment_id_patient_id_doctor_id_key" ON "queue_entries"("appointment_id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "queue_entries_doctor_id_queue_date_position_key" ON "queue_entries"("doctor_id", "queue_date", "position");

-- CreateIndex
CREATE UNIQUE INDEX "queue_predictions_queue_entry_id_key" ON "queue_predictions"("queue_entry_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_encounters_appointment_id_key" ON "clinical_encounters"("appointment_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_encounters_queue_entry_id_key" ON "clinical_encounters"("queue_entry_id");

-- CreateIndex
CREATE INDEX "clinical_encounters_doctor_id_started_at_idx" ON "clinical_encounters"("doctor_id", "started_at");

-- CreateIndex
CREATE INDEX "clinical_encounters_patient_id_started_at_idx" ON "clinical_encounters"("patient_id", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_encounters_id_patient_id_doctor_id_key" ON "clinical_encounters"("id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_encounters_appointment_id_patient_id_doctor_id_key" ON "clinical_encounters"("appointment_id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_encounters_queue_entry_id_appointment_id_patient_i_key" ON "clinical_encounters"("queue_entry_id", "appointment_id", "patient_id", "doctor_id");

-- CreateIndex
CREATE UNIQUE INDEX "consultation_timings_encounter_id_key" ON "consultation_timings"("encounter_id");

-- CreateIndex
CREATE INDEX "prescriptions_encounter_id_idx" ON "prescriptions"("encounter_id");

-- CreateIndex
CREATE INDEX "prescriptions_patient_id_created_at_idx" ON "prescriptions"("patient_id", "created_at");

-- CreateIndex
CREATE INDEX "prescriptions_doctor_id_created_at_idx" ON "prescriptions"("doctor_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "prescription_items_prescription_id_line_number_key" ON "prescription_items"("prescription_id", "line_number");

-- AddForeignKey
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_schedule_id_doctor_id_fkey" FOREIGN KEY ("schedule_id", "doctor_id") REFERENCES "doctor_schedules"("id", "doctor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "staff_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_appointment_id_patient_id_doctor_id_fkey" FOREIGN KEY ("appointment_id", "patient_id", "doctor_id") REFERENCES "appointments"("id", "patient_id", "doctor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "queue_predictions" ADD CONSTRAINT "queue_predictions_queue_entry_id_fkey" FOREIGN KEY ("queue_entry_id") REFERENCES "queue_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_appointment_id_patient_id_doctor_id_fkey" FOREIGN KEY ("appointment_id", "patient_id", "doctor_id") REFERENCES "appointments"("id", "patient_id", "doctor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_queue_entry_id_appointment_id_patient__fkey" FOREIGN KEY ("queue_entry_id", "appointment_id", "patient_id", "doctor_id") REFERENCES "queue_entries"("id", "appointment_id", "patient_id", "doctor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultation_timings" ADD CONSTRAINT "consultation_timings_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "clinical_encounters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_encounter_id_patient_id_doctor_id_fkey" FOREIGN KEY ("encounter_id", "patient_id", "doctor_id") REFERENCES "clinical_encounters"("id", "patient_id", "doctor_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_prescription_id_fkey" FOREIGN KEY ("prescription_id") REFERENCES "prescriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain invariants not expressible as Prisma field attributes.
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_day_check" CHECK ("day_of_week" BETWEEN 0 AND 6);
ALTER TABLE "doctor_schedules" ADD CONSTRAINT "doctor_schedules_minutes_check" CHECK ("start_minute" >= 0 AND "end_minute" <= 1440 AND "start_minute" < "end_minute");
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_interval_check" CHECK ("starts_at" < "ends_at");
ALTER TABLE "queue_entries" ADD CONSTRAINT "queue_entries_position_check" CHECK ("position" > 0);
ALTER TABLE "queue_predictions" ADD CONSTRAINT "queue_predictions_wait_check" CHECK ("estimated_wait_minutes" >= 0);
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_interval_check" CHECK ("ended_at" IS NULL OR "ended_at" >= "started_at");
ALTER TABLE "clinical_encounters" ADD CONSTRAINT "clinical_encounters_signed_check" CHECK (("status" = 'SIGNED') = ("signed_at" IS NOT NULL));
ALTER TABLE "consultation_timings" ADD CONSTRAINT "consultation_timings_interval_check" CHECK ("ended_at" IS NULL OR "ended_at" >= "started_at");
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_issued_check" CHECK (("status" = 'ISSUED') = ("issued_at" IS NOT NULL));
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_line_check" CHECK ("line_number" > 0);
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_name_check" CHECK (btrim("medicine_name") <> '' AND btrim("dose") <> '' AND btrim("frequency") <> '');
ALTER TABLE "prescription_items" ADD CONSTRAINT "prescription_items_numbers_check" CHECK (("duration_days" IS NULL OR "duration_days" > 0) AND ("quantity" IS NULL OR "quantity" > 0));
