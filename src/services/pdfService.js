import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { formatCurrency } from '../utils/currency';

class PDFService {
  // Helper function to ensure we have complete business info
  getBusinessInfo(userProfile) {
    return {
      businessName: userProfile.business_name || 
                   (userProfile.first_name && userProfile.last_name ? 
                    `${userProfile.first_name} ${userProfile.last_name}` : '') || 
                   'Your Business',
      email: userProfile.email || '',
      phone: userProfile.phone_number || userProfile.phone || '',
      address: userProfile.address || '',
      vatNumber: userProfile.vat_number || '',
      country: userProfile.country || '',
      companyLogo: userProfile.company_logo_url || '',
      profileImage: userProfile.avatar_url || ''
    };
  }

  // Generate PDF for Invoice
  async generateInvoicePDF(invoice, customer, items = [], userProfile = {}) {
    try {
      // Use user's preferred currency from profile, fallback to USD
      const userCurrency = userProfile.currency || 'USD';
      console.log('Generating invoice PDF with currency:', userCurrency, 'from profile:', userProfile);
      console.log('Profile fields - business_name:', userProfile.business_name, 'first_name:', userProfile.first_name, 'last_name:', userProfile.last_name);
      const html = this.createInvoiceHTML(invoice, customer, items, userProfile, userCurrency);
      
      const options = {
        html,
        width: 612,
        height: 792,
        margins: {
          left: 40,
          top: 40,
          right: 40,
          bottom: 40,
        },
      };

      const { uri } = await Print.printToFileAsync(options);
      return { uri, error: null };
    } catch (error) {
      console.error('Error generating invoice PDF:', error);
      return { uri: null, error };
    }
  }

  // Generate PDF for Quotation
  async generateQuotationPDF(quotation, customer, items = [], userProfile = {}) {
    try {
      // Use user's preferred currency from profile, fallback to USD
      const userCurrency = userProfile.currency || 'USD';
      console.log('Generating quotation PDF with currency:', userCurrency, 'from profile:', userProfile);
      const html = this.createQuotationHTML(quotation, customer, items, userProfile, userCurrency);
      
      const options = {
        html,
        width: 612,
        height: 792,
        margins: {
          left: 40,
          top: 40,
          right: 40,
          bottom: 40,
        },
      };

      const { uri } = await Print.printToFileAsync(options);
      return { uri, error: null };
    } catch (error) {
      console.error('Error generating quotation PDF:', error);
      return { uri: null, error };
    }
  }

