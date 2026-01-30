/**
 * Receipt Scanner - Google Apps Script
 * 
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet (this will be your receipt tracker)
 * 2. Click Extensions → Apps Script
 * 3. Delete any code there and paste this entire file
 * 4. IMPORTANT: Change the SECRET_KEY below to your own secret password
 * 5. Click "Deploy" → "New deployment"
 * 6. Choose "Web app" as the type
 * 7. Set "Execute as" to "Me"
 * 8. Set "Who has access" to "Anyone"
 * 9. Click "Deploy" and authorize when prompted
 * 10. Copy the Web App URL - you'll paste this into the Receipt Scanner app
 * 11. Also enter your secret key in the app's Settings
 *
 * That's it! The app will now send receipts to this spreadsheet.
 */

// ⚠️ CHANGE THIS TO YOUR OWN SECRET PASSWORD
// Make it something hard to guess (e.g., "myReceipts2024!xK9")
const SECRET_KEY = 'CHANGE_ME_TO_YOUR_SECRET';

// Handle POST requests from the Receipt Scanner app
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    
    // Verify the secret key
    if (!data.secretKey || data.secretKey !== SECRET_KEY) {
      return ContentService
        .createTextOutput(JSON.stringify({ 
          success: false, 
          error: 'Invalid or missing secret key' 
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    const result = processReceipt(data);
    
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ 
        success: false, 
        error: error.toString() 
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle GET requests (for testing the connection)
function doGet(e) {
  // Don't reveal if secret is correct on GET requests
  return ContentService
    .createTextOutput(JSON.stringify({ 
      success: true, 
      message: 'Receipt Scanner API is ready!',
      timestamp: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

// Main function to process incoming receipt data
function processReceipt(data) {
  const mode = data.spreadsheetMode || 'append-sheet';

  if (mode === 'new-spreadsheet') {
    const spreadsheetName = generateSpreadsheetName(data.storeName, data.receiptDate);
    const newSpreadsheet = SpreadsheetApp.create(spreadsheetName);

    const receiptSheet = newSpreadsheet.getSheets()[0];
    receiptSheet.setName('Receipt');

    let summarySheet = newSpreadsheet.getSheetByName('Summary');
    if (!summarySheet) {
      summarySheet = newSpreadsheet.insertSheet('Summary', 0);
      initializeSummarySheet(summarySheet);
    }

    populateReceiptSheet(receiptSheet, data);
    updateSummary(newSpreadsheet, summarySheet);

    return {
      success: true,
      message: `Receipt added to new spreadsheet "${spreadsheetName}"`,
      sheetName: receiptSheet.getName(),
      spreadsheetUrl: newSpreadsheet.getUrl()
    };
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // Create or get Summary sheet
  let summarySheet = ss.getSheetByName('Summary');
  if (!summarySheet) {
    summarySheet = ss.insertSheet('Summary', 0);
    initializeSummarySheet(summarySheet);
  }

  // Generate sheet name: "StoreName-YYYY-MM-DD"
  const sheetName = generateSheetName(ss, data.storeName, data.receiptDate);

  // Create new sheet for this receipt
  const receiptSheet = ss.insertSheet(sheetName);

  // Populate the receipt sheet
  populateReceiptSheet(receiptSheet, data);

  // Update the summary
  updateSummary(ss, summarySheet);

  return {
    success: true,
    message: `Receipt added to sheet "${sheetName}"`,
    sheetName: sheetName,
    spreadsheetUrl: ss.getUrl()
  };
}

// Generate unique sheet name
function generateSheetName(ss, storeName, receiptDate) {
  const cleanStore = cleanStoreName(storeName);

  // Format date
  const date = safeDate(receiptDate);
  const dateStr = Utilities.formatDate(date, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  
  let baseName = `${cleanStore}-${dateStr}`;
  let sheetName = baseName;
  let counter = 1;
  
  // Check for duplicates
  while (ss.getSheetByName(sheetName)) {
    sheetName = `${baseName}-${counter}`;
    counter++;
  }
  
  return sheetName;
}

// Generate a spreadsheet name for new spreadsheet mode
function generateSpreadsheetName(storeName, receiptDate) {
  const cleanStore = cleanStoreName(storeName);
  const date = safeDate(receiptDate);
  const dateStr = Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return `${cleanStore}-${dateStr}`;
}

function cleanStoreName(storeName) {
  const base = storeName || 'Receipt';
  return base
    .toString()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 20);
}

function safeDate(value) {
  const date = new Date(value);
  if (isNaN(date.getTime())) return new Date();
  return date;
}

// Set up the receipt sheet with metadata and items
function populateReceiptSheet(sheet, data) {
  const rows = [];
  const items = Array.isArray(data.items) ? data.items : [];
  const totals = computeTotals(data, items);
  
  // Metadata at top
  rows.push(['Store Name:', data.storeName]);
  rows.push(['Receipt Date:', data.receiptDate]);
  rows.push(['Upload Date:', data.uploadDate]);
  rows.push(['']); // Blank row
  
  // Table header
  rows.push(['Item', 'Cost']);
  
  // Items
  for (const item of items) {
    rows.push([item.name, item.totalPrice]);
  }
  
  // Blank row and totals
  rows.push(['']);
  rows.push(['SUBTOTAL', totals.subtotal]);
  rows.push(['DISCOUNTS/COUPONS', totals.discounts]);
  rows.push(['TAX', totals.tax]);
  rows.push(['TOTAL', totals.total]);
  
  // Write all data
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
  
  // Format the sheet
  formatReceiptSheet(sheet, rows.length, items.length);
}

// Apply formatting to receipt sheet
function formatReceiptSheet(sheet, rowCount, itemCount) {
  // Bold metadata labels (A1:A3)
  sheet.getRange('A1:A3').setFontWeight('bold');
  
  // Bold and shade table header (row 5)
  const headerRange = sheet.getRange(5, 1, 1, 2);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#e8e8e8');
  
  // Bold totals section and highlight final total row
  const totalsStartRow = rowCount - 3;
  sheet.getRange(totalsStartRow, 1, 4, 2).setFontWeight('bold');
  sheet.getRange(rowCount, 1, 1, 2).setBackground('#d9ead3');
  
  // Format currency column (B)
  if (itemCount > 0) {
    sheet.getRange(6, 2, itemCount, 1).setNumberFormat('$#,##0.00');
  }
  sheet.getRange(totalsStartRow, 2, 4, 1).setNumberFormat('$#,##0.00');
  
  // Auto-resize columns
  sheet.autoResizeColumns(1, 2);
}

// Compute subtotal/discounts/tax/total with safe fallbacks
function computeTotals(data, items) {
  const itemsSubtotal = items.reduce((sum, item) => {
    const value = toNumber(item && item.totalPrice);
    return sum + (value !== null ? value : 0);
  }, 0);

  const subtotal = toNumber(data.subtotal);
  const tax = toNumber(data.tax);
  const total = toNumber(data.total);
  const discounts = toNumber(data.discounts);

  const resolvedSubtotal = subtotal !== null ? subtotal : itemsSubtotal;
  const resolvedTax = tax !== null ? tax : 0;
  const resolvedTotal = total !== null ? total : resolvedSubtotal + resolvedTax;

  let resolvedDiscounts;
  if (discounts !== null) {
    resolvedDiscounts = discounts;
  } else {
    const inferred = resolvedSubtotal + resolvedTax - resolvedTotal;
    resolvedDiscounts = inferred > 0 ? inferred : 0;
  }

  return {
    subtotal: resolvedSubtotal,
    discounts: resolvedDiscounts,
    tax: resolvedTax,
    total: resolvedTotal,
  };
}

function toNumber(value) {
  if (value === null || value === undefined) return null;
  const numberValue = typeof value === 'number' ? value : parseFloat(value);
  return isNaN(numberValue) ? null : numberValue;
}

// Initialize the summary sheet
function initializeSummarySheet(sheet) {
  const headers = [
    ['Receipt Tracker Summary', ''],
    ['', ''],
    ['Metric', 'Value'],
    ['Total Receipts', 0],
    ['Grand Total', 0],
    ['Last Updated', new Date().toLocaleString()],
    ['', ''],
    ['Receipt Sheets', 'Total']
  ];
  
  sheet.getRange(1, 1, headers.length, 2).setValues(headers);
  
  // Format
  sheet.getRange('A1').setFontWeight('bold').setFontSize(14);
  sheet.getRange('A3:B3').setFontWeight('bold').setBackground('#e8e8e8');
  sheet.getRange('A8:B8').setFontWeight('bold').setBackground('#e8e8e8');
  sheet.getRange('B5').setNumberFormat('$#,##0.00');
  sheet.autoResizeColumns(1, 2);
}

// Update the summary sheet with all receipt totals
function updateSummary(ss, summarySheet) {
  const sheets = ss.getSheets();
  const receiptData = [];
  
  // Gather data from all receipt sheets
  for (const sheet of sheets) {
    const name = sheet.getName();
    if (name === 'Summary') continue;
    
    // Find the TOTAL row
    const data = sheet.getDataRange().getValues();
    for (let i = data.length - 1; i >= 0; i--) {
      if (data[i][0] === 'TOTAL') {
        receiptData.push({
          name: name,
          total: parseFloat(data[i][3]) || 0
        });
        break;
      }
    }
  }
  
  // Calculate totals
  const grandTotal = receiptData.reduce((sum, r) => sum + r.total, 0);
  const totalReceipts = receiptData.length;
  
  // Clear old receipt list (keep header rows 1-8)
  const lastRow = summarySheet.getLastRow();
  if (lastRow > 8) {
    summarySheet.getRange(9, 1, lastRow - 8, 2).clear();
  }
  
  // Update summary metrics
  summarySheet.getRange('B4').setValue(totalReceipts);
  summarySheet.getRange('B5').setValue(grandTotal).setNumberFormat('$#,##0.00');
  summarySheet.getRange('B6').setValue(new Date().toLocaleString());
  
  // Add receipt list
  if (receiptData.length > 0) {
    const receiptRows = receiptData.map(r => [r.name, r.total]);
    summarySheet.getRange(9, 1, receiptRows.length, 2).setValues(receiptRows);
    summarySheet.getRange(9, 2, receiptRows.length, 1).setNumberFormat('$#,##0.00');
  }
  
  summarySheet.autoResizeColumns(1, 2);
}

// Utility function to test the script manually
function testProcessReceipt() {
  const testData = {
    storeName: 'Test Store',
    receiptDate: '2024-01-15',
    uploadDate: new Date().toISOString(),
    items: [
      { name: 'Milk', quantity: 1, unitPrice: 3.99, totalPrice: 3.99 },
      { name: 'Bread', quantity: 2, unitPrice: 2.50, totalPrice: 5.00 }
    ],
    total: 8.99
  };
  
  const result = processReceipt(testData);
  Logger.log(result);
}
