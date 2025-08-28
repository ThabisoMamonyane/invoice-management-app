-- Add VAT registration number field to profiles table
-- Run this script in your Supabase SQL Editor

-- Add vat_number column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS vat_number TEXT;

-- Verify the change
SELECT id, first_name, last_name, business_name, email, phone_number, vat_number, country FROM profiles LIMIT 5; 