  // Share PDF file
  async sharePDF(uri, fileName) {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Share ${fileName}`,
          UTI: 'com.adobe.pdf',
        });
        return { success: true, error: null };
      } else {
        return { success: false, error: 'Sharing is not available on this device' };
      }
    } catch (error) {
      console.error('Error sharing PDF:', error);
      return { success: false, error };
    }
  }

  // Save PDF to device
  async savePDF(uri, fileName) {
    try {
      const documentsDir = FileSystem.documentDirectory;
      const newUri = `${documentsDir}${fileName}`;
      
      await FileSystem.copyAsync({
        from: uri,
        to: newUri,
      });
      
      return { uri: newUri, success: true, error: null };
    } catch (error) {
      console.error('Error saving PDF:', error);
      return { uri: null, success: false, error };
    }
  }

  // Create Invoice HTML Template
  createInvoiceHTML(invoice, customer, items = [], userProfile = {}, userCurrency = 'USD') {
    const businessInfo = this.getBusinessInfo(userProfile);
    const currentDate = new Date().toLocaleDateString();
    const dueDate = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'Not specified';
    
    // Calculate totals
    const subtotal = parseFloat(invoice.subtotal_before_discount || 0);
    const discountAmount = parseFloat(invoice.discount_amount || 0);
    const vatAmount = parseFloat(invoice.vat_amount || 0);
    const total = parseFloat(invoice.total_amount || 0);

    const itemsHTML = items.map(item => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.item_name || item.description}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity || 1}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unit_price || 0, userCurrency)}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;">${formatCurrency(item.total_price || 0, userCurrency)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Invoice ${invoice.invoice_number}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
              margin: 0;
              padding: 0;
              color: #333;
              line-height: 1.6;
            }
            .container {
              max-width: 800px;
              margin: 0 auto;
              padding: 40px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 40px;
              border-bottom: 3px solid #4CAF50;
              padding-bottom: 20px;
            }
            .company-info {
              flex: 1;
            }
            .company-name {
              font-size: 28px;
              font-weight: 700;
              color: #4CAF50;
              margin: 0 0 8px 0;
            }
            .company-details {
              color: #666;
              font-size: 14px;
            }
            .invoice-info {
              text-align: right;
              flex: 1;
            }
            .invoice-title {
              font-size: 36px;
              font-weight: 700;
              color: #333;
              margin: 0 0 10px 0;
            }
            .invoice-number {
              font-size: 18px;
              color: #666;
              margin: 0 0 5px 0;
            }
            .invoice-date {
              font-size: 14px;
              color: #666;
            }
            .billing-section {
              display: flex;
              justify-content: space-between;
              margin: 40px 0;
            }
            .billing-info {
              flex: 1;
              margin-right: 40px;
            }
            .billing-title {
              font-size: 16px;
              font-weight: 600;
              color: #4CAF50;
              margin: 0 0 10px 0;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .billing-details {
              background: #f9f9f9;
              padding: 20px;
              border-radius: 8px;
              border-left: 4px solid #4CAF50;
            }
            .billing-name {
              font-weight: 600;
              font-size: 16px;
              margin: 0 0 8px 0;
            }
            .billing-address {
              color: #666;
              font-size: 14px;
              line-height: 1.5;
            }
            .description-section {
              margin: 40px 0 30px 0;
            }
            .description-title {
              font-size: 16px;
              font-weight: 600;
              color: #333;
              margin: 0 0 10px 0;
            }
            .description-text {
              color: #666;
              font-size: 14px;
              background: #f9f9f9;
              padding: 15px;
              border-radius: 6px;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin: 30px 0;
              background: white;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              border-radius: 8px;
              overflow: hidden;
            }
            .items-table th {
              background: #4CAF50;
              color: white;
              padding: 15px 12px;
              text-align: left;
              font-weight: 600;
              font-size: 14px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .items-table th:last-child,
            .items-table td:last-child {
              text-align: right;
            }
            .items-table td {
              padding: 12px;
              border-bottom: 1px solid #eee;
              font-size: 14px;
            }
            .items-table tr:last-child td {
              border-bottom: none;
            }
            .totals-section {
              margin-top: 30px;
              display: flex;
              justify-content: flex-end;
            }
            .totals-table {
              width: 300px;
              border-collapse: collapse;
            }
            .totals-table td {
              padding: 8px 12px;
              border-bottom: 1px solid #eee;
              font-size: 14px;
            }
            .totals-table .label {
              text-align: left;
              color: #666;
            }
            .totals-table .amount {
              text-align: right;
              font-weight: 600;
            }
            .total-row {
              background: #4CAF50;
              color: white;
            }
            .total-row td {
              border-bottom: none;
              font-size: 16px;
              font-weight: 700;
              padding: 12px;
            }
            .notes-section {
              margin-top: 40px;
              padding-top: 30px;
              border-top: 1px solid #eee;
            }
            .notes-title {
              font-size: 16px;
              font-weight: 600;
              color: #333;
              margin: 0 0 10px 0;
            }
            .notes-text {
              color: #666;
              font-size: 14px;
              line-height: 1.6;
            }
            .footer {
              margin-top: 50px;
              padding-top: 30px;
              border-top: 2px solid #eee;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
            .status-badge {
              display: inline-block;
              padding: 6px 12px;
              border-radius: 20px;
              font-size: 12px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-left: 15px;
            }
            .status-draft {
              background: #FFF3CD;
              color: #856404;
            }
            .status-sent {
              background: #D1ECF1;
              color: #0C5460;
            }
            .status-paid {
              background: #D4EDDA;
              color: #155724;
            }
            .status-overdue {
              background: #F8D7DA;
              color: #721C24;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <!-- Header -->
            <div class="header">
              <div class="company-info">
                ${businessInfo.companyLogo ? `
                  <div class="company-logo">
                    <img src="${businessInfo.companyLogo}" alt="Company Logo" style="max-height: 60px; max-width: 200px; margin-bottom: 12px;" />
                  </div>
                ` : ''}
                <h1 class="company-name">${businessInfo.businessName}</h1>
                <div class="company-details">
                  ${businessInfo.email}<br>
                  ${businessInfo.phone}<br>
                  ${businessInfo.address ? businessInfo.address + '<br>' : ''}
                  ${businessInfo.vatNumber ? 'VAT: ' + businessInfo.vatNumber + '<br>' : ''}
                  ${businessInfo.country}
                </div>
              </div>
              <div class="invoice-info">
                <h1 class="invoice-title">INVOICE</h1>
                <p class="invoice-number"># ${invoice.invoice_number}</p>
                <p class="invoice-date">Date: ${currentDate}</p>
                <p class="invoice-date">Due: ${dueDate}</p>
                <span class="status-badge status-${invoice.status || 'draft'}">${(invoice.status || 'draft').toUpperCase()}</span>
              </div>
            </div>

            <!-- Billing Information -->
            <div class="billing-section">
              <div class="billing-info">
                <h3 class="billing-title">Bill To</h3>
                <div class="billing-details">
                  <div class="billing-name">${customer.name || 'Customer Name Not Provided'}</div>
                  <div class="billing-address">
                    ${customer.company ? customer.company + '<br>' : ''}
                    ${customer.email ? customer.email + '<br>' : ''}
                    ${customer.phone ? customer.phone + '<br>' : ''}
                    ${customer.address ? customer.address : ''}
                  </div>
                </div>
              </div>
              <div class="billing-info">
                <h3 class="billing-title">Invoice Details</h3>
                <div class="billing-details">
                  <strong>Invoice Number:</strong> ${invoice.invoice_number}<br>
                  <strong>Issue Date:</strong> ${currentDate}<br>
                  <strong>Due Date:</strong> ${dueDate}<br>
                  <strong>Status:</strong> ${(invoice.status || 'draft').charAt(0).toUpperCase() + (invoice.status || 'draft').slice(1)}
                </div>
              </div>
            </div>

            <!-- Description -->
            ${invoice.description ? `
              <div class="description-section">
                <h3 class="description-title">Description</h3>
                <div class="description-text">${invoice.description}</div>
              </div>
            ` : ''}

            <!-- Items Table -->
            <table class="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Unit Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHTML || `
                  <tr>
                    <td style="padding: 12px; border-bottom: 1px solid #eee;">${invoice.description || 'Service/Product'}</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">1</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(total, userCurrency)}</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;">${formatCurrency(total, userCurrency)}</td>
                  </tr>
                `}
              </tbody>
            </table>

            <!-- Totals -->
            <div class="totals-section">
              <table class="totals-table">
                <tr>
                  <td class="label">Subtotal:</td>
                  <td class="amount">${formatCurrency(subtotal, userCurrency)}</td>
                </tr>
                ${discountAmount > 0 ? `
                  <tr>
                    <td class="label">Discount ${invoice.discount_type === 'percentage' ? `(${invoice.discount_value}%)` : ''}:</td>
                    <td class="amount">-${formatCurrency(discountAmount, userCurrency)}</td>
                  </tr>
                ` : ''}
                ${vatAmount > 0 ? `
                  <tr>
                    <td class="label">VAT (${invoice.vat_rate}%):</td>
                    <td class="amount">${formatCurrency(vatAmount, userCurrency)}</td>
                  </tr>
                ` : ''}
                <tr class="total-row">
                  <td>TOTAL:</td>
                  <td>${formatCurrency(total, userCurrency)}</td>
                </tr>
              </table>
            </div>

            <!-- Notes -->
            ${invoice.notes ? `
              <div class="notes-section">
                <h3 class="notes-title">Notes & Terms</h3>
                <div class="notes-text">${invoice.notes}</div>
              </div>
            ` : ''}

            <!-- Footer -->
            <div class="footer">
              <p>Thank you for your business!</p>
              <p>This invoice was generated on ${currentDate}</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  // Create Quotation HTML Template
  createQuotationHTML(quotation, customer, items = [], userProfile = {}, userCurrency = 'USD') {
    const businessInfo = this.getBusinessInfo(userProfile);
    const currentDate = new Date().toLocaleDateString();
    const validUntil = quotation.expiry_date ? new Date(quotation.expiry_date).toLocaleDateString() : 'Not specified';
    
    // Calculate totals
    const subtotal = parseFloat(quotation.subtotal_before_discount || quotation.subtotal || 0);
    const discountAmount = parseFloat(quotation.discount_amount || 0);
    const vatAmount = parseFloat(quotation.vat_amount || 0);
    const total = parseFloat(quotation.total_amount || quotation.total || 0);

    const itemsHTML = items.map(item => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.item_name || item.description}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity || 1}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unit_price || 0, userCurrency)}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;">${formatCurrency(item.total_price || 0, userCurrency)}</td>
      </tr>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Quotation ${quotation.quote_number}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
              margin: 0;
              padding: 0;
              color: #333;
              line-height: 1.6;
            }
            .container {
              max-width: 800px;
              margin: 0 auto;
              padding: 40px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 40px;
              border-bottom: 3px solid #2196F3;
              padding-bottom: 20px;
            }
            .company-info {
              flex: 1;
            }
            .company-name {
              font-size: 28px;
              font-weight: 700;
              color: #2196F3;
              margin: 0 0 8px 0;
            }
            .company-details {
              color: #666;
              font-size: 14px;
            }
            .quote-info {
              text-align: right;
              flex: 1;
            }
            .quote-title {
              font-size: 36px;
              font-weight: 700;
              color: #333;
              margin: 0 0 10px 0;
            }
            .quote-number {
              font-size: 18px;
              color: #666;
              margin: 0 0 5px 0;
            }
            .quote-date {
              font-size: 14px;
              color: #666;
            }
            .billing-section {
              display: flex;
              justify-content: space-between;
              margin: 40px 0;
            }
            .billing-info {
              flex: 1;
              margin-right: 40px;
            }
            .billing-title {
              font-size: 16px;
              font-weight: 600;
              color: #2196F3;
              margin: 0 0 10px 0;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .billing-details {
              background: #f9f9f9;
              padding: 20px;
              border-radius: 8px;
              border-left: 4px solid #2196F3;
            }
            .billing-name {
              font-weight: 600;
              font-size: 16px;
              margin: 0 0 8px 0;
            }
            .billing-address {
              color: #666;
              font-size: 14px;
              line-height: 1.5;
            }
            .description-section {
              margin: 40px 0 30px 0;
            }
            .description-title {
              font-size: 16px;
              font-weight: 600;
              color: #333;
              margin: 0 0 10px 0;
            }
            .description-text {
              color: #666;
              font-size: 14px;
              background: #f9f9f9;
              padding: 15px;
              border-radius: 6px;
            }
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin: 30px 0;
              background: white;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              border-radius: 8px;
              overflow: hidden;
            }
            .items-table th {
              background: #2196F3;
              color: white;
              padding: 15px 12px;
              text-align: left;
              font-weight: 600;
              font-size: 14px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .items-table th:last-child,
            .items-table td:last-child {
              text-align: right;
            }
            .items-table td {
              padding: 12px;
              border-bottom: 1px solid #eee;
              font-size: 14px;
            }
            .items-table tr:last-child td {
              border-bottom: none;
            }
            .totals-section {
              margin-top: 30px;
              display: flex;
              justify-content: flex-end;
            }
            .totals-table {
              width: 300px;
              border-collapse: collapse;
            }
            .totals-table td {
              padding: 8px 12px;
              border-bottom: 1px solid #eee;
              font-size: 14px;
            }
            .totals-table .label {
              text-align: left;
              color: #666;
            }
            .totals-table .amount {
              text-align: right;
              font-weight: 600;
            }
            .total-row {
              background: #2196F3;
              color: white;
            }
            .total-row td {
              border-bottom: none;
              font-size: 16px;
              font-weight: 700;
              padding: 12px;
            }
            .validity-section {
              margin-top: 30px;
              padding: 20px;
              background: #FFF3CD;
              border-left: 4px solid #FFC107;
              border-radius: 6px;
            }
            .validity-title {
              font-weight: 600;
              color: #856404;
              margin: 0 0 5px 0;
            }
            .validity-text {
              color: #856404;
              font-size: 14px;
            }
            .notes-section {
              margin-top: 40px;
              padding-top: 30px;
              border-top: 1px solid #eee;
            }
            .notes-title {
              font-size: 16px;
              font-weight: 600;
              color: #333;
              margin: 0 0 10px 0;
            }
            .notes-text {
              color: #666;
              font-size: 14px;
              line-height: 1.6;
            }
            .footer {
              margin-top: 50px;
              padding-top: 30px;
              border-top: 2px solid #eee;
              text-align: center;
              color: #666;
              font-size: 12px;
            }
            .status-badge {
              display: inline-block;
              padding: 6px 12px;
              border-radius: 20px;
              font-size: 12px;
              font-weight: 600;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-left: 15px;
            }
            .status-draft {
              background: #FFF3CD;
              color: #856404;
            }
            .status-sent {
              background: #D1ECF1;
              color: #0C5460;
            }
            .status-accepted {
              background: #D4EDDA;
              color: #155724;
            }
            .status-expired {
              background: #F8D7DA;
              color: #721C24;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <!-- Header -->
            <div class="header">
              <div class="company-info">
                ${businessInfo.companyLogo ? `
                  <div class="company-logo">
                    <img src="${businessInfo.companyLogo}" alt="Company Logo" style="max-height: 60px; max-width: 200px; margin-bottom: 12px;" />
                  </div>
                ` : ''}
                <h1 class="company-name">${businessInfo.businessName}</h1>
                <div class="company-details">
                  ${businessInfo.email}<br>
                  ${businessInfo.phone}<br>
                  ${businessInfo.address ? businessInfo.address + '<br>' : ''}
                  ${businessInfo.vatNumber ? 'VAT: ' + businessInfo.vatNumber + '<br>' : ''}
                  ${businessInfo.country}
                </div>
              </div>
              <div class="quote-info">
                <h1 class="quote-title">QUOTATION</h1>
                <p class="quote-number"># ${quotation.quote_number}</p>
                <p class="quote-date">Date: ${currentDate}</p>
                <p class="quote-date">Valid Until: ${validUntil}</p>
                <span class="status-badge status-${quotation.status || 'draft'}">${(quotation.status || 'draft').toUpperCase()}</span>
              </div>
            </div>

            <!-- Billing Information -->
            <div class="billing-section">
              <div class="billing-info">
                <h3 class="billing-title">Quote For</h3>
                <div class="billing-details">
                  <div class="billing-name">${customer.name}</div>
                  <div class="billing-address">
                    ${customer.company ? customer.company + '<br>' : ''}
                    ${customer.email}<br>
                    ${customer.phone ? customer.phone + '<br>' : ''}
                    ${customer.address || ''}
                  </div>
                </div>
              </div>
              <div class="billing-info">
                <h3 class="billing-title">Quote Details</h3>
                <div class="billing-details">
                  <strong>Quote Number:</strong> ${quotation.quote_number}<br>
                  <strong>Issue Date:</strong> ${currentDate}<br>
                  <strong>Valid Until:</strong> ${validUntil}<br>
                  <strong>Status:</strong> ${(quotation.status || 'draft').charAt(0).toUpperCase() + (quotation.status || 'draft').slice(1)}
                </div>
              </div>
            </div>

            <!-- Description -->
            ${quotation.description ? `
              <div class="description-section">
                <h3 class="description-title">Description</h3>
                <div class="description-text">${quotation.description}</div>
              </div>
            ` : ''}

            <!-- Items Table -->
            <table class="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th style="text-align: center;">Qty</th>
                  <th style="text-align: right;">Unit Price</th>
                  <th style="text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHTML || `
                  <tr>
                    <td style="padding: 12px; border-bottom: 1px solid #eee;">${quotation.description || 'Service/Product'}</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">1</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(total, userCurrency)}</td>
                    <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right; font-weight: 600;">${formatCurrency(total, userCurrency)}</td>
                  </tr>
                `}
              </tbody>
            </table>

            <!-- Totals -->
            <div class="totals-section">
              <table class="totals-table">
                <tr>
                  <td class="label">Subtotal:</td>
                  <td class="amount">${formatCurrency(subtotal, userCurrency)}</td>
                </tr>
                ${discountAmount > 0 ? `
                  <tr>
                    <td class="label">Discount ${quotation.discount_type === 'percentage' ? `(${quotation.discount_value}%)` : ''}:</td>
                    <td class="amount">-${formatCurrency(discountAmount, userCurrency)}</td>
                  </tr>
                ` : ''}
                ${vatAmount > 0 ? `
                  <tr>
                    <td class="label">VAT (${quotation.vat_rate}%):</td>
                    <td class="amount">${formatCurrency(vatAmount, userCurrency)}</td>
                  </tr>
                ` : ''}
                <tr class="total-row">
                  <td>TOTAL:</td>
                  <td>${formatCurrency(total, userCurrency)}</td>
                </tr>
              </table>
            </div>

            <!-- Validity Notice -->
            <div class="validity-section">
              <div class="validity-title">⚠️ Important Notice</div>
              <div class="validity-text">
                This quotation is valid until ${validUntil}. Prices and availability are subject to change after this date.
                To proceed, please contact us to convert this quotation to an invoice.
              </div>
            </div>

            <!-- Notes -->
            ${quotation.notes ? `
              <div class="notes-section">
                <h3 class="notes-title">Terms & Conditions</h3>
                <div class="notes-text">${quotation.notes}</div>
              </div>
            ` : ''}

            <!-- Footer -->
            <div class="footer">
              <p>Thank you for considering our services!</p>
              <p>This quotation was generated on ${currentDate}</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}

export default new PDFService(); 