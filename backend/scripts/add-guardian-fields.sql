-- Add guardian information columns to students table
-- Run this migration to enable guardian name and address storage

ALTER TABLE students ADD COLUMN guardian_name VARCHAR(255) NULL AFTER roll_no;
ALTER TABLE students ADD COLUMN guardian_address TEXT NULL AFTER guardian_name;

-- Verify migration
-- SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE FROM INFORMATION_SCHEMA.COLUMNS 
-- WHERE TABLE_NAME = 'students' AND COLUMN_NAME IN ('guardian_name', 'guardian_address');
