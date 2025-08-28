-- Add expenses and expense categories tables
-- Run this script in your Supabase SQL Editor

-- Create expense categories table
CREATE TABLE expense_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#4CAF50',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create expenses table
CREATE TABLE expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  category_id UUID REFERENCES expense_categories(id) ON DELETE SET NULL,
  expense_number TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  expense_date DATE DEFAULT CURRENT_DATE,
  payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'bank_transfer', 'check', 'other')),
  reference_number TEXT,
  receipt_url TEXT,
  is_recurring BOOLEAN DEFAULT FALSE,
  recurring_frequency TEXT CHECK (recurring_frequency IN ('weekly', 'monthly', 'quarterly', 'yearly')),
  tax_deductible BOOLEAN DEFAULT TRUE,
  status TEXT DEFAULT 'paid' CHECK (status IN ('pending', 'paid', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default expense categories
INSERT INTO expense_categories (user_id, name, description, color) 
SELECT 
  p.id as user_id,
  category_name,
  category_description,
  category_color
FROM profiles p
CROSS JOIN (
  VALUES 
    ('Office Supplies', 'Stationery, printer ink, paper, etc.', '#2196F3'),
    ('Travel & Transport', 'Business travel, fuel, parking, etc.', '#FF9800'),
    ('Marketing & Advertising', 'Online ads, printing, promotional materials', '#E91E63'),
    ('Professional Services', 'Legal, accounting, consulting fees', '#9C27B0'),
    ('Utilities', 'Internet, phone, electricity, water', '#607D8B'),
    ('Equipment & Software', 'Computers, software licenses, tools', '#795548'),
    ('Rent & Facilities', 'Office rent, storage, maintenance', '#FF5722'),
    ('Insurance', 'Business insurance, liability coverage', '#009688'),
    ('Training & Education', 'Courses, workshops, certifications', '#8BC34A'),
    ('Meals & Entertainment', 'Business meals, client entertainment', '#FFC107')
) AS categories(category_name, category_description, category_color);

-- Enable Row Level Security (RLS)
ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for expense_categories
CREATE POLICY "Users can view their own expense categories" ON expense_categories
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own expense categories" ON expense_categories
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own expense categories" ON expense_categories
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own expense categories" ON expense_categories
  FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for expenses
CREATE POLICY "Users can view their own expenses" ON expenses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own expenses" ON expenses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own expenses" ON expenses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own expenses" ON expenses
  FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX idx_expenses_user_id ON expenses(user_id);
CREATE INDEX idx_expenses_date ON expenses(expense_date);
CREATE INDEX idx_expenses_category ON expenses(category_id);
CREATE INDEX idx_expenses_supplier ON expenses(supplier_id);
CREATE INDEX idx_expense_categories_user_id ON expense_categories(user_id);

-- Verify the tables were created
SELECT 'expense_categories' as table_name, count(*) as default_categories FROM expense_categories
UNION ALL
SELECT 'expenses' as table_name, count(*) as total_expenses FROM expenses; 