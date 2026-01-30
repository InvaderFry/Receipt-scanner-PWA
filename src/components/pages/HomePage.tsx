import { Link } from 'react-router-dom';
import { Camera, FileSpreadsheet, History, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="p-6 max-w-lg mx-auto">
      <header className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-100 mb-4">
          <FileSpreadsheet className="w-8 h-8 text-primary-600" />
        </div>
        <h1 className="text-2xl font-bold text-surface-900">Receipt Scanner</h1>
        <p className="text-surface-600 mt-2">Scan receipts, track expenses</p>
      </header>

      <div className="space-y-4 mt-8">
        <Link
          to="/scan"
          className="flex items-center gap-4 p-4 rounded-2xl bg-primary-50 border-2 border-primary-200 hover:bg-primary-100 transition-colors group"
        >
          <div className="w-12 h-12 rounded-xl bg-primary-600 flex items-center justify-center">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-surface-900">Scan Receipt</h2>
            <p className="text-sm text-surface-600">Capture and extract data</p>
          </div>
          <ArrowRight className="w-5 h-5 text-primary-600 group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          to="/history"
          className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-surface-200 hover:bg-surface-50 transition-colors group shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-surface-100 flex items-center justify-center">
            <History className="w-6 h-6 text-surface-600" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-surface-900">View History</h2>
            <p className="text-sm text-surface-600">Past receipts and exports</p>
          </div>
          <ArrowRight className="w-5 h-5 text-surface-400 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      <div className="mt-12 p-4 rounded-xl bg-white border border-surface-200 shadow-sm">
        <h3 className="text-sm font-semibold text-surface-700 mb-3">Quick Tips</h3>
        <ul className="space-y-2 text-sm text-surface-600">
          <li className="flex items-start gap-2">
            <span className="text-primary-600 font-bold">•</span>
            Flatten receipt on a dark surface
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 font-bold">•</span>
            Ensure good lighting, avoid shadows
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-600 font-bold">•</span>
            Keep camera steady when capturing
          </li>
        </ul>
      </div>
    </div>
  );
}
