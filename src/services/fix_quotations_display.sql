-- Fix Quotations Display Issues
-- This script ensures the quotations table has all required fields and proper relationships

-- First, let's check the current structure
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'quotations' 
ORDER BY ordinal_position;

-- Ensure the quotations table has all the required fields
-- (These should already exist from the original schema, but let's make sure)

-- Add missing columns if they don't exist
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid() PRIMARY KEY;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users ON DELETE CASCADE;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE CASCADE;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS quote_number TEXT UNIQUE NOT NULL;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired'));
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS issue_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS expiry_date DATE;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS subtotal DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS total_amount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add advanced quotation fields
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'none' CHECK (discount_type IN ('none', 'percentage', 'amount'));
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_value DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS vat_rate DECIMAL(5,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS vat_amount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS subtotal_before_discount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;

-- Ensure quotation_items table exists and has proper structure
CREATE TABLE IF NOT EXISTS quotation_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  quotation_id UUID REFERENCES quotations(id) ON DELETE CASCADE,
  item_id UUID REFERENCES items(id),
  description TEXT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add advanced quotation_items fields
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_name TEXT;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_sku TEXT;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_unit TEXT DEFAULT 'Each';

-- Enable Row Level Security if not already enabled
ALTER TABLE quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotation_items ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for quotations if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotations' AND policyname = 'Users can view their own quotations') THEN
        CREATE POLICY "Users can view their own quotations" ON quotations
            FOR SELECT USING (auth.uid() = user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotations' AND policyname = 'Users can insert their own quotations') THEN
        CREATE POLICY "Users can insert their own quotations" ON quotations
            FOR INSERT WITH CHECK (auth.uid() = user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotations' AND policyname = 'Users can update their own quotations') THEN
        CREATE POLICY "Users can update their own quotations" ON quotations
            FOR UPDATE USING (auth.uid() = user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotations' AND policyname = 'Users can delete their own quotations') THEN
        CREATE POLICY "Users can delete their own quotations" ON quotations
            FOR DELETE USING (auth.uid() = user_id);
    END IF;
END $$;

-- Create RLS policies for quotation_items if they don't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotation_items' AND policyname = 'Users can view their own quotation items') THEN
        CREATE POLICY "Users can view their own quotation items" ON quotation_items
            FOR SELECT USING (auth.uid() = (SELECT user_id FROM quotations WHERE id = quotation_id));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotation_items' AND policyname = 'Users can insert their own quotation items') THEN
        CREATE POLICY "Users can insert their own quotation items" ON quotation_items
            FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM quotations WHERE id = quotation_id));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotation_items' AND policyname = 'Users can update their own quotation items') THEN
        CREATE POLICY "Users can update their own quotation items" ON quotation_items
            FOR UPDATE USING (auth.uid() = (SELECT user_id FROM quotations WHERE id = quotation_id));
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'quotation_items' AND policyname = 'Users can delete their own quotation items') THEN
        CREATE POLICY "Users can delete their own quotation items" ON quotation_items
            FOR DELETE USING (auth.uid() = (SELECT user_id FROM quotations WHERE id = quotation_id));
    END IF;
END $$;

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quotations_user_id ON quotations(user_id);
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status);
CREATE INDEX IF NOT EXISTS idx_quotations_created_at ON quotations(created_at);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON quotation_items(quotation_id);

-- Update existing quotations to have proper structure
UPDATE quotations SET 
    subtotal_before_discount = COALESCE(subtotal_before_discount, subtotal, 0),
    discount_type = COALESCE(discount_type, 'none'),
    discount_value = COALESCE(discount_value, 0),
    discount_amount = COALESCE(discount_amount, 0),
    vat_rate = COALESCE(vat_rate, 0),
    vat_amount = COALESCE(vat_amount, 0)
WHERE subtotal_before_discount IS NULL OR discount_type IS NULL;

-- Test the customer relationship
SELECT 
    q.id,
    q.quote_number,
    q.expiry_date,
    q.total_amount,
    q.status,
    c.name as customer_name,
    c.email as customer_email,
    c.company as customer_company
FROM quotations q
LEFT JOIN customers c ON q.customer_id = c.id
ORDER BY q.created_at DESC
LIMIT 5;

-- Verify the final structure
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'quotations' 
ORDER BY ordinal_position; 