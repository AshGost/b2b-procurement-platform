-- CreateEnum
CREATE TYPE "InspectionStatus" AS ENUM ('PENDING', 'COMPLETED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "DefectType" AS ENUM ('UNIT', 'WEIGHT', 'LENGTH');

-- CreateEnum
CREATE TYPE "DisputeSector" AS ENUM ('CONSTRUCTION', 'TEXTILES', 'FURNITURE', 'METALS');

-- CreateEnum
CREATE TYPE "DisputeStatus" AS ENUM ('OPEN', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SettlementStatus" AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('RFQ_RECEIVED', 'QUOTE_RECEIVED', 'QUOTE_ACCEPTED', 'QUOTE_REJECTED', 'ORDER_PLACED', 'ORDER_STATUS_CHANGED', 'PAYMENT_RECEIVED', 'SHIPMENT_UPDATE', 'DISPUTE_RAISED', 'DISPUTE_RESOLVED', 'MESSAGE_RECEIVED');

-- CreateTable
CREATE TABLE "inspections" (
    "inspection_id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "inspector_notes" TEXT,
    "status" "InspectionStatus" NOT NULL DEFAULT 'PENDING',
    "inspected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inspections_pkey" PRIMARY KEY ("inspection_id")
);

-- CreateTable
CREATE TABLE "inspection_items" (
    "inspection_item_id" SERIAL NOT NULL,
    "inspection_id" INTEGER NOT NULL,
    "order_item_id" INTEGER NOT NULL,
    "ordered_qty" DECIMAL(10,2) NOT NULL,
    "received_qty" DECIMAL(10,2) NOT NULL,
    "defective_qty" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "defect_type" "DefectType",
    "defect_description" TEXT,
    "is_defective" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "inspection_items_pkey" PRIMARY KEY ("inspection_item_id")
);

-- CreateTable
CREATE TABLE "disputes" (
    "dispute_id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "inspection_id" INTEGER NOT NULL,
    "sector" "DisputeSector" NOT NULL,
    "total_deduction" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "status" "DisputeStatus" NOT NULL DEFAULT 'OPEN',
    "raised_by" INTEGER NOT NULL,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "disputes_pkey" PRIMARY KEY ("dispute_id")
);

-- CreateTable
CREATE TABLE "dispute_items" (
    "dispute_item_id" SERIAL NOT NULL,
    "dispute_id" INTEGER NOT NULL,
    "order_item_id" INTEGER NOT NULL,
    "defect_type" "DefectType" NOT NULL,
    "ordered_qty" DECIMAL(10,2) NOT NULL,
    "received_qty" DECIMAL(10,2) NOT NULL,
    "defective_qty" DECIMAL(10,2) NOT NULL,
    "unit_price" DECIMAL(10,2) NOT NULL,
    "deduction_amount" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "dispute_items_pkey" PRIMARY KEY ("dispute_item_id")
);

-- CreateTable
CREATE TABLE "settlements" (
    "settlement_id" SERIAL NOT NULL,
    "dispute_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "original_amount" DECIMAL(10,2) NOT NULL,
    "deduction_amount" DECIMAL(10,2) NOT NULL,
    "final_amount" DECIMAL(10,2) NOT NULL,
    "status" "SettlementStatus" NOT NULL DEFAULT 'PENDING',
    "settled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settlements_pkey" PRIMARY KEY ("settlement_id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "notification_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "related_entity_type" TEXT,
    "related_entity_id" INTEGER,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("notification_id")
);

-- CreateIndex
CREATE INDEX "inspections_order_id_idx" ON "inspections"("order_id");

-- CreateIndex
CREATE INDEX "inspection_items_inspection_id_idx" ON "inspection_items"("inspection_id");

-- CreateIndex
CREATE INDEX "disputes_order_id_idx" ON "disputes"("order_id");

-- CreateIndex
CREATE INDEX "disputes_raised_by_idx" ON "disputes"("raised_by");

-- CreateIndex
CREATE INDEX "dispute_items_dispute_id_idx" ON "dispute_items"("dispute_id");

-- CreateIndex
CREATE UNIQUE INDEX "settlements_dispute_id_key" ON "settlements"("dispute_id");

-- CreateIndex
CREATE INDEX "settlements_order_id_idx" ON "settlements"("order_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_is_read_idx" ON "notifications"("is_read");

-- AddForeignKey
ALTER TABLE "inspections" ADD CONSTRAINT "inspections_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_items" ADD CONSTRAINT "inspection_items_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "inspections"("inspection_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inspection_items" ADD CONSTRAINT "inspection_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("order_item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_inspection_id_fkey" FOREIGN KEY ("inspection_id") REFERENCES "inspections"("inspection_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_raised_by_fkey" FOREIGN KEY ("raised_by") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispute_items" ADD CONSTRAINT "dispute_items_dispute_id_fkey" FOREIGN KEY ("dispute_id") REFERENCES "disputes"("dispute_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispute_items" ADD CONSTRAINT "dispute_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("order_item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_dispute_id_fkey" FOREIGN KEY ("dispute_id") REFERENCES "disputes"("dispute_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
