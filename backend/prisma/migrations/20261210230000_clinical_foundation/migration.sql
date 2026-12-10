-- AlterTable
ALTER TABLE "clinical_encounters" ADD COLUMN     "complaints" TEXT,
ADD COLUMN     "diagnosis" TEXT,
ADD COLUMN     "findings" TEXT,
ADD COLUMN     "observations" JSONB,
ADD COLUMN     "vital_signs" JSONB;

-- AlterTable
ALTER TABLE "prescription_items" ADD COLUMN     "route" VARCHAR(100),
ADD COLUMN     "strength" VARCHAR(100);

-- AlterTable
ALTER TABLE "prescriptions" ADD COLUMN     "authored_by_id" UUID,
ADD COLUMN     "finalized_by_id" UUID;

-- CreateTable
CREATE TABLE "medical_histories" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "recorded_by_id" UUID NOT NULL,
    "summary" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medical_histories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "medical_histories_patient_id_created_at_idx" ON "medical_histories"("patient_id", "created_at");

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_authored_by_id_fkey" FOREIGN KEY ("authored_by_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_finalized_by_id_fkey" FOREIGN KEY ("finalized_by_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_histories" ADD CONSTRAINT "medical_histories_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_histories" ADD CONSTRAINT "medical_histories_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
