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
        <div className="animate-pulse text-zinc-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-lg mx-auto">
      <header className="py-4">
        <h1 className="text-xl font-semibold">Receipt History</h1>
        <p className="text-sm text-zinc-500 mt-1">{receipts.length} receipts saved</p>
      </header>

      {receipts.length === 0 ? (
        <div className="text-center py-16">
          <Receipt className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
          <p className="text-zinc-500">No receipts yet</p>
          <p className="text-sm text-zinc-600 mt-1">Scan your first receipt to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {receipts.map((receipt) => (
            <div
              key={receipt.id}
              className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 group"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-zinc-100">{receipt.storeName}</h3>
                  <p className="text-sm text-zinc-500">
                    {format(receipt.receiptDate, 'MMM d, yyyy')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-emerald-400">
                    ${receipt.total.toFixed(2)}
                  </span>
                  <button
                    onClick={() => handleDelete(receipt.id)}
                    className="p-2 text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="mt-3 pt-3 border-t border-zinc-800">
                <p className="text-xs text-zinc-600">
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
