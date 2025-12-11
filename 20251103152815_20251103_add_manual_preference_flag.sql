/*
  # Add manual preference flag to task preferences

  1. Changes
    - Add `is_manual_preference` column to `user_task_preferences` table
    - Allows tracking which preferences were set manually vs learned from generation
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_task_preferences' AND column_name = 'is_manual_preference'
  ) THEN
    ALTER TABLE user_task_preferences ADD COLUMN is_manual_preference boolean DEFAULT false;
  END IF;
END $$;