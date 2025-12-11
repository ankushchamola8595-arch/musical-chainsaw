/*
  # User Preferences and Smart Scheduling Tables

  ## Overview
  Creates tables to store user task preferences, typical timings, and blocked time slots
  for intelligent timetable generation.

  ## Tables Created
  
  ### 1. `user_task_preferences`
  Stores learned patterns about when users typically do certain activities
  - `id` (uuid, primary key)
  - `task_name` (text) - Name/category of task (e.g., "exercise", "study")
  - `typical_time` (time) - When user usually does this task
  - `typical_duration` (integer) - Usual duration in minutes
  - `frequency_count` (integer) - How many times user has done this
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `blocked_time_slots`
  Stores time slots that user wants to keep free
  - `id` (uuid, primary key)
  - `day_of_week` (text) - monday, tuesday, etc. or "daily" for all days
  - `start_time` (time)
  - `end_time` (time)
  - `reason` (text, optional) - Why this slot is blocked
  - `created_at` (timestamptz)

  ### 3. `generated_timetables`
  Stores AI-generated timetables for users
  - `id` (uuid, primary key)
  - `timetable_data` (jsonb) - Full timetable structure
  - `created_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - All tables are open for now (can be restricted with auth later)
*/

-- Create user_task_preferences table
CREATE TABLE IF NOT EXISTS user_task_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_name text NOT NULL,
  typical_time time NOT NULL,
  typical_duration integer NOT NULL DEFAULT 60,
  frequency_count integer DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create blocked_time_slots table
CREATE TABLE IF NOT EXISTS blocked_time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_of_week text NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  reason text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

-- Create generated_timetables table
CREATE TABLE IF NOT EXISTS generated_timetables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timetable_data jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE user_task_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocked_time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_timetables ENABLE ROW LEVEL SECURITY;

-- Create policies (open access for now - can be restricted with auth)
CREATE POLICY "Allow all operations on task preferences"
  ON user_task_preferences
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on blocked slots"
  ON blocked_time_slots
  FOR ALL
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all operations on timetables"
  ON generated_timetables
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_task_preferences_name ON user_task_preferences(task_name);
CREATE INDEX IF NOT EXISTS idx_blocked_slots_day ON blocked_time_slots(day_of_week);
