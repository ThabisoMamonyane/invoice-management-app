import { supabase } from '../config/supabase';

// Customers Service
export const customersService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(customerData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('customers')
        .insert([{ ...customerData, user_id: user.id }])
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async update(id, customerData) {
    try {
      const { data, error } = await supabase
        .from('customers')
        .update(customerData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Suppliers Service
export const suppliersService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(supplierData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('suppliers')
        .insert([{ ...supplierData, user_id: user.id }])
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async update(id, supplierData) {
    try {
      const { data, error } = await supabase
        .from('suppliers')
        .update(supplierData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Items Service
export const itemsService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('items')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(itemData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('items')
        .insert([{ ...itemData, user_id: user.id }])
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async update(id, itemData) {
    try {
      const { data, error } = await supabase
        .from('items')
        .update(itemData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('items')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Invoices Service
export const invoicesService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select(`
          *,
          customers (name, email, phone, company, address),
          invoice_items (*)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(invoiceData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Generate invoice number
      const invoiceNumber = `INV-${Date.now()}`;
      
      // Separate invoice items from invoice data
      const { invoice_items, ...invoiceMainData } = invoiceData;
      
      // Create the invoice first
      const { data, error } = await supabase
        .from('invoices')
        .insert([{ 
          ...invoiceMainData, 
          user_id: user.id,
          invoice_number: invoiceNumber
        }])
        .select();
      
      if (error) throw error;
      
      const invoiceId = data[0].id;
      
      // Create invoice items if provided
      if (invoice_items && invoice_items.length > 0) {
        const itemsToInsert = invoice_items.map(item => ({
          ...item,
          invoice_id: invoiceId
        }));
        
        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(itemsToInsert);
        
        if (itemsError) {
          console.error('Error creating invoice items:', itemsError);
          // Don't fail the whole invoice creation, just log the error
        }
      }
      
      return { data: data[0], error: null };
    } catch (error) {
      console.error('invoicesService.create error:', error);
      return { data: null, error };
    }
  },

  async update(id, invoiceData) {
    try {
      // Separate invoice items from invoice data
      const { invoice_items, ...invoiceMainData } = invoiceData;
      
      // Update the main invoice
      const { data, error } = await supabase
        .from('invoices')
        .update(invoiceMainData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      
      // Handle invoice items if provided
      if (invoice_items && invoice_items.length >= 0) {
        // Delete existing items
        await supabase
          .from('invoice_items')
          .delete()
          .eq('invoice_id', id);
        
        // Insert new items if any
        if (invoice_items.length > 0) {
          const itemsToInsert = invoice_items.map(item => ({
            ...item,
            invoice_id: id
          }));
          
          const { error: itemsError } = await supabase
            .from('invoice_items')
            .insert(itemsToInsert);
          
          if (itemsError) {
            console.error('Error updating invoice items:', itemsError);
          }
        }
      }
      
      return { data: data[0], error: null };
    } catch (error) {
      console.error('invoicesService.update error:', error);
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Quotations Service
export const quotationsService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('quotations')
        .select(`
          *,
          customers (name, email, phone, company, address),
          quotation_items (*)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(quotationData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Generate quote number
      const quoteNumber = `QUO-${Date.now()}`;

      // Separate quotation items from quotation data
      const { quotation_items, ...quotationMainData } = quotationData;

      // Create the quotation first
      const { data, error } = await supabase
        .from('quotations')
        .insert([{ 
          ...quotationMainData, 
          user_id: user.id,
          quote_number: quoteNumber
        }])
        .select();
      
      if (error) throw error;

      const quotationId = data[0].id;

      // Create quotation items if provided
      if (quotation_items && quotation_items.length > 0) {
        const itemsToInsert = quotation_items.map(item => ({
          ...item,
          quotation_id: quotationId
        }));

        const { error: itemsError } = await supabase
          .from('quotation_items')
          .insert(itemsToInsert);

        if (itemsError) {
          console.error('Error creating quotation items:', itemsError);
          // Don't fail the whole quotation creation, just log the error
        }
      }

      return { data: data[0], error: null };
    } catch (error) {
      console.error('quotationsService.create error:', error);
      return { data: null, error };
    }
  },

  async update(id, quotationData) {
    try {
      // Separate quotation items from quotation data
      const { quotation_items, ...quotationMainData } = quotationData;

      // Update the main quotation
      const { data, error } = await supabase
        .from('quotations')
        .update(quotationMainData)
        .eq('id', id)
        .select();
      
      if (error) throw error;

      // Handle quotation items if provided
      if (quotation_items && quotation_items.length >= 0) {
        // Delete existing items
        await supabase
          .from('quotation_items')
          .delete()
          .eq('quotation_id', id);

        // Insert new items if any
        if (quotation_items.length > 0) {
          const itemsToInsert = quotation_items.map(item => ({
            ...item,
            quotation_id: id
          }));

          const { error: itemsError } = await supabase
            .from('quotation_items')
            .insert(itemsToInsert);

          if (itemsError) {
            console.error('Error updating quotation items:', itemsError);
          }
        }
      }

      return { data: data[0], error: null };
    } catch (error) {
      console.error('quotationsService.update error:', error);
      return { data: null, error };
    }
  },

  async convertToInvoice(quotationId) {
    try {
      // Get quotation details
      const { data: quotation, error: quotationError } = await supabase
        .from('quotations')
        .select(`
          *,
          quotation_items (*)
        `)
        .eq('id', quotationId)
        .single();
      
      if (quotationError) throw quotationError;

      const { data: { user } } = await supabase.auth.getUser();
      const invoiceNumber = `INV-${Date.now()}`;

      // Create invoice
      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert([{
          user_id: user.id,
          customer_id: quotation.customer_id,
          invoice_number: invoiceNumber,
          subtotal: quotation.subtotal,
          tax_amount: quotation.tax_amount,
          total_amount: quotation.total_amount,
          notes: `Converted from quotation ${quotation.quote_number}`,
          status: 'sent',
        }])
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      // Create invoice items
      if (quotation.quotation_items?.length > 0) {
        const invoiceItems = quotation.quotation_items.map(item => ({
          invoice_id: invoice.id,
          item_id: item.item_id,
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
        }));

        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(invoiceItems);

        if (itemsError) throw itemsError;
      }

      // Update quotation status
      await supabase
        .from('quotations')
        .update({ status: 'accepted' })
        .eq('id', quotationId);

      return { data: invoice, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async getItems(quotationId) {
    try {
      const { data, error } = await supabase
        .from('quotation_items')
        .select('*')
        .eq('quotation_id', quotationId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      console.error('quotationsService.getItems error:', error);
      return { data: null, error };
    }
  }
};

// Profile Service
export const profileService = {
  async get() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (error) {
        // If profile doesn't exist, return default data from auth metadata
        if (error.code === 'PGRST116') {
          console.log('Profile not found, returning default profile data from auth metadata');
          const userMetadata = user.user_metadata || {};
          return { 
            data: { 
              id: user.id,
              email: user.email,
              currency: 'USD',
              first_name: userMetadata.first_name || userMetadata.firstName || '',
              last_name: userMetadata.last_name || userMetadata.lastName || '',
              business_name: userMetadata.business_name || userMetadata.businessName || '',
              phone_number: userMetadata.phone_number || userMetadata.phoneNumber || '',
              address: userMetadata.address || '',
              vat_number: userMetadata.vat_number || userMetadata.vatNumber || '',
              country: userMetadata.country || '',
              avatar_url: userMetadata.avatar_url || '',
              company_logo_url: userMetadata.company_logo_url || ''
            }, 
            error: null 
          };
        }
        throw error;
      }
      
      // Merge with auth metadata for any missing fields
      const userMetadata = user.user_metadata || {};
      const mergedData = {
        ...data,
        first_name: data.first_name || userMetadata.first_name || userMetadata.firstName || '',
        last_name: data.last_name || userMetadata.last_name || userMetadata.lastName || '',
        business_name: data.business_name || userMetadata.business_name || userMetadata.businessName || '',
        phone_number: data.phone_number || userMetadata.phone_number || userMetadata.phoneNumber || '',
        address: data.address || userMetadata.address || '',
        vat_number: data.vat_number || userMetadata.vat_number || userMetadata.vatNumber || '',
        country: data.country || userMetadata.country || '',
        email: data.email || user.email
      };
      
      return { data: mergedData, error: null };
    } catch (error) {
      console.error('profileService.get error:', error);
      return { data: null, error };
    }
  },

  async update(profileData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // First try to update
      const { data, error } = await supabase
        .from('profiles')
        .update(profileData)
        .eq('id', user.id)
        .select();
      
      if (error) throw error;
      
      // If no rows were updated, the profile doesn't exist - create it
      if (data.length === 0) {
        console.log('Profile not found, creating new profile...');
        const { data: newData, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: user.id,
              email: user.email,
              currency: 'USD',
              ...profileData,
            },
          ])
          .select();
        
        if (insertError) throw insertError;
        return { data: newData[0], error: null };
      }
      
      return { data: data[0], error: null };
    } catch (error) {
      console.error('profileService.update error:', error);
      return { data: null, error };
    }
  }
};

// Payments Service
export const paymentsService = {
  async getAll(invoiceId = null) {
    try {
      let query = supabase
        .from('payments')
        .select('*')
        .order('payment_date', { ascending: false });
      
      if (invoiceId) {
        query = query.eq('invoice_id', invoiceId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(paymentData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await supabase
        .from('payments')
        .insert([{ 
          ...paymentData, 
          user_id: user.id
        }])
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      console.error('paymentsService.create error:', error);
      return { data: null, error };
    }
  },

  async update(id, paymentData) {
    try {
      const { data, error } = await supabase
        .from('payments')
        .update(paymentData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      console.error('paymentsService.update error:', error);
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('payments')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Expense Categories Service
export const expenseCategoriesService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('expense_categories')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(categoryData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('expense_categories')
        .insert([{ ...categoryData, user_id: user.id }])
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async update(id, categoryData) {
    try {
      const { data, error } = await supabase
        .from('expense_categories')
        .update(categoryData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('expense_categories')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }
};

// Expenses Service
export const expensesService = {
  async getAll() {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select(`
          *,
          expense_categories (id, name, color),
          suppliers (id, name)
        `)
        .order('expense_date', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async create(expenseData) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const expenseNumber = `EXP-${Date.now()}`;
      
      const { data, error } = await supabase
        .from('expenses')
        .insert([{ 
          ...expenseData, 
          user_id: user.id,
          expense_number: expenseNumber
        }])
        .select(`
          *,
          expense_categories (id, name, color),
          suppliers (id, name)
        `);
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async update(id, expenseData) {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .update(expenseData)
        .eq('id', id)
        .select(`
          *,
          expense_categories (id, name, color),
          suppliers (id, name)
        `);
      
      if (error) throw error;
      return { data: data[0], error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async delete(id) {
    try {
      const { error } = await supabase
        .from('expenses')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  async getExpensesByDateRange(startDate, endDate) {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select(`
          *,
          expense_categories (id, name, color),
          suppliers (id, name)
        `)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate)
        .order('expense_date', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  async getExpensesByCategory(categoryId) {
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select(`
          *,
          expense_categories (id, name, color),
          suppliers (id, name)
        `)
        .eq('category_id', categoryId)
        .order('expense_date', { ascending: false });
      
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }
}; 