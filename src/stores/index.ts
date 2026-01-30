import { create } from 'zustand';
import type { ReceiptData, ScanStatus, AppSettings, ExportDestination } from '@/types';

interface ReceiptState {
  // Current scan state
  status: ScanStatus;
  currentReceipt: ReceiptData | null;
  currentImage: string | null;
  error: string | null;

  // Actions
  setStatus: (status: ScanStatus) => void;
  setCurrentReceipt: (receipt: ReceiptData | null) => void;
  setCurrentImage: (image: string | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;

  // Receipt editing
  updateReceiptItem: (itemId: string, updates: Partial<ReceiptData['items'][0]>) => void;
  addReceiptItem: () => void;
  removeReceiptItem: (itemId: string) => void;
  updateReceiptMeta: (updates: Partial<Pick<ReceiptData, 'storeName' | 'receiptDate' | 'total'>>) => void;
}

export const useReceiptStore = create<ReceiptState>((set, get) => ({
  status: 'idle',
  currentReceipt: null,
  currentImage: null,
  error: null,

  setStatus: (status) => set({ status }),
  setCurrentReceipt: (receipt) => set({ currentReceipt: receipt }),
  setCurrentImage: (image) => set({ currentImage: image }),
  setError: (error) => set({ error, status: error ? 'error' : get().status }),
  
  reset: () => set({
    status: 'idle',
    currentReceipt: null,
    currentImage: null,
    error: null,
  }),

  updateReceiptItem: (itemId, updates) => {
    const { currentReceipt } = get();
    if (!currentReceipt) return;

    const items = currentReceipt.items.map((item) =>
      item.id === itemId ? { ...item, ...updates } : item
    );

    // Recalculate total
    const total = items.reduce((sum, item) => sum + item.totalPrice, 0);

    set({
      currentReceipt: { ...currentReceipt, items, total },
    });
  },

  addReceiptItem: () => {
    const { currentReceipt } = get();
    if (!currentReceipt) return;

    const newItem = {
      id: crypto.randomUUID(),
      name: '',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
    };

    set({
      currentReceipt: {
        ...currentReceipt,
        items: [...currentReceipt.items, newItem],
      },
    });
  },

  removeReceiptItem: (itemId) => {
    const { currentReceipt } = get();
    if (!currentReceipt) return;

    const items = currentReceipt.items.filter((item) => item.id !== itemId);
    const total = items.reduce((sum, item) => sum + item.totalPrice, 0);

    set({
      currentReceipt: { ...currentReceipt, items, total },
    });
  },

  updateReceiptMeta: (updates) => {
    const { currentReceipt } = get();
    if (!currentReceipt) return;

    set({
      currentReceipt: { ...currentReceipt, ...updates },
    });
  },
}));

// Settings store
interface SettingsState {
  settings: AppSettings;
  destinations: ExportDestination[];
  isLoading: boolean;

  setSettings: (settings: Partial<AppSettings>) => void;
  setDestinations: (destinations: ExportDestination[]) => void;
  addDestination: (destination: ExportDestination) => void;
  removeDestination: (id: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: {
    defaultExportAdapter: 'csv',
    autoExport: false,
    darkMode: true,
    hapticFeedback: true,
    googleSheetsUploadMode: 'append-sheet',
  },
  destinations: [],
  isLoading: true,

  setSettings: (updates) => set({ settings: { ...get().settings, ...updates } }),
  setDestinations: (destinations) => set({ destinations }),
  addDestination: (destination) => set({ destinations: [...get().destinations, destination] }),
  removeDestination: (id) => set({ destinations: get().destinations.filter((d) => d.id !== id) }),
  setLoading: (isLoading) => set({ isLoading }),
}));
