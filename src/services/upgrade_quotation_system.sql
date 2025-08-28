-- Upgrade Quotation System Database Schema
-- Enhanced quotation structure with line items, discounts, VAT, etc.

-- First, let's update the quotations table to include more fields
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'none' CHECK (discount_type IN ('none', 'percentage', 'amount'));
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_value DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS vat_rate DECIMAL(5,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS vat_amount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS subtotal_before_discount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE quotations ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;

-- Update the quotation_items table to be more comprehensive
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_name TEXT;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_sku TEXT;
ALTER TABLE quotation_items ADD COLUMN IF NOT EXISTS item_unit TEXT DEFAULT 'Each';

-- Add some indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quotations_customer_id ON quotations(customer_id);
CREATE INDEX IF NOT EXISTS idx_quotations_status ON quotations(status);
CREATE INDEX IF NOT EXISTS idx_quotations_created_at ON quotations(created_at);
CREATE INDEX IF NOT EXISTS idx_quotation_items_quotation_id ON quotation_items(quotation_id);

-- Update existing quotations to have proper structure
UPDATE quotations SET 
    subtotal_before_discount = subtotal,
    discount_type = 'none',
    discount_value = 0,
    discount_amount = 0,
    vat_rate = 0,
    vat_amount = 0
WHERE subtotal_before_discount IS NULL;

-- Verify the updated structure
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'quotations' 
ORDER BY ordinal_position;

SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'quotation_items' 
ORDER BY ordinal_position; 