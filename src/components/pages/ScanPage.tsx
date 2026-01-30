import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, RotateCcw, Upload, X, Loader2 } from 'lucide-react';
import { useCamera, useOCR } from '@/hooks';
import { useReceiptStore } from '@/stores';

export default function ScanPage() {
  const navigate = useNavigate();
  const { videoRef, canvasRef, isReady, error: cameraError, startCamera, stopCamera, captureImage, switchCamera } = useCamera();
  const { isProcessing, progress, error: ocrError, processImage } = useOCR();
  const { setCurrentReceipt, setCurrentImage, setStatus } = useReceiptStore();
  
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  const handleCapture = async () => {
    const image = captureImage();
    if (image) {
      setPreviewImage(image);
      setStatus('processing');
      
      const receipt = await processImage(image);
      if (receipt) {
        setCurrentReceipt(receipt);
        setCurrentImage(image);
        setStatus('reviewing');
        navigate('/review');
      } else {
        setStatus('error');
      }
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const image = event.target?.result as string;
      setPreviewImage(image);
      setStatus('processing');
      
      const receipt = await processImage(image);
      if (receipt) {
        setCurrentReceipt(receipt);
        setCurrentImage(image);
        setStatus('reviewing');
        navigate('/review');
      } else {
        setStatus('error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRetry = () => {
    setPreviewImage(null);
    setStatus('idle');
  };

  const error = cameraError || ocrError;

  return (
    <div className="h-full flex flex-col">
      <header className="p-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Scan Receipt</h1>
        <button onClick={switchCamera} className="btn-ghost p-2 rounded-full">
          <RotateCcw className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 relative mx-4 rounded-2xl overflow-hidden bg-zinc-900">
        {isProcessing ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900">
            <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
            <p className="text-zinc-400">Processing receipt...</p>
            <div className="w-48 h-2 bg-zinc-800 rounded-full mt-4 overflow-hidden">
              <div 
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : previewImage ? (
          <div className="absolute inset-0">
            <img src={previewImage} alt="Captured receipt" className="w-full h-full object-contain" />
            {error && (
              <div className="absolute inset-x-4 bottom-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                <p className="text-red-400 text-sm">{error}</p>
                <button onClick={handleRetry} className="btn-primary mt-3 w-full py-2">
                  Try Again
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            {isReady && <div className="scan-line" />}
            {cameraError && (
              <div className="absolute inset-0 flex items-center justify-center p-8">
                <div className="text-center">
                  <X className="w-12 h-12 text-red-400 mx-auto mb-4" />
                  <p className="text-zinc-400">{cameraError}</p>
                </div>
              </div>
            )}
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="p-6 flex items-center justify-center gap-4">
        <label className="btn-secondary px-6 py-3 cursor-pointer">
          <Upload className="w-5 h-5" />
          <span>Upload</span>
          <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
        </label>
        
        <button
          onClick={handleCapture}
          disabled={!isReady || isProcessing}
          className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center disabled:opacity-50 active:scale-95 transition-transform shadow-lg shadow-emerald-500/30"
        >
          <Camera className="w-7 h-7 text-zinc-950" />
        </button>

        <div className="w-24" />
      </div>
    </div>
  );
}
