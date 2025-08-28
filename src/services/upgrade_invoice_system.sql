-- Upgrade Invoice System Database Schema
-- Enhanced invoice structure with line items, discounts, VAT, etc.

-- First, let's update the invoices table to include more fields
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount_type TEXT DEFAULT 'none' CHECK (discount_type IN ('none', 'percentage', 'amount'));
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount_value DECIMAL(10,2) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS vat_rate DECIMAL(5,2) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS vat_amount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS subtotal_before_discount DECIMAL(10,2) DEFAULT 0;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2) DEFAULT 0;

-- Update the invoice_items table to be more comprehensive
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS item_name TEXT;
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS item_sku TEXT;
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS item_unit TEXT DEFAULT 'Each';

-- Add some indexes for better performance
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);

-- Update existing invoices to have proper structure
UPDATE invoices SET 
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
WHERE table_name = 'invoices' 
ORDER BY ordinal_position;

SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'invoice_items' 
ORDER BY ordinal_position; 