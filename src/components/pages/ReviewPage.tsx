import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Check, X, Plus, Trash2, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { useReceiptStore } from '@/stores';
import { db } from '@/services/storage/db';
import { CSVAdapter } from '@/services/export/adapters/CSVAdapter';
import { googleAppsScriptAdapter } from '@/services/export/adapters/GoogleAppsScriptAdapter';
import type { ReceiptItem } from '@/types';

export default function ReviewPage() {
  const navigate = useNavigate();
  const { currentReceipt, updateReceiptItem, addReceiptItem, removeReceiptItem, updateReceiptMeta, reset } = useReceiptStore();
  
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [isGoogleConfigured, setIsGoogleConfigured] = useState(false);

  if (!currentReceipt) {
    navigate('/scan');
    return null;
  }

  const handleSave = async () => {
    await db.saveReceipt(currentReceipt);
    const configured = await googleAppsScriptAdapter.isConfigured();
    setIsGoogleConfigured(configured);
    setShowExportOptions(true);
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    const result = await CSVAdapter.export(currentReceipt);
    setExportResult(result);
    setIsExporting(false);
    
    if (result.success) {
      await db.saveReceipt(currentReceipt);
    }
  };

  const handleExportGoogleSheets = async () => {
    setIsExporting(true);
    
    const isConfigured = await googleAppsScriptAdapter.isConfigured();
    if (!isConfigured) {
      setExportResult({
        success: false,
        message: 'Google Sheets not configured. Go to Settings to set it up.',
      });
      setIsExporting(false);
      return;
    }

    const result = await googleAppsScriptAdapter.export(currentReceipt);
    setExportResult(result);
    setIsExporting(false);

    if (result.success) {
      await db.saveReceipt(currentReceipt);
    }
  };

  const handleDiscard = () => {
    reset();
    navigate('/scan');
  };

  const handleDone = () => {
    reset();
    navigate('/');
  };

  return (
    <div className="h-full flex flex-col bg-surface-50">
      <header className="p-4 flex items-center justify-between bg-white border-b border-surface-200">
        <button 
          onClick={handleDiscard} 
          className="p-2 rounded-full text-surface-600 hover:bg-surface-100 transition-colors"
          aria-label="Discard"
        >
          <X className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-surface-900">Review Receipt</h1>
        <button 
          onClick={handleSave} 
          className="p-2 rounded-full text-primary-600 hover:bg-primary-50 transition-colors"
          aria-label="Save"
        >
          <Check className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 overflow-auto p-4 space-y-6">
        {/* Store & Date */}
        <div className="card p-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-surface-500 uppercase tracking-wide">Store Name</label>
            <input
              type="text"
              value={currentReceipt.storeName}
              onChange={(e) => updateReceiptMeta({ storeName: e.target.value })}
              className="w-full mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-surface-500 uppercase tracking-wide">Receipt Date</label>
            <input
              type="date"
              value={format(currentReceipt.receiptDate, 'yyyy-MM-dd')}
              onChange={(e) => updateReceiptMeta({ receiptDate: new Date(e.target.value) })}
              className="w-full mt-1"
            />
          </div>
        </div>

        {/* Items */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <label className="text-xs font-medium text-surface-500 uppercase tracking-wide">Items</label>
            <button onClick={addReceiptItem} className="btn-ghost text-primary-600 text-sm px-2 py-1">
              <Plus className="w-4 h-4" />
              Add Item
            </button>
          </div>
          
          <div className="space-y-2">
            {currentReceipt.items.map((item) => (
              <ItemRow 
                key={item.id} 
                item={item} 
                onUpdate={(updates) => updateReceiptItem(item.id, updates)}
                onRemove={() => removeReceiptItem(item.id)}
              />
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="card p-4">
          <div className="flex justify-between items-center">
            <span className="text-surface-600 font-medium">Total</span>
            <span className="text-2xl font-mono font-bold text-primary-600">
              ${currentReceipt.total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Confidence */}
        <div className="text-center text-xs text-surface-500">
          OCR Confidence: {currentReceipt.confidence.toFixed(0)}%
        </div>
      </div>

      {/* Export Options Modal */}
      {showExportOptions && (
        <div className="fixed inset-0 bg-surface-900/50 backdrop-blur-sm flex items-end justify-center z-50">
          <div className="w-full max-w-lg bg-white rounded-t-3xl p-6 animate-slide-up shadow-xl">
            <h2 className="text-lg font-semibold text-surface-900 mb-4">Export Receipt</h2>
            
            {exportResult ? (
              <div className={`p-4 rounded-xl mb-4 ${exportResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                <p className={exportResult.success ? 'text-green-700 font-medium' : 'text-red-700 font-medium'}>
                  {exportResult.message}
                </p>
              </div>
            ) : null}

            <div className="space-y-3">
              <button
                onClick={handleExportCSV}
                disabled={isExporting}
                className="w-full btn-secondary py-3"
              >
                {isExporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                Download CSV
              </button>

              <button
                onClick={handleExportGoogleSheets}
                disabled={isExporting}
                className="w-full btn-primary py-3"
              >
                {isExporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileSpreadsheet className="w-5 h-5" />}
                Export to Google Sheets
              </button>

              {!isGoogleConfigured && (
                <p className="text-xs text-surface-500 text-center">
                  Set up Google Sheets in Settings first
                </p>
              )}
            </div>

            <button onClick={handleDone} className="w-full btn-ghost py-3 mt-4 text-surface-600">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemRow({ item, onUpdate, onRemove }: { 
  item: ReceiptItem; 
  onUpdate: (updates: Partial<ReceiptItem>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-50 border border-surface-200">
      <input
        type="text"
        value={item.name}
        onChange={(e) => onUpdate({ name: e.target.value })}
        placeholder="Item name"
        className="flex-1 bg-transparent border-none p-0 text-sm text-surface-900 placeholder:text-surface-400"
      />
      <input
        type="number"
        value={item.totalPrice}
        onChange={(e) => onUpdate({ totalPrice: parseFloat(e.target.value) || 0 })}
        step="0.01"
        className="w-24 text-right bg-transparent border-none p-0 text-sm font-mono text-surface-900"
      />
      <button 
        onClick={onRemove} 
        className="p-1.5 text-surface-400 hover:text-red-600 transition-colors rounded"
        aria-label="Remove item"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
