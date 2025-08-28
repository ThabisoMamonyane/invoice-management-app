-- Add business address and VAT registration number fields to profiles table
-- Run this script in your Supabase SQL Editor

-- Add address column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address TEXT;

-- Add vat_number column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS vat_number TEXT;

-- Verify the changes
SELECT id, first_name, last_name, business_name, email, phone_number, address, vat_number, country FROM profiles LIMIT 5; 