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
  // Clean store name
  const cleanStore = storeName
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 20);
  
  // Format date
  const date = new Date(receiptDate);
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

// Set up the receipt sheet with metadata and items
function populateReceiptSheet(sheet, data) {
  const rows = [];
  
  // Metadata at top
  rows.push(['Store Name:', data.storeName]);
  rows.push(['Receipt Date:', data.receiptDate]);
  rows.push(['Upload Date:', data.uploadDate]);
  rows.push(['']); // Blank row
  
  // Table header
  rows.push(['Item', 'Quantity', 'Unit Price', 'Total Price']);
  
  // Items
  for (const item of data.items) {
    rows.push([
      item.name,
      item.quantity,
      item.unitPrice,
      item.totalPrice
    ]);
  }
  
  // Blank row and total
  rows.push(['']);
  rows.push(['TOTAL', '', '', data.total]);
  
  // Write all data
  sheet.getRange(1, 1, rows.length, 4).setValues(rows);
  
  // Format the sheet
  formatReceiptSheet(sheet, rows.length);
}

// Apply formatting to receipt sheet
function formatReceiptSheet(sheet, rowCount) {
  // Bold metadata labels (A1:A3)
  sheet.getRange('A1:A3').setFontWeight('bold');
  
  // Bold and shade table header (row 5)
  const headerRange = sheet.getRange(5, 1, 1, 4);
  headerRange.setFontWeight('bold');
  headerRange.setBackground('#e8e8e8');
  
  // Bold and shade total row
  const totalRange = sheet.getRange(rowCount, 1, 1, 4);
  totalRange.setFontWeight('bold');
  totalRange.setBackground('#d9ead3');
  
  // Format currency columns (C and D, starting from row 6)
  const itemCount = rowCount - 7; // Subtract metadata rows, header, blank, total
  if (itemCount > 0) {
    sheet.getRange(6, 3, itemCount, 2).setNumberFormat('$#,##0.00');
  }
  
  // Format total
  sheet.getRange(rowCount, 4).setNumberFormat('$#,##0.00');
  
  // Auto-resize columns
  sheet.autoResizeColumns(1, 4);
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
