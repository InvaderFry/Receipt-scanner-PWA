import Dexie, { Table } from 'dexie';
import type { ReceiptData, ExportDestination, AppSettings } from '@/types';

// Extend ReceiptData for storage (dates as numbers)
interface StoredReceipt extends Omit<ReceiptData, 'receiptDate' | 'uploadDate'> {
  receiptDate: number;
  uploadDate: number;
}

class ReceiptDatabase extends Dexie {
  receipts!: Table<StoredReceipt>;
  destinations!: Table<ExportDestination>;
  settings!: Table<AppSettings & { id: string }>;
  pendingExports!: Table<{ id: string; receiptId: string; destinationId: string; createdAt: number }>;

  constructor() {
    super('ReceiptScannerDB');
    
    this.version(1).stores({
      receipts: 'id, storeName, receiptDate, uploadDate',
      destinations: 'id, type, name, lastUsed',
      settings: 'id',
      pendingExports: 'id, receiptId, destinationId, createdAt',
    });
  }

  // Receipt methods
  async saveReceipt(receipt: ReceiptData): Promise<string> {
    const stored: StoredReceipt = {
      ...receipt,
      receiptDate: receipt.receiptDate.getTime(),
      uploadDate: receipt.uploadDate.getTime(),
    };
    await this.receipts.put(stored);
    return receipt.id;
  }

  async getReceipt(id: string): Promise<ReceiptData | undefined> {
    const stored = await this.receipts.get(id);
    if (!stored) return undefined;
    return {
      ...stored,
      receiptDate: new Date(stored.receiptDate),
      uploadDate: new Date(stored.uploadDate),
    };
  }

  async getAllReceipts(): Promise<ReceiptData[]> {
    const stored = await this.receipts.orderBy('uploadDate').reverse().toArray();
    return stored.map((r) => ({
      ...r,
      receiptDate: new Date(r.receiptDate),
      uploadDate: new Date(r.uploadDate),
    }));
  }

  async deleteReceipt(id: string): Promise<void> {
    await this.receipts.delete(id);
  }

  // Destination methods
  async saveDestination(destination: ExportDestination): Promise<void> {
    await this.destinations.put(destination);
  }

  async getDestinations(type?: ExportDestination['type']): Promise<ExportDestination[]> {
    if (type) {
      return this.destinations.where('type').equals(type).toArray();
    }
    return this.destinations.toArray();
  }

  async deleteDestination(id: string): Promise<void> {
    await this.destinations.delete(id);
  }

  // Settings methods
  async getSettings(): Promise<AppSettings> {
    const settings = await this.settings.get('app-settings');
    return settings ?? {
      id: 'app-settings',
      defaultExportAdapter: 'csv',
      autoExport: false,
      darkMode: true,
      hapticFeedback: true,
      googleSheetsUploadMode: 'append-sheet',
    };
  }

  async saveSettings(settings: Partial<AppSettings>): Promise<void> {
    const current = await this.getSettings();
    await this.settings.put({ ...current, ...settings, id: 'app-settings' });
  }

  // Pending exports (for offline queue)
  async queueExport(receiptId: string, destinationId: string): Promise<void> {
    await this.pendingExports.put({
      id: crypto.randomUUID(),
      receiptId,
      destinationId,
      createdAt: Date.now(),
    });
  }

  async getPendingExports(): Promise<{ id: string; receiptId: string; destinationId: string }[]> {
    return this.pendingExports.orderBy('createdAt').toArray();
  }

  async removePendingExport(id: string): Promise<void> {
    await this.pendingExports.delete(id);
  }
}

export const db = new ReceiptDatabase();
