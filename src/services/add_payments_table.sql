-- Add payments tracking system to the database
-- Run this script in your Supabase SQL Editor

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_number TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add payment_date column to invoices if it doesn't exist
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_date DATE;

-- Update invoice status check constraint to include 'partially_paid'
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check;
ALTER TABLE invoices ADD CONSTRAINT invoices_status_check 
  CHECK (status IN ('draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled'));

-- Enable RLS on payments table
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for payments table
CREATE POLICY "Users can view their own payments" ON payments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own payments" ON payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own payments" ON payments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own payments" ON payments
  FOR DELETE USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);

-- Create a function to automatically update invoice paid_amount when payments are added/updated/deleted
CREATE OR REPLACE FUNCTION update_invoice_paid_amount()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the paid_amount for the affected invoice
  UPDATE invoices 
  SET paid_amount = COALESCE(
    (SELECT SUM(amount) FROM payments WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id)), 
    0
  ),
  updated_at = NOW()
  WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update invoice paid_amount
DROP TRIGGER IF EXISTS trigger_update_invoice_paid_amount_insert ON payments;
DROP TRIGGER IF EXISTS trigger_update_invoice_paid_amount_update ON payments;
DROP TRIGGER IF EXISTS trigger_update_invoice_paid_amount_delete ON payments;

CREATE TRIGGER trigger_update_invoice_paid_amount_insert
  AFTER INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION update_invoice_paid_amount();

CREATE TRIGGER trigger_update_invoice_paid_amount_update
  AFTER UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_invoice_paid_amount();

CREATE TRIGGER trigger_update_invoice_paid_amount_delete
  AFTER DELETE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_invoice_paid_amount();

-- Verify the new structure
SELECT 
    table_name,
    column_name, 
    data_type, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_name = 'payments' 
ORDER BY ordinal_position;

-- Show updated invoice status constraint
SELECT 
    constraint_name,
    check_clause
FROM information_schema.check_constraints 
WHERE constraint_name = 'invoices_status_check'; 