import fs from 'fs';
import path from 'path';
import { extractText, getDocumentProxy } from 'unpdf';
import { createWorker } from 'tesseract.js';

const TESS_LANG_PATH = path.resolve(process.cwd(), 'node_modules/@tesseract.js-data/eng/4.0.0');
const TESS_CACHE_PATH = path.resolve(process.cwd(), 'data/tesseract-cache');
fs.mkdirSync(TESS_CACHE_PATH, { recursive: true });

export interface FileExtractionOutput {
  text: string;
  method: 'pdf-text' | 'ocr-image' | 'fallback';
  warning?: string;
}

export async function extractTextFromUploadedFile(
  buffer: Buffer,
  mimeType: string,
  originalName: string
): Promise<FileExtractionOutput> {
  const ext = path.extname(originalName).toLowerCase();

  if (mimeType === 'application/pdf' || ext === '.pdf') {
    try {
      const pdf = await getDocumentProxy(new Uint8Array(buffer));
      const { text } = await extractText(pdf, { mergePages: true });
      const cleaned = String(text ?? '').trim();
      if (cleaned.length >= 12) {
        return { text: cleaned, method: 'pdf-text' };
      }
      return {
        text: cleaned,
        method: 'pdf-text',
        warning:
          'This PDF appears to be a scanned or image-only PDF with minimal embedded text. Please review and complete any missing fields manually.',
      };
    } catch (err) {
      return {
        text: '',
        method: 'fallback',
        warning: `Unable to parse PDF structure cleanly (${err instanceof Error ? err.message : 'corrupted file'}). You can enter details manually.`,
      };
    }
  }

  if (
    mimeType === 'image/png' ||
    mimeType === 'image/jpeg' ||
    mimeType === 'image/jpg' ||
    ext === '.png' ||
    ext === '.jpg' ||
    ext === '.jpeg'
  ) {
    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      worker = await createWorker('eng', 1, {
        langPath: TESS_LANG_PATH,
        cachePath: TESS_CACHE_PATH,
        gzip: true,
        logger: () => {},
      });
      const result = await worker.recognize(buffer);
      const text = (result?.data?.text ?? '').trim();
      if (text.length > 0) {
        return { text, method: 'ocr-image' };
      }
      return {
        text: '',
        method: 'ocr-image',
        warning: 'OCR detected no readable text in this image. Please verify image clarity or enter details manually.',
      };
    } catch (err) {
      return {
        text: '',
        method: 'fallback',
        warning: `Image OCR could not complete (${err instanceof Error ? err.message : 'unreadable image'}). Please enter details manually.`,
      };
    } finally {
      if (worker) {
        await worker.terminate().catch(() => {});
      }
    }
  }

  return {
    text: '',
    method: 'fallback',
    warning: 'Unsupported file format for automated text extraction.',
  };
}
