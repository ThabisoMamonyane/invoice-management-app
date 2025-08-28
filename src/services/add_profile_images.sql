-- Add profile images fields to profiles table
-- Run this script in your Supabase SQL Editor

-- Add avatar_url column to profiles table (if not exists)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Add company_logo_url column to profiles table (if not exists)  
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS company_logo_url TEXT;

-- Verify the changes
SELECT id, first_name, last_name, business_name, email, phone_number, address, vat_number, avatar_url, company_logo_url, country FROM profiles LIMIT 5; 