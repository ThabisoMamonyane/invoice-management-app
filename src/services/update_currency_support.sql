-- Add currency support to the profiles table

-- Add currency column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD';

-- Update existing users to have USD as default currency
UPDATE profiles SET currency = 'USD' WHERE currency IS NULL;

-- Verify the change
SELECT id, first_name, last_name, business_name, currency FROM profiles; 