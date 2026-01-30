import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Receipt, Trash2 } from 'lucide-react';
import { db } from '@/services/storage/db';
import type { ReceiptData } from '@/types';

export default function HistoryPage() {
  const [receipts, setReceipts] = useState<ReceiptData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadReceipts();
  }, []);

  const loadReceipts = async () => {
    const data = await db.getAllReceipts();
    setReceipts(data);
    setIsLoading(false);
  };

  const handleDelete = async (id: string) => {
    await db.deleteReceipt(id);
    setReceipts(receipts.filter(r => r.id !== id));
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-surface-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-lg mx-auto">
      <header className="py-4">
        <h1 className="text-xl font-semibold text-surface-900">Receipt History</h1>
        <p className="text-sm text-surface-600 mt-1">{receipts.length} receipts saved</p>
      </header>

      {receipts.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 rounded-full bg-surface-100 flex items-center justify-center mx-auto mb-4">
            <Receipt className="w-8 h-8 text-surface-400" />
          </div>
          <p className="text-surface-700 font-medium">No receipts yet</p>
          <p className="text-sm text-surface-500 mt-1">Scan your first receipt to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {receipts.map((receipt) => (
            <div
              key={receipt.id}
              className="card p-4 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-surface-900">{receipt.storeName}</h3>
                  <p className="text-sm text-surface-600">
                    {format(receipt.receiptDate, 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-primary-600">
                    ${receipt.total.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDelete(receipt.id)}
                    className="p-2 text-surface-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all rounded"
                    aria-label="Delete receipt"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="mt-3 pt-3 border-t border-surface-200">
                <p className="text-xs text-surface-500">
                  {receipt.items.length} items • Uploaded {format(receipt.uploadDate, 'MMM d, h:mm a')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
