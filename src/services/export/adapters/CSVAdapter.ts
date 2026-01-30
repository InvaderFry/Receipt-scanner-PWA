import { format } from 'date-fns';
import type { ExportAdapter, ExportResult, ExportDestination, ReceiptData } from '@/types';

export const CSVAdapter: ExportAdapter = {
  name: 'CSV Download',
  icon: 'file-spreadsheet',
  description: 'Download receipt data as a CSV file',

  async isConfigured(): Promise<boolean> {
    return true; // CSV always available
  },

  async configure(): Promise<void> {
    // No configuration needed
  },

  async export(data: ReceiptData): Promise<ExportResult> {
    try {
      const csv = generateCSV(data);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // Create download link
      const link = document.createElement('a');
      const filename = `receipt_${data.storeName.replace(/\s+/g, '_')}_${format(data.receiptDate, 'yyyy-MM-dd')}.csv`;
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      return {
        success: true,
        message: `Downloaded ${filename}`,
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to export CSV',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  },

  async getDestinations(): Promise<ExportDestination[]> {
    return [
      {
        id: 'csv-download',
        name: 'Download CSV',
        type: 'csv',
      },
    ];
  },
};

function generateCSV(data: ReceiptData): string {
  const headers = [
    'Receipt Date',
    'Upload Date',
    'Store Name',
    'Item',
    'Quantity',
    'Unit Price',
    'Total Price',
  ];

  const rows: string[][] = [];
  
  // Add header row
  rows.push(headers);

  // Add item rows
  for (const item of data.items) {
    rows.push([
      format(data.receiptDate, 'yyyy-MM-dd'),
      format(data.uploadDate, 'yyyy-MM-dd'),
      data.storeName,
      item.name,
      item.quantity.toString(),
      formatCurrency(item.unitPrice),
      formatCurrency(item.totalPrice),
    ]);
  }

  // Add blank row and total
  rows.push(['', '', '', '', '', '', '']);
  rows.push([
    format(data.receiptDate, 'yyyy-MM-dd'),
    format(data.uploadDate, 'yyyy-MM-dd'),
    data.storeName,
    'RECEIPT TOTAL',
    '',
    '',
    formatCurrency(data.total),
  ]);

  // Convert to CSV string
  return rows.map((row) => row.map(escapeCSV).join(',')).join('\n');
}

function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatCurrency(value: number): string {
  return value.toFixed(2);
}
