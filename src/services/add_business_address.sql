-- Add business address field to profiles table
-- Run this script in your Supabase SQL Editor

-- Add address column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address TEXT;

-- Verify the change
SELECT id, first_name, last_name, business_name, email, phone_number, address, country FROM profiles LIMIT 5; 