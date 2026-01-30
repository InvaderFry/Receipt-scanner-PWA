import { Link } from 'react-router-dom';
import { Camera, FileSpreadsheet, History, ArrowRight } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="p-6 max-w-lg mx-auto">
      <header className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 mb-4">
          <FileSpreadsheet className="w-8 h-8 text-emerald-400" />
        </div>
        <h1 className="text-2xl font-bold text-zinc-100">Receipt Scanner</h1>
        <p className="text-zinc-500 mt-2">Scan receipts, track expenses</p>
      </header>

      <div className="space-y-4 mt-8">
        <Link
          to="/scan"
          className="flex items-center gap-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500 flex items-center justify-center">
            <Camera className="w-6 h-6 text-zinc-950" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-zinc-100">Scan Receipt</h2>
            <p className="text-sm text-zinc-500">Capture and extract data</p>
          </div>
          <ArrowRight className="w-5 h-5 text-emerald-400 group-hover:translate-x-1 transition-transform" />
        </Link>

        <Link
          to="/history"
          className="flex items-center gap-4 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 transition-colors group"
        >
          <div className="w-12 h-12 rounded-xl bg-zinc-800 flex items-center justify-center">
            <History className="w-6 h-6 text-zinc-400" />
          </div>
          <div className="flex-1">
            <h2 className="font-semibold text-zinc-100">View History</h2>
            <p className="text-sm text-zinc-500">Past receipts and exports</p>
          </div>
          <ArrowRight className="w-5 h-5 text-zinc-500 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      <div className="mt-12 p-4 rounded-xl bg-zinc-900/50 border border-zinc-800">
        <h3 className="text-sm font-medium text-zinc-400 mb-3">Quick Tips</h3>
        <ul className="space-y-2 text-sm text-zinc-500">
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">•</span>
            Flatten receipt on a dark surface
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">•</span>
            Ensure good lighting, avoid shadows
          </li>
          <li className="flex items-start gap-2">
            <span className="text-emerald-400">•</span>
            Keep camera steady when capturing
          </li>
        </ul>
      </div>
    </div>
  );
}
