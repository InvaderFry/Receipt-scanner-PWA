import type { ReceiptData, ReceiptItem, OCRResult } from '@/types';

// Common price patterns
const PRICE_PATTERNS = [
  /\$?\s*(\d{1,4}[.,]\d{2})\s*$/,  // $12.99 or 12.99 at end of line
  /(\d{1,4}[.,]\d{2})\s*[A-Z]?$/,   // 12.99 or 12.99A (tax indicator)
  /\$\s*(\d{1,4}[.,]\d{2})/,        // $12.99 anywhere
];

// Total detection patterns
const TOTAL_PATTERNS = [
  /(?:TOTAL|GRAND TOTAL|AMOUNT DUE|BALANCE DUE|TOTAL DUE)\s*:?\s*\$?\s*(\d{1,6}[.,]\d{2})/i,
  /(?:^|\s)(TOTAL)\s+\$?\s*(\d{1,6}[.,]\d{2})/im,
];

// Subtotal patterns
const SUBTOTAL_PATTERNS = [
  /(?:SUBTOTAL|SUB-TOTAL|SUB TOTAL)\s*:?\s*\$?\s*(\d{1,6}[.,]\d{2})/i,
];

// Tax patterns
const TAX_PATTERNS = [
  /(?:TAX|SALES TAX|STATE TAX)\s*:?\s*\$?\s*(\d{1,4}[.,]\d{2})/i,
];

// Date patterns
const DATE_PATTERNS = [
  /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/,  // MM/DD/YYYY or MM-DD-YYYY
  /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/,     // YYYY/MM/DD
  /(\w{3})\s+(\d{1,2}),?\s+(\d{4})/i,          // Jan 15, 2024
];

// Store name patterns (usually at the top)
const STORE_PATTERNS = [
  /^(WALMART|TARGET|KROGER|SAFEWAY|WHOLE FOODS|TRADER JOE'S|COSTCO|SAM'S CLUB|ALDI|PUBLIX|WEGMANS|HEB|MEIJER|GIANT|STOP & SHOP)/im,
  /^([A-Z][A-Z\s&']+)$/m,  // All caps store name
];

// Lines to skip
const SKIP_PATTERNS = [
  /^(STORE|ADDRESS|PHONE|TEL|FAX|CASHIER|REGISTER|TERMINAL|TRANS|RECEIPT|CHANGE|CASH|CREDIT|DEBIT|VISA|MASTERCARD|AMEX|CARD|ACCOUNT|\*{4})/i,
  /^\s*$/,
  /^-+$/,
  /^=+$/,
  /THANK YOU/i,
  /HAVE A NICE DAY/i,
  /SAVE\s+\$/i,
  /YOU SAVED/i,
  /MEMBER SAVINGS/i,
];

export function parseReceipt(ocrResult: OCRResult): ReceiptData {
  const lines = ocrResult.text.split('\n').map((line) => line.trim());
  
  const storeName = extractStoreName(lines);
  const receiptDate = extractDate(lines);
  const { subtotal, tax, total } = extractTotals(lines);
  const items = extractItems(lines, total);

  // Calculate total from items if not found
  const calculatedTotal = items.reduce((sum, item) => sum + item.totalPrice, 0);
  const finalTotal = total || calculatedTotal;

  return {
    id: crypto.randomUUID(),
    storeName: storeName || 'Unknown Store',
    receiptDate: receiptDate || new Date(),
    uploadDate: new Date(),
    items,
    subtotal,
    tax,
    total: finalTotal,
    rawText: ocrResult.text,
    confidence: ocrResult.confidence,
  };
}

function extractStoreName(lines: string[]): string | null {
  // Check first 5 lines for store name
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = lines[i];
    
    for (const pattern of STORE_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }
  }
  
  // Fallback: use first non-empty line that looks like a name
  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const line = lines[i];
    if (line.length > 3 && line.length < 40 && !SKIP_PATTERNS.some((p) => p.test(line))) {
      return line;
    }
  }
  
  return null;
}

