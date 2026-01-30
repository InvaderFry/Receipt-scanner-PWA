import { createWorker, Worker } from 'tesseract.js';
import type { OCRResult } from '@/types';

let worker: Worker | null = null;

export async function initializeOCR(): Promise<void> {
  if (worker) return;
  
  worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
      }
    },
  });
}

export async function recognizeText(imageData: string): Promise<OCRResult> {
  if (!worker) {
    await initializeOCR();
  }

  const result = await worker!.recognize(imageData);
  
  return {
    text: result.data.text,
    confidence: result.data.confidence,
    words: result.data.words.map((word) => ({
      text: word.text,
      confidence: word.confidence,
      bbox: word.bbox,
    })),
  };
}

export async function terminateOCR(): Promise<void> {
  if (worker) {
    await worker.terminate();
    worker = null;
  }
}

// Image preprocessing for better OCR results
export function preprocessImage(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  // Convert to grayscale and increase contrast
  for (let i = 0; i < data.length; i += 4) {
    // Grayscale
    const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
    
    // Increase contrast
    const contrast = 1.5;
    const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));
    const newValue = Math.min(255, Math.max(0, factor * (avg - 128) + 128));
    
    // Threshold for binarization (makes text sharper)
    const threshold = 140;
    const finalValue = newValue > threshold ? 255 : 0;
    
    data[i] = finalValue;
    data[i + 1] = finalValue;
    data[i + 2] = finalValue;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}
