/*
  # Update Blocked Time Slots Schema

  ## Overview
  Updates the blocked_time_slots table to distinguish between:
  - Permanent blocks (per slot) - applies to all days forever
  - Daily-only blocks - applies to specific day only

  ## Changes
  
  1. Drop and recreate `blocked_time_slots` table with new structure:
     - `is_permanent` (boolean) - If true, blocks this slot forever (per slot)
     - If false, blocks only for the specific day mentioned

  ## Examples
  - "per 7pm to 8pm" → is_permanent = true, blocks 7-8pm every day
  - "Monday 9am to 11am" → is_permanent = false, blocks only on Mondays
*/

-- Drop existing table
DROP TABLE IF EXISTS blocked_time_slots CASCADE;

-- Recreate with new schema
CREATE TABLE blocked_time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week text NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_permanent boolean DEFAULT false,
  reason text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE blocked_time_slots ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Allow all operations on blocked slots"
  ON blocked_time_slots
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create index
CREATE INDEX IF NOT EXISTS idx_blocked_slots_day ON blocked_time_slots(day_of_week);
CREATE INDEX IF NOT EXISTS idx_blocked_slots_permanent ON blocked_time_slots(is_permanent);
