-- Update the items table to add missing columns needed by the app

-- First, add the new columns
ALTER TABLE items ADD COLUMN IF NOT EXISTS cost DECIMAL(10,2);
ALTER TABLE items ADD COLUMN IF NOT EXISTS quantity DECIMAL(10,2) DEFAULT 0;
ALTER TABLE items ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'Each';
ALTER TABLE items ADD COLUMN IF NOT EXISTS min_stock DECIMAL(10,2);

-- Remove the UNIQUE constraint from sku (it was too restrictive)
ALTER TABLE items DROP CONSTRAINT IF EXISTS items_sku_key;

-- If you have existing data in the 'stock' column, migrate it to 'quantity'
-- (This assumes your table might have been created with the old schema)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'items' AND column_name = 'stock') THEN
        UPDATE items SET quantity = stock WHERE stock IS NOT NULL;
        ALTER TABLE items DROP COLUMN stock;
    END IF;
END $$;

-- Update all existing items to have a default unit if it's null
UPDATE items SET unit = 'Each' WHERE unit IS NULL;

-- Optional: Set default category for items that don't have one
UPDATE items SET category = 'Product' WHERE category IS NULL OR category = '';

-- Verify the updated structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'items' 
ORDER BY ordinal_position; 