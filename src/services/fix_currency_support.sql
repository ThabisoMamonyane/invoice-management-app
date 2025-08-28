-- Fix currency support for existing users
-- Run this script in your Supabase SQL Editor

-- 1. Add currency column if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD';

-- 2. Update all existing profiles to have USD as default currency if null
UPDATE profiles SET currency = 'USD' WHERE currency IS NULL OR currency = '';

-- 3. Create profiles for any auth users that don't have them yet
INSERT INTO profiles (id, email, currency, first_name, last_name, business_name, phone_number, country)
SELECT 
    au.id,
    au.email,
    'USD' as currency,
    COALESCE(au.raw_user_meta_data->>'first_name', '') as first_name,
    COALESCE(au.raw_user_meta_data->>'last_name', '') as last_name,
    COALESCE(au.raw_user_meta_data->>'business_name', '') as business_name,
    COALESCE(au.raw_user_meta_data->>'phone_number', '') as phone_number,
    COALESCE(au.raw_user_meta_data->>'country', '') as country
FROM auth.users au
WHERE au.id NOT IN (SELECT id FROM profiles)
AND au.email_confirmed_at IS NOT NULL;

-- 4. Verify the changes
SELECT 
    id, 
    email, 
    currency, 
    first_name, 
    last_name,
    business_name
FROM profiles 
ORDER BY created_at DESC 
LIMIT 10; 