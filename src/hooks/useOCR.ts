import { useState, useCallback, useRef } from 'react';
import { recognizeText, initializeOCR } from '@/services/ocr/tesseract';
import { parseReceipt } from '@/services/parser/ReceiptParser';
import type { ReceiptData, OCRResult } from '@/types';

interface UseOCRReturn {
  isProcessing: boolean;
  progress: number;
  error: string | null;
  processImage: (imageData: string) => Promise<ReceiptData | null>;
  reset: () => void;
}

export function useOCR(): UseOCRReturn {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);

  const processImage = useCallback(async (imageData: string): Promise<ReceiptData | null> => {
    setIsProcessing(true);
    setProgress(0);
    setError(null);
    abortRef.current = false;

    try {
      // Initialize OCR (loads model if needed)
      setProgress(10);
      await initializeOCR();

      if (abortRef.current) return null;
      setProgress(30);

      // Run OCR
      const ocrResult: OCRResult = await recognizeText(imageData);

      if (abortRef.current) return null;
      setProgress(80);

      // Check for low confidence
      if (ocrResult.confidence < 30) {
        throw new Error('Could not read receipt clearly. Please try again with better lighting.');
      }

      // Parse receipt data
      const receiptData = parseReceipt(ocrResult);
      receiptData.imageData = imageData;

      setProgress(100);
      return receiptData;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process image';
      setError(message);
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const reset = useCallback(() => {
    abortRef.current = true;
    setIsProcessing(false);
    setProgress(0);
    setError(null);
  }, []);

  return {
    isProcessing,
    progress,
    error,
    processImage,
    reset,
  };
}
