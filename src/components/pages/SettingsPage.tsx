import { useState, useEffect } from 'react';
import { Link2, Check, Trash2, HelpCircle, X, Eye, EyeOff } from 'lucide-react';
import { useSettingsStore } from '@/stores';
import { db } from '@/services/storage/db';
import { googleAppsScriptAdapter } from '@/services/export/adapters/GoogleAppsScriptAdapter';

export default function SettingsPage() {
  const { settings, setSettings } = useSettingsStore();
  const [scriptUrl, setScriptUrl] = useState<string>('');
  const [secretKey, setSecretKey] = useState<string>('');
  const [showSecret, setShowSecret] = useState(false);
  const [isConfigured, setIsConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const url = await googleAppsScriptAdapter.getScriptUrl();
    const secret = await googleAppsScriptAdapter.getSecretKey();
    if (url) setScriptUrl(url);
    if (secret) setSecretKey(secret);
    setIsConfigured(!!url && !!secret);
    setIsLoading(false);
  };

  const handleSave = async () => {
    if (!scriptUrl.trim()) {
      setError('Please enter a URL');
      return;
    }

    if (!scriptUrl.includes('script.google.com')) {
      setError('URL must be a Google Apps Script web app URL');
      return;
    }

    if (!secretKey.trim()) {
      setError('Please enter your secret key');
      return;
    }

    setIsSaving(true);
    setError(null);

    const success = await googleAppsScriptAdapter.setScriptUrl(scriptUrl.trim());
    
    if (success) {
      await googleAppsScriptAdapter.setSecretKey(secretKey.trim());
      setIsConfigured(true);
    } else {
      setError('Could not connect to the script. Make sure it\'s deployed correctly.');
    }
    
    setIsSaving(false);
  };

  const handleDisconnect = async () => {
    await googleAppsScriptAdapter.removeConfig();
    setScriptUrl('');
    setSecretKey('');
    setIsConfigured(false);
  };

  return (
    <div className="p-4 max-w-lg mx-auto">
      <header className="py-4">
        <h1 className="text-xl font-semibold">Settings</h1>
      </header>

      <div className="space-y-6">
        {/* Google Sheets Connection */}
        <section className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-medium flex items-center gap-2">
              <Link2 className="w-4 h-4 text-emerald-400" />
              Google Sheets
            </h2>
            <button
              onClick={() => setShowInstructions(true)}
              className="text-zinc-500 hover:text-zinc-300"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
          </div>

          {isLoading ? (
            <div className="animate-pulse h-12 bg-zinc-800 rounded-lg" />
          ) : isConfigured ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm text-emerald-400">Connected</span>
                </div>
              </div>
              
              <p className="text-xs text-zinc-500 break-all">{scriptUrl}</p>
              
              <button
                onClick={handleDisconnect}
                className="w-full btn-ghost text-red-400 py-2"
              >
                <Trash2 className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-zinc-400">
                Enter your Google Apps Script URL and secret key.
              </p>
              
              <div>
                <label className="text-xs text-zinc-500 block mb-1">Script URL</label>
                <input
                  type="url"
                  value={scriptUrl}
                  onChange={(e) => setScriptUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/..."
                  className="w-full text-sm"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-500 block mb-1">Secret Key</label>
                <div className="relative">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    placeholder="Your secret key from the script"
                    className="w-full text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              
              {error && (
                <p className="text-sm text-red-400">{error}</p>
              )}
              
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="w-full btn-primary py-3"
              >
                {isSaving ? 'Connecting...' : 'Connect'}
              </button>
              
              <button
                onClick={() => setShowInstructions(true)}
                className="w-full btn-ghost py-2 text-sm"
              >
                How do I set this up?
              </button>
            </div>
          )}
        </section>

        {/* App Settings */}
        <section className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
          <h2 className="font-medium mb-4">Preferences</h2>
          <div className="space-y-4">
            <label className="flex items-center justify-between">
              <span className="text-sm text-zinc-400">Haptic Feedback</span>
              <input
                type="checkbox"
                checked={settings.hapticFeedback}
                onChange={(e) => {
                  setSettings({ hapticFeedback: e.target.checked });
                  db.saveSettings({ hapticFeedback: e.target.checked });
                }}
                className="w-5 h-5 rounded bg-zinc-800 border-zinc-700 text-emerald-500 focus:ring-emerald-500"
              />
            </label>
          </div>
        </section>

        {/* About */}
        <section className="text-center py-4 text-xs text-zinc-600">
          <p>Receipt Scanner PWA v1.0.0</p>
          <p className="mt-1">All data stored locally on your device</p>
        </section>
      </div>

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-zinc-950/90 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="w-full max-w-lg bg-zinc-900 rounded-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <h2 className="text-lg font-semibold">Setup Instructions</h2>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1 text-zinc-500 hover:text-zinc-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-4 overflow-auto space-y-4 text-sm">
              <p className="text-zinc-300">One-time setup (about 5 minutes):</p>
              
              <ol className="space-y-3 text-zinc-400">
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">1</span>
                  <span>Create a new Google Sheet (this will store all your receipts)</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">2</span>
                  <span>Click <strong className="text-zinc-200">Extensions → Apps Script</strong></span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">3</span>
                  <span>Delete any existing code and paste the script from the setup guide</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-xs font-medium">4</span>
                  <span><strong className="text-amber-400">Important:</strong> Change <code className="text-emerald-400">SECRET_KEY</code> in the script to your own password</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">5</span>
                  <span>Click <strong className="text-zinc-200">Deploy → New deployment</strong></span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">6</span>
                  <span>Select type: <strong className="text-zinc-200">Web app</strong></span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">7</span>
                  <span>Set "Who has access" to <strong className="text-zinc-200">Anyone</strong></span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">8</span>
                  <span>Click <strong className="text-zinc-200">Deploy</strong> and authorize when prompted</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">9</span>
                  <span>Copy the <strong className="text-zinc-200">Web App URL</strong> and enter it above</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-medium">10</span>
                  <span>Enter the same <strong className="text-zinc-200">secret key</strong> you put in the script</span>
                </li>
              </ol>

              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mt-4">
                <p className="text-amber-400 text-xs">
                  🔒 The secret key prevents anyone else from adding data to your spreadsheet, even if they find the URL.
                </p>
              </div>

              <div className="p-3 rounded-lg bg-zinc-800 mt-4">
                <p className="text-zinc-300 text-xs">
                  📋 The Apps Script code is included in the project files: <code className="text-emerald-400">google-apps-script/Code.gs</code>
                </p>
              </div>
            </div>
            
            <div className="p-4 border-t border-zinc-800">
              <button
                onClick={() => setShowInstructions(false)}
                className="w-full btn-secondary py-2"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
