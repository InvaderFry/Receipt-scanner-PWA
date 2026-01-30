import { format } from 'date-fns';
import { useSettingsStore } from '@/stores';
import type { ExportAdapter, ExportResult, ExportDestination, ReceiptData } from '@/types';

const SCRIPT_URL_KEY = 'google-apps-script-url';
const SECRET_KEY_KEY = 'google-apps-script-secret';

export class GoogleAppsScriptAdapter implements ExportAdapter {
  name = 'Google Sheets';
  icon = 'table';
  description = 'Send receipts to Google Sheets via Apps Script';

  async isConfigured(): Promise<boolean> {
    const url = await this.getScriptUrl();
    const secret = await this.getSecretKey();
    return !!url && !!secret;
  }

  async configure(): Promise<void> {
    // This is handled by the UI prompting for URL and secret
  }

  async setScriptUrl(url: string): Promise<boolean> {
    // Validate the URL by making a test request
    try {
      const response = await fetch(url, {
        method: 'GET',
      });
      
      if (!response.ok) {
        throw new Error('Invalid response from script');
      }
      
      const data = await response.json();
      if (!data.success) {
        throw new Error('Script returned error');
      }
      
      // Save the URL
      localStorage.setItem(SCRIPT_URL_KEY, url);
      return true;
    } catch (error) {
      console.error('Failed to validate script URL:', error);
      return false;
    }
  }

  async getScriptUrl(): Promise<string | null> {
    return localStorage.getItem(SCRIPT_URL_KEY);
  }

  async setSecretKey(secret: string): Promise<void> {
    localStorage.setItem(SECRET_KEY_KEY, secret);
  }

  async getSecretKey(): Promise<string | null> {
    return localStorage.getItem(SECRET_KEY_KEY);
  }

  async removeConfig(): Promise<void> {
    localStorage.removeItem(SCRIPT_URL_KEY);
    localStorage.removeItem(SECRET_KEY_KEY);
  }

  async export(data: ReceiptData): Promise<ExportResult> {
    const scriptUrl = await this.getScriptUrl();
    const secretKey = await this.getSecretKey();
    
    if (!scriptUrl || !secretKey) {
      return {
        success: false,
        message: 'Google Sheets not configured',
        error: 'Please add your Apps Script URL and secret key in Settings',
      };
    }

    try {
      const subtotal = data.subtotal ?? data.items.reduce((sum, item) => sum + item.totalPrice, 0);
      const tax = data.tax ?? 0;
      const total = data.total ?? subtotal + tax;
      const discounts = Math.max(0, subtotal + tax - total);
      const uploadMode = useSettingsStore.getState().settings.googleSheetsUploadMode || 'append-sheet';

      // Prepare the payload with secret key
      const payload = {
        secretKey: secretKey,
        storeName: data.storeName,
        receiptDate: format(data.receiptDate, 'yyyy-MM-dd'),
        uploadDate: format(data.uploadDate, "yyyy-MM-dd'T'HH:mm:ss"),
        items: data.items.map(item => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
        })),
        spreadsheetMode: uploadMode,
        subtotal,
        tax,
        discounts,
        total,
      };

      await fetch(scriptUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        mode: 'no-cors', // Apps Script requires this
      });

      // With no-cors, we can't read the response
      // So we assume success if no error thrown
      
      return {
        success: true,
        message: 'Receipt sent to Google Sheets!',
      };
    } catch (error) {
      return {
        success: false,
        message: 'Failed to send to Google Sheets',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async getDestinations(): Promise<ExportDestination[]> {
    const url = await this.getScriptUrl();
    const secret = await this.getSecretKey();
    if (!url || !secret) return [];
    
    return [{
      id: 'apps-script',
      name: 'Google Sheets (Apps Script)',
      type: 'google-sheets',
    }];
  }
}

export const googleAppsScriptAdapter = new GoogleAppsScriptAdapter();
