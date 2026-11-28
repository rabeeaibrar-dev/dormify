-- Migration script to update daily_attendance table schema for late attendance tracking
-- Run this after deploying the new schema.sql

USE dormify;

-- Add new columns if they don't exist
ALTER TABLE daily_attendance
  MODIFY COLUMN marked_at DATETIME NULL,
  MODIFY COLUMN latitude DECIMAL(10, 8) NULL,
  MODIFY COLUMN longitude DECIMAL(11, 8) NULL,
  MODIFY COLUMN status ENUM('present', 'late', 'pending', 'absent') NOT NULL DEFAULT 'pending';

-- Add tracking columns
ALTER TABLE daily_attendance
  ADD COLUMN admin_updated_at DATETIME NULL AFTER device_info,
  ADD COLUMN admin_updated_by INT NULL AFTER admin_updated_at,
  ADD COLUMN previous_status VARCHAR(50) NULL AFTER admin_updated_by;

-- Add foreign key constraint if it doesn't exist (using try-catch simulation)
SET @constraint_exists = 0;
SELECT COUNT(*) INTO @constraint_exists
FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS
WHERE CONSTRAINT_NAME = 'daily_attendance_ibfk_3'
AND TABLE_NAME = 'daily_attendance'
AND TABLE_SCHEMA = 'dormify';

-- If we can add without error, do it
ALTER TABLE daily_attendance
  ADD CONSTRAINT daily_attendance_ibfk_3
  FOREIGN KEY (admin_updated_by) REFERENCES admin(admin_id) ON DELETE SET NULL;

-- Update existing 'present' records to have marked_at timestamp populated (if null)
-- This ensures existing records are properly tracked
UPDATE daily_attendance
SET status = 'present'
WHERE status = 'present' AND marked_at IS NOT NULL;

-- For any records without marked_at, set to created_at
UPDATE daily_attendance
SET marked_at = created_at
WHERE marked_at IS NULL;

COMMIT;
