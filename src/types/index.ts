// Receipt data types
export interface ReceiptItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category?: string;
}

export interface ReceiptData {
  id: string;
  storeName: string;
  receiptDate: Date;
  uploadDate: Date;
  items: ReceiptItem[];
  subtotal?: number;
  tax?: number;
  total: number;
  rawText: string;
  imageData?: string;
  confidence: number;
}

// Export adapter types
export interface ExportResult {
  success: boolean;
  message: string;
  url?: string;
  error?: string;
}

export interface ExportDestination {
  id: string;
  name: string;
  type: 'google-sheets' | 'csv' | 'excel' | 'notion' | 'custom';
  spreadsheetId?: string;
  lastUsed?: Date;
}

export interface ExportAdapter {
  name: string;
  icon: string;
  description: string;
  isConfigured(): Promise<boolean>;
  configure(): Promise<void>;
  export(data: ReceiptData, destination?: ExportDestination): Promise<ExportResult>;
  getDestinations(): Promise<ExportDestination[]>;
  createDestination?(name: string): Promise<ExportDestination>;
}

// OCR types
export interface OCRResult {
  text: string;
  confidence: number;
  words: OCRWord[];
}

export interface OCRWord {
  text: string;
  confidence: number;
  bbox: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  };
}

// App state types
export interface AppSettings {
  defaultExportAdapter: string;
  defaultDestinationId?: string;
  autoExport: boolean;
  darkMode: boolean;
  hapticFeedback: boolean;
  googleSheetsUploadMode: 'new-spreadsheet' | 'append-sheet';
}

export type ScanStatus = 'idle' | 'capturing' | 'processing' | 'reviewing' | 'exporting' | 'complete' | 'error';

// Camera types
export interface CameraConfig {
  facingMode: 'environment' | 'user';
  width: number;
  height: number;
}