function extractDate(lines: string[]): Date | null {
  for (const line of lines) {
    for (const pattern of DATE_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        try {
          // Handle different date formats
          if (match[0].match(/^\d{4}/)) {
            // YYYY/MM/DD
            return new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
          } else if (match[0].match(/^[A-Za-z]/)) {
            // Month name format
            return new Date(`${match[1]} ${match[2]}, ${match[3]}`);
          } else {
            // MM/DD/YYYY
            let year = parseInt(match[3]);
            if (year < 100) year += 2000;
            return new Date(year, parseInt(match[1]) - 1, parseInt(match[2]));
          }
        } catch {
          continue;
        }
      }
    }
  }
  return null;
}

function extractTotals(lines: string[]): { subtotal?: number; tax?: number; total?: number } {
  let subtotal: number | undefined;
  let tax: number | undefined;
  let total: number | undefined;

  const fullText = lines.join('\n');

  // Find subtotal
  for (const pattern of SUBTOTAL_PATTERNS) {
    const match = fullText.match(pattern);
    if (match) {
      subtotal = parsePrice(match[1]);
      break;
    }
  }

  // Find tax
  for (const pattern of TAX_PATTERNS) {
    const match = fullText.match(pattern);
    if (match) {
      tax = parsePrice(match[1]);
      break;
    }
  }

  // Find total
  for (const pattern of TOTAL_PATTERNS) {
    const match = fullText.match(pattern);
    if (match) {
      total = parsePrice(match[match.length - 1]);
      break;
    }
  }

  return { subtotal, tax, total };
}

function extractItems(lines: string[], knownTotal?: number): ReceiptItem[] {
  const items: ReceiptItem[] = [];
  const processedPrices = new Set<number>();

  for (const line of lines) {
    // Skip non-item lines
    if (SKIP_PATTERNS.some((p) => p.test(line))) continue;
    if (line.length < 3) continue;

    // Skip total/subtotal lines
    if (/(?:TOTAL|SUBTOTAL|TAX|CHANGE|CASH|CREDIT)/i.test(line)) continue;

    // Try to extract price from line
    let price: number | null = null;
    let itemName = line;

    for (const pattern of PRICE_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        price = parsePrice(match[1]);
        itemName = line.substring(0, match.index).trim();
        break;
      }
    }

    // Skip if no price found or price equals total
    if (price === null || price <= 0) continue;
    if (knownTotal && Math.abs(price - knownTotal) < 0.01) continue;
    
    // Skip duplicate prices (might be totals)
    if (processedPrices.has(price) && price > 20) continue;
    processedPrices.add(price);

    // Clean up item name
    itemName = cleanItemName(itemName);
    if (itemName.length < 2) continue;

    // Extract quantity if present
    const { name, quantity } = extractQuantity(itemName);

    items.push({
      id: crypto.randomUUID(),
      name,
      quantity,
      unitPrice: price / quantity,
      totalPrice: price,
    });
  }

  return items;
}

function parsePrice(priceStr: string): number {
  // Replace comma with dot and parse
  const normalized = priceStr.replace(',', '.');
  return parseFloat(normalized);
}

function cleanItemName(name: string): string {
  return name
    .replace(/^\d+\s*[@xX]\s*/, '')  // Remove quantity prefix like "2 @" or "2x"
    .replace(/\s+F$/, '')             // Remove tax indicators
    .replace(/\s+T$/, '')
    .replace(/\s+N$/, '')
    .replace(/^\*+/, '')              // Remove leading asterisks
    .replace(/\*+$/, '')              // Remove trailing asterisks
    .replace(/\s{2,}/g, ' ')          // Normalize whitespace
    .trim();
}

function extractQuantity(name: string): { name: string; quantity: number } {
  // Check for quantity patterns like "2 MILK" or "MILK x2"
  const prefixMatch = name.match(/^(\d+)\s+(.+)/);
  if (prefixMatch) {
    return {
      quantity: parseInt(prefixMatch[1]),
      name: prefixMatch[2],
    };
  }

  const suffixMatch = name.match(/(.+)\s+[xX](\d+)$/);
  if (suffixMatch) {
    return {
      quantity: parseInt(suffixMatch[2]),
      name: suffixMatch[1],
    };
  }

  return { name, quantity: 1 };
}

// Utility to recalculate receipt totals
export function recalculateReceipt(receipt: ReceiptData): ReceiptData {
  const subtotal = receipt.items.reduce((sum, item) => sum + item.totalPrice, 0);
  const total = subtotal + (receipt.tax || 0);

  return {
    ...receipt,
    subtotal,
    total,
  };
}
