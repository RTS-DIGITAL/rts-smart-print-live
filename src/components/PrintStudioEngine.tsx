import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { A4_MM, A4_300DPI_PX, LAYOUTS, Slot } from '@/lib/printLayouts';
import PinCropper from '@/components/PinCropper';
import { Point, warpPerspective } from '@/lib/perspectiveWarp';
import {
  UploadCloud,
  FileText,
  UserSquare,
  Camera,
  Printer,
  Trash2,
  Plus,
  Minus,
  Scissors,
  RotateCw,
  RotateCcw,
  Sun,
  Eye,
  Check,
  Lock,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const CROPPER_CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css';
const CROPPER_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js';
const PDFLIB_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
const HEIC2ANY_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js';
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MM_TO_PT = 72 / 25.4;

const DEFAULT_PINS: [Point, Point, Point, Point] = [
  { x: 0.05, y: 0.05 },
  { x: 0.95, y: 0.05 },
  { x: 0.95, y: 0.95 },
  { x: 0.05, y: 0.95 },
];

const DOC_SLOTS: Record<1 | 2 | 4, Slot[]> = {
  1: [{ x: 10, y: 10, w: 190, h: 277 }],
  2: [
    { x: 10, y: 10, w: 190, h: 133 },
    { x: 10, y: 153, w: 190, h: 133 },
  ],
  4: [
    { x: 10, y: 10, w: 93, h: 133 },
    { x: 107, y: 10, w: 93, h: 133 },
    { x: 10, y: 153, w: 93, h: 133 },
    { x: 107, y: 153, w: 93, h: 133 },
  ],
};

export interface PrintStudioShop {
  id: string;
  name: string;
  slug: string;
  auto_print_enabled: boolean;
  target_printer_name?: string | null;
  photo_printer_name?: string | null;
  duplex_supported?: boolean;
  id_card_enabled?: boolean;
  passport_enabled?: boolean;
  scan_pdf_enabled?: boolean;
  half_a4_enabled?: boolean;
  plan_direct_print_allowed?: boolean;
  plan_id_card_allowed?: boolean;
  plan_passport_allowed?: boolean;
  plan_scan_pdf_allowed?: boolean;
  plan_duplex_allowed?: boolean;
  plan_half_a4_allowed?: boolean;
  id_card_bw_price?: number | null;
  id_card_color_price?: number | null;
  passport_bw_price?: number | null;
  passport_color_price?: number | null;
}

export interface PrintStudioPricingRule {
  paper_size: string;
  is_color: boolean;
  is_double_sided: boolean;
  price_per_page: number;
}

interface PrintStudioEngineProps {
  mode: 'counter_direct';
  shop: PrintStudioShop;
  pricingRules: PrintStudioPricingRule[];
  onClose: () => void;
  onUpgradeRequired: () => void;
  onJobQueued: (orderNumber: string, fileCount: number) => void;
}

type StudioLayoutType =
  | 'fit_a4'
  | 'duplex_a4'
  | 'id_card'
  | 'half_a4'
  | 'grid_4'
  | 'passport_4'
  | 'passport_8';
type OrientationMode = 'auto' | 'portrait' | 'landscape';

interface StudioItem {
  id: string;
  file: File;
  originalFile: File;
  backOriginalFile?: File | null;
  croppedFrontBlob?: Blob | null;
  croppedBackBlob?: Blob | null;
  fileKind: 'pdf' | 'image';
  name: string;
  totalPdfPages: number;
  pages: number;
  copies: number;
  isColor: boolean;
  isDoubleSided: boolean;
  paperSize: string;
  layoutMode: StudioLayoutType;
  pageRangeText: string;
  hasBackImage?: boolean;
}

function fitInside(srcW: number, srcH: number, boxW: number, boxH: number) {
  const safeW = Math.max(1, srcW);
  const safeH = Math.max(1, srcH);
  const s = Math.min(boxW / safeW, boxH / safeH);
  const w = safeW * s;
  const h = safeH * s;
  return { w, h, dx: (boxW - w) / 2, dy: (boxH - h) / 2 };
}

function parsePageRange(range: string, max: number): number[] {
  const set = new Set<number>();
  for (const part of range.split(',').map((p) => p.trim()).filter(Boolean)) {
    const [a, b] = part.split('-').map((n) => parseInt(n, 10));
    const end = part.includes('-') ? b : a;
    if (!isNaN(a) && !isNaN(end)) {
      for (let p = Math.max(1, a); p <= Math.min(max, end); p++) {
        set.add(p - 1);
      }
    }
  }
  return set.size ? [...set].sort((x, y) => x - y) : Array.from({ length: max }, (_, i) => i);
}

function slotSpec(layout: StudioLayoutType, hasBack: boolean) {
  if (layout === 'id_card') return hasBack ? LAYOUTS.id_card_pair : LAYOUTS.id_card_single;
  if (layout === 'half_a4') return LAYOUTS.half_page_pair;
  if (layout === 'grid_4') return LAYOUTS.grid_4;
  if (layout === 'passport_4') return LAYOUTS.passport_4;
  if (layout === 'passport_8') return LAYOUTS.passport_8;
  return null;
}

function loadImageElement(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function loadCropperAssets(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!document.querySelector(`link[href="${CROPPER_CSS_URL}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CROPPER_CSS_URL;
      document.head.appendChild(link);
    }
    if ((window as any).Cropper) {
      resolve(true);
      return;
    }
    const existing = document.querySelector(`script[src="${CROPPER_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean((window as any).Cropper)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = CROPPER_JS_URL;
    script.onload = () => resolve(Boolean((window as any).Cropper));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function loadPdfLibAsset(): Promise<any> {
  return new Promise((resolve) => {
    if ((window as any).PDFLib) {
      resolve((window as any).PDFLib);
      return;
    }
    const existing = document.querySelector(`script[src="${PDFLIB_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve((window as any).PDFLib));
      existing.addEventListener('error', () => resolve(null));
      return;
    }
    const script = document.createElement('script');
    script.src = PDFLIB_JS_URL;
    script.onload = () => resolve((window as any).PDFLib);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

function loadHeic2AnyAsset(): Promise<any> {
  return new Promise((resolve) => {
    if ((window as any).heic2any) {
      resolve((window as any).heic2any);
      return;
    }
    const existing = document.querySelector(`script[src="${HEIC2ANY_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve((window as any).heic2any));
      existing.addEventListener('error', () => resolve(null));
      return;
    }
    const script = document.createElement('script');
    script.src = HEIC2ANY_JS_URL;
    script.onload = () => resolve((window as any).heic2any);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

async function detectFileKind(file: File): Promise<'pdf' | 'image' | 'heic' | 'invalid'> {
  try {
    const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) return 'pdf';
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image';
    if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image';
    if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
      if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand)) return 'heic';
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.heic') || lower.endsWith('.heif')) return 'heic';
    return 'invalid';
  } catch {
    return 'invalid';
  }
}

async function convertHeicIfNeeded(file: File): Promise<File> {
  if ((await detectFileKind(file)) !== 'heic') return file;
  const jpgName = file.name.replace(/\.[^/.]+$/, '.jpg');
  try {
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bmp.width;
      canvas.height = bmp.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(bmp, 0, 0);
        const blob: Blob | null = await new Promise((res) => canvas.toBlob((b) => res(b), 'image/jpeg', 0.92));
        if (blob) return new File([blob], jpgName, { type: 'image/jpeg' });
      }
    }
  } catch {
    // Fallback to heic2any
  }
  const heic2any = await loadHeic2AnyAsset();
  if (!heic2any) throw new Error('Could not convert HEIC photo.');
  const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
  const blob = Array.isArray(converted) ? converted[0] : converted;
  return new File([blob], jpgName, { type: 'image/jpeg' });
}

async function compressLargeImage(file: File): Promise<File> {
  if (file.size <= 1.8 * 1024 * 1024) return file;
  try {
    const img = await loadImageElement(file);
    const maxDim = 2500;
    const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((res) => canvas.toBlob((b) => res(b), 'image/jpeg', 0.92));
    return blob && blob.size < file.size
      ? new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), { type: 'image/jpeg' })
      : file;
  } catch {
    return file;
  }
}

async function rotateImagePhysically(src: File | Blob, deg: number, name: string): Promise<File> {
  const img = await loadImageElement(src);
  const rad = ((deg % 360) * Math.PI) / 180;
  const is90 = Math.abs(deg) % 180 === 90;
  const canvas = document.createElement('canvas');
  canvas.width = is90 ? img.height : img.width;
  canvas.height = is90 ? img.width : img.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
  }
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Rotate failed'))), 'image/jpeg', 0.94)
  );
  return new File([blob], name, { type: 'image/jpeg' });
}

function buildA4PdfFromJpegPureJs(jpegBytes: Uint8Array, w: number, h: number): Blob {
  const enc = new TextEncoder();
  const pageW = 595.28;
  const pageH = 841.89;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let off = 0;
  const push = (b: Uint8Array) => { chunks.push(b); off += b.length; };
  const pushStr = (s: string) => push(enc.encode(s));
  const mark = (n: number) => { offsets[n] = off; };

  pushStr('%PDF-1.4\n');
  mark(1); pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  mark(2); pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  mark(3); pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`);
  mark(4); pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
  push(jpegBytes); pushStr('\nendstream\nendobj\n');
  const cmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const cmdBytes = enc.encode(cmd);
  mark(5); pushStr(`5 0 obj\n<< /Length ${cmdBytes.length} >>\nstream\n`);
  push(cmdBytes); pushStr('\nendstream\nendobj\n');
  const xref = off;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) pushStr(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`);
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

async function buildPdfFromJpegBlobs(blobs: Blob[]): Promise<Blob> {
  const PDFLib = await loadPdfLibAsset();
  if (!PDFLib?.PDFDocument) {
    const firstBytes = new Uint8Array(await blobs[0].arrayBuffer());
    return buildA4PdfFromJpegPureJs(firstBytes, A4_300DPI_PX.w, A4_300DPI_PX.h);
  }
  const doc = await PDFLib.PDFDocument.create();
  const pageW = 595.28;
  const pageH = 841.89;
  for (const b of blobs) {
    const bytes = new Uint8Array(await b.arrayBuffer());
    const page = doc.addPage([pageW, pageH]);
    const jpg = await doc.embedJpg(bytes);
    page.drawImage(jpg, { x: 0, y: 0, width: pageW, height: pageH });
  }
  const out = await doc.save();
  return new Blob([new Uint8Array(out)], { type: 'application/pdf' });
}

async function buildPdfFromRange(srcBytes: ArrayBuffer, pageIndexes: number[], perSheet: 1 | 2 | 4): Promise<Uint8Array> {
  const PDFLib = await loadPdfLibAsset();
  if (!PDFLib?.PDFDocument) throw new Error('PDF layout engine failed to load.');
  const { PDFDocument, PageSizes } = PDFLib;
  const src = await PDFDocument.load(srcBytes);
  const out = await PDFDocument.create();
  const valid = pageIndexes.filter((i) => i >= 0 && i < src.getPageCount());
  const embedded = await out.embedPages(valid.map((i) => src.getPage(i)));
  const slots = DOC_SLOTS[perSheet];
  const pageH = PageSizes.A4[1];

  for (let start = 0; start < embedded.length; start += perSheet) {
    const sheet = out.addPage(PageSizes.A4);
    for (let k = 0; k < perSheet && start + k < embedded.length; k++) {
      const ep = embedded[start + k];
      const slot = slots[k];
      const { width, height } = ep.scale(1);
      const boxW = slot.w * MM_TO_PT;
      const boxH = slot.h * MM_TO_PT;
      const s = Math.min(boxW / Math.max(1, width), boxH / Math.max(1, height));
      const w = width * s;
      const h = height * s;
      const x = slot.x * MM_TO_PT + (boxW - w) / 2;
      const yTop = slot.y * MM_TO_PT + (boxH - h) / 2;
      sheet.drawPage(ep, { x, y: pageH - yTop - h, width: w, height: h });
    }
  }
  return out.save();
}

function applyPixelAdjust(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brightnessPct: number,
  contrastPct: number,
  grayscale: boolean
) {
  if (brightnessPct === 100 && contrastPct === 100 && !grayscale) return;
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const bFactor = brightnessPct / 100;
    const cFactor = contrastPct / 100;
    const intercept = 128 * (1 - cFactor);
    for (let i = 0; i < data.length; i += 4) {
      const r = Math.max(0, Math.min(255, data[i] * bFactor * cFactor + intercept));
      const g = Math.max(0, Math.min(255, data[i + 1] * bFactor * cFactor + intercept));
      const b = Math.max(0, Math.min(255, data[i + 2] * bFactor * cFactor + intercept));
      if (grayscale) {
        const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        data[i] = data[i + 1] = data[i + 2] = gray;
      } else {
        data[i] = r; data[i + 1] = g; data[i + 2] = b;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore edge cases
  }
}

export const PrintStudioEngine: React.FC<PrintStudioEngineProps> = ({
  shop,
  pricingRules,
  onClose,
  onUpgradeRequired,
  onJobQueued
}) => {
  const [items, setItems] = useState<StudioItem[]>([]);
  const [tokenNote, setTokenNote] = useState('');
  const [printerOverride, setPrinterOverride] = useState<string>(shop.target_printer_name || 'Microsoft Print to PDF');
  const [processing, setProcessing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<{ name: string; url: string; kind: 'pdf' | 'image' } | null>(null);
  const [showAppliedConfirm, setShowAppliedConfirm] = useState(false);
  const [showOrderSummaryConfirm, setShowOrderSummaryConfirm] = useState(false);

  const [editingItem, setEditingItem] = useState<StudioItem | null>(null);
  const [studioLayout, setStudioLayout] = useState<StudioLayoutType>('fit_a4');
  const [orientationMode, setOrientationMode] = useState<OrientationMode>('auto');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [activeCropSide, setActiveCropSide] = useState<'front' | 'back'>('front');
  const [cropperUrl, setCropperUrl] = useState<string | null>(null);
  const [croppedFrontBlob, setCroppedFrontBlob] = useState<Blob | null>(null);
  const [croppedBackBlob, setCroppedBackBlob] = useState<Blob | null>(null);
  const [freeCropMode, setFreeCropMode] = useState(true);
  const [pinCropMode, setPinCropMode] = useState(false);
  const [frontPins, setFrontPins] = useState<[Point, Point, Point, Point]>(DEFAULT_PINS);
  const [backPins, setBackPins] = useState<[Point, Point, Point, Point]>(DEFAULT_PINS);
  const [brightness, setBrightness] = useState(105);
  const [contrast, setContrast] = useState(110);
  const [isCropperReady, setIsCropperReady] = useState(false);
  const [cropToast, setCropToast] = useState<string | null>(null);
  const [applyingStudio, setApplyingStudio] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const studioFrontInputRef = useRef<HTMLInputElement>(null);
  const studioBackInputRef = useRef<HTMLInputElement>(null);
  const cropperImgRef = useRef<HTMLImageElement>(null);
  const cropperRef = useRef<any>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewBackCanvasRef = useRef<HTMLCanvasElement>(null);

  const isDirectAllowed = shop.plan_direct_print_allowed !== false;
  const allowId = shop.plan_id_card_allowed !== false && shop.id_card_enabled !== false;
  const allowPassport = shop.plan_passport_allowed !== false && shop.passport_enabled !== false;
  const allowScan = shop.plan_scan_pdf_allowed !== false && shop.scan_pdf_enabled !== false;
  const allowHalfA4 = shop.plan_half_a4_allowed !== false && shop.half_a4_enabled !== false;
  const allowDuplex = shop.plan_duplex_allowed !== false && (shop.duplex_supported ?? true);

  useEffect(() => {
    return () => {
      if (previewData?.url) URL.revokeObjectURL(previewData.url);
    };
  }, [previewData]);

  const openPreview = (it: StudioItem) => {
    if (previewData?.url) URL.revokeObjectURL(previewData.url);
    const url = URL.createObjectURL(it.file);
    const kind: 'pdf' | 'image' =
      it.file.type === 'application/pdf' || it.file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image';
    setPreviewData({ name: it.name, url, kind });
  };

  const getPdfPageCount = async (file: File): Promise<number> => {
    try {
      const buf = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
      return Math.max(1, pdf.numPages || 1);
    } catch {
      return 1;
    }
  };

  const openStudioForItem = (item: StudioItem, preloadedBack?: File | null) => {
    setEditingItem(item);
    setFrontFile(item.originalFile);
    let back = preloadedBack !== undefined ? preloadedBack : item.backOriginalFile || null;
    if (!back && (item.layoutMode === 'id_card' || item.layoutMode === 'half_a4' || item.layoutMode === 'duplex_a4')) {
      const candidate = items.find((other) => other.id !== item.id && other.fileKind === 'image' && !other.backOriginalFile);
      if (candidate) {
        back = candidate.originalFile;
        setItems((prev) => prev.filter((x) => x.id !== candidate.id));
      }
    }
    setBackFile(back);
    setCroppedFrontBlob(item.croppedFrontBlob || null);
    setCroppedBackBlob(item.croppedBackBlob || null);
    setStudioLayout(item.layoutMode);
    setActiveCropSide('front');
    setPinCropMode(false);
    setFrontPins(DEFAULT_PINS);
    setBackPins(DEFAULT_PINS);
    setOrientationMode('auto');
    setBrightness(105);
    setContrast(110);
  };

  const handleFilesPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files;
    if (!picked || picked.length === 0) return;
    setProcessing(true);
    setErrorMsg(null);
    const addedImages: StudioItem[] = [];
    const addedPdfs: StudioItem[] = [];

    try {
      for (let i = 0; i < picked.length; i++) {
        const raw = picked[i];
        if (raw.size > MAX_FILE_SIZE_BYTES) {
          setErrorMsg(`"${raw.name}" exceeds 10 MB.`);
          continue;
        }
        const kind = await detectFileKind(raw);
        if (kind === 'invalid') {
          setErrorMsg(`"${raw.name}" is not a supported PDF/JPG/PNG/HEIC file.`);
          continue;
        }
        const converted = kind === 'heic' ? await convertHeicIfNeeded(raw) : raw;
        const fileKind: 'pdf' | 'image' = kind === 'pdf' ? 'pdf' : 'image';
        const processed = fileKind === 'image' ? await compressLargeImage(converted) : converted;
        const pages = fileKind === 'pdf' ? await getPdfPageCount(processed) : 1;

        const row: StudioItem = {
          id: `${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          file: processed,
          originalFile: processed,
          backOriginalFile: null,
          croppedFrontBlob: null,
          croppedBackBlob: null,
          fileKind,
          name: raw.name,
          totalPdfPages: pages,
          pages,
          copies: 1,
          isColor: false,
          isDoubleSided: false,
          paperSize: 'A4',
          layoutMode: 'fit_a4',
          pageRangeText: '',
          hasBackImage: false
        };
        if (fileKind === 'pdf') addedPdfs.push(row);
        else addedImages.push(row);
      }

      if (addedImages.length >= 2 && allowDuplex) {
        const paired: StudioItem = {
          ...addedImages[0],
          backOriginalFile: addedImages[1].originalFile,
          hasBackImage: true,
          isDoubleSided: true,
          pages: 2,
          layoutMode: 'duplex_a4'
        };
        const extras = addedImages.slice(2);
        setItems((prev) => [...prev, ...addedPdfs, paired, ...extras]);
        openStudioForItem(paired, addedImages[1].originalFile);
      } else {
        setItems((prev) => [...prev, ...addedPdfs, ...addedImages]);
        if (addedImages.length > 0) openStudioForItem(addedImages[0]);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to read selected files.');
    } finally {
      setProcessing(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (!editingItem) {
      if (cropperRef.current) { cropperRef.current.destroy(); cropperRef.current = null; }
      setCropperUrl(null);
      setIsCropperReady(false);
      return;
    }
    const target = activeCropSide === 'front' ? frontFile : backFile;
    if (!target) {
      setCropperUrl(null);
      setIsCropperReady(false);
      return;
    }
    const url = URL.createObjectURL(target);
    setCropperUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [editingItem, activeCropSide, frontFile, backFile]);

  useEffect(() => {
    let mounted = true;
    async function init() {
      if (pinCropMode || !cropperUrl || !cropperImgRef.current) {
        if (cropperRef.current) { cropperRef.current.destroy(); cropperRef.current = null; }
        setIsCropperReady(false);
        return;
      }
      const ok = await loadCropperAssets();
      if (!ok || !mounted || !cropperImgRef.current) return;
      if (cropperRef.current) { cropperRef.current.destroy(); cropperRef.current = null; }
      setIsCropperReady(false);
      const CropperCtor = (window as any).Cropper;
      const spec = !freeCropMode ? slotSpec(studioLayout, Boolean(backFile)) : null;
      const slot = spec?.slots[activeCropSide === 'back' ? Math.min(1, spec.slots.length - 1) : 0];
      cropperRef.current = new CropperCtor(cropperImgRef.current, {
        aspectRatio: slot ? slot.w / slot.h : NaN,
        viewMode: 1,
        autoCropArea: 0.94,
        responsive: true,
        ready() { if (mounted) setIsCropperReady(true); }
      });
    }
    init();
    return () => {
      mounted = false;
      setIsCropperReady(false);
      if (cropperRef.current) { cropperRef.current.destroy(); cropperRef.current = null; }
    };
  }, [cropperUrl, freeCropMode, studioLayout, activeCropSide, backFile, pinCropMode]);

  const extractCropBlob = async (): Promise<Blob | null> => {
    const targetFile = activeCropSide === 'front' ? frontFile : backFile;
    if (pinCropMode && targetFile) {
      try {
        const activePins = activeCropSide === 'front' ? frontPins : backPins;
        return await warpPerspective(targetFile, activePins);
      } catch {
        return null;
      }
    }
    if (!cropperRef.current || !isCropperReady) return null;
    const canvas = cropperRef.current.getCroppedCanvas({
      maxWidth: A4_300DPI_PX.w,
      maxHeight: A4_300DPI_PX.h,
      fillColor: '#ffffff'
    });
    if (!canvas) return null;
    return new Promise((res) => canvas.toBlob((b: Blob | null) => res(b), 'image/jpeg', 0.94));
  };

  const handleSaveCrop = async () => {
    const blob = await extractCropBlob();
    if (!blob) return;
    if (activeCropSide === 'front') setCroppedFrontBlob(blob);
    else setCroppedBackBlob(blob);
    setCropToast(activeCropSide === 'front' ? '✅ Front/Top crop saved!' : '✅ Back/Bottom crop saved!');
    setTimeout(() => setCropToast(null), 1600);
  };

  const handleSwitchSide = async (target: 'front' | 'back') => {
    if (target === activeCropSide) return;
    const blob = await extractCropBlob();
    if (blob) {
      if (activeCropSide === 'front') setCroppedFrontBlob(blob);
      else setCroppedBackBlob(blob);
    }
    if (target === 'back' && !backFile) studioBackInputRef.current?.click();
    setActiveCropSide(target);
  };

  const handleRotate = async (deg: number) => {
    const target = activeCropSide === 'front' ? frontFile : backFile;
    if (!target) return;
    const rotated = await rotateImagePhysically(target, deg, target.name);
    if (activeCropSide === 'front') { setFrontFile(rotated); setCroppedFrontBlob(null); setFrontPins(DEFAULT_PINS); }
    else { setBackFile(rotated); setCroppedBackBlob(null); setBackPins(DEFAULT_PINS); }
  };

  const drawSlot = (
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    img: HTMLImageElement,
    slot: Slot,
    drawBorder: boolean,
    grayscale: boolean
  ) => {
    const scale = canvasW / A4_MM.w;
    const x = Math.round(slot.x * scale);
    const y = Math.round(slot.y * scale);
    const w = Math.round(slot.w * scale);
    const h = Math.round(slot.h * scale);

    const slotCanvas = document.createElement('canvas');
    slotCanvas.width = Math.max(1, w);
    slotCanvas.height = Math.max(1, h);
    const sCtx = slotCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#ffffff';
      sCtx.fillRect(0, 0, w, h);
      const fit = fitInside(img.width, img.height, w, h);
      sCtx.drawImage(img, fit.dx, fit.dy, fit.w, fit.h);
      applyPixelAdjust(sCtx, w, h, brightness, contrast, grayscale);
      ctx.drawImage(slotCanvas, x, y);
    }
    if (drawBorder) {
      ctx.strokeStyle = '#94a3b8';
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x, y, w, h);
    }
  };

  const composeSheet = async (
    canvas: HTMLCanvasElement,
    layout: StudioLayoutType,
    fSrc: File | Blob,
    bSrc: File | Blob | null,
    grayscale: boolean
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const fImg = await loadImageElement(fSrc);
    const bImg = bSrc ? await loadImageElement(bSrc) : null;

    if (layout === 'id_card') {
      drawSlot(ctx, canvas.width, fImg, LAYOUTS.id_card_pair.slots[0], true, grayscale);
      if (bImg) drawSlot(ctx, canvas.width, bImg, LAYOUTS.id_card_pair.slots[1], true, grayscale);
    } else if (layout === 'passport_4') {
      for (const s of LAYOUTS.passport_4.slots) drawSlot(ctx, canvas.width, fImg, s, true, grayscale);
    } else if (layout === 'passport_8') {
      for (const s of LAYOUTS.passport_8.slots) drawSlot(ctx, canvas.width, fImg, s, true, grayscale);
    } else if (layout === 'half_a4') {
      drawSlot(ctx, canvas.width, fImg, LAYOUTS.half_page_pair.slots[0], false, grayscale);
      if (bImg) drawSlot(ctx, canvas.width, bImg, LAYOUTS.half_page_pair.slots[1], false, grayscale);
    } else {
      drawSlot(ctx, canvas.width, fImg, LAYOUTS.fit_a4.slots[0], false, grayscale);
    }
  };

  useEffect(() => {
    if (!editingItem || !previewCanvasRef.current || !frontFile) return;
    const canvas = previewCanvasRef.current;
    canvas.width = 300;
    canvas.height = 424;
    composeSheet(
      canvas,
      studioLayout === 'duplex_a4' ? 'fit_a4' : studioLayout,
      croppedFrontBlob || frontFile,
      studioLayout === 'duplex_a4' ? null : backFile ? croppedBackBlob || backFile : null,
      !editingItem.isColor
    );
    if (studioLayout === 'duplex_a4' && previewBackCanvasRef.current && backFile) {
      const bCan = previewBackCanvasRef.current;
      bCan.width = 300;
      bCan.height = 424;
      composeSheet(bCan, 'fit_a4', croppedBackBlob || backFile, null, !editingItem.isColor);
    }
  }, [editingItem, frontFile, backFile, croppedFrontBlob, croppedBackBlob, studioLayout, brightness, contrast]);

  const handleApplyStudio = async () => {
    if (!editingItem || !frontFile) return;
    setApplyingStudio(true);
    try {
      let finalFront: File | Blob = croppedFrontBlob || frontFile;
      let finalBack: File | Blob | null = backFile ? croppedBackBlob || backFile : null;

      const latestCrop = await extractCropBlob();
      if (latestCrop) {
        if (activeCropSide === 'front') {
          finalFront = latestCrop;
          setCroppedFrontBlob(latestCrop);
        } else {
          finalBack = latestCrop;
          setCroppedBackBlob(latestCrop);
        }
      }

      const isDuplexPair = studioLayout === 'duplex_a4' && Boolean(finalBack);
      const blobs: Blob[] = [];

      // Always save composed PDF in FULL COLOR so toggling Color later stays vibrant
      const fHi = document.createElement('canvas');
      fHi.width = A4_300DPI_PX.w;
      fHi.height = A4_300DPI_PX.h;
      await composeSheet(
        fHi,
        isDuplexPair ? 'fit_a4' : studioLayout,
        finalFront,
        isDuplexPair ? null : finalBack,
        false
      );
      const frontJpg: Blob = await new Promise((res, rej) =>
        fHi.toBlob((b) => (b ? res(b) : rej(new Error('Front blob failed'))), 'image/jpeg', 0.93)
      );
      blobs.push(frontJpg);

      if (isDuplexPair && finalBack) {
        const bHi = document.createElement('canvas');
        bHi.width = A4_300DPI_PX.w;
        bHi.height = A4_300DPI_PX.h;
        await composeSheet(bHi, 'fit_a4', finalBack, null, false);
        const backJpg: Blob = await new Promise((res, rej) =>
          bHi.toBlob((b) => (b ? res(b) : rej(new Error('Back blob failed'))), 'image/jpeg', 0.93)
        );
        blobs.push(backJpg);
      }

      const pdfBlob = await buildPdfFromJpegBlobs(blobs);
      const composedFile = new File(
        [pdfBlob],
        `${frontFile.name.replace(/\.[^/.]+$/, '')}_${studioLayout}_A4.pdf`,
        { type: 'application/pdf' }
      );

      setItems((prev) =>
        prev.map((it) =>
          it.id === editingItem.id
            ? {
                ...it,
                file: composedFile,
                originalFile: frontFile,
                backOriginalFile: backFile,
                croppedFrontBlob: finalFront instanceof Blob ? finalFront : null,
                croppedBackBlob: finalBack instanceof Blob ? finalBack : null,
                layoutMode: studioLayout,
                pages: isDuplexPair ? 2 : 1,
                isDoubleSided: isDuplexPair ? true : it.isDoubleSided,
                hasBackImage: Boolean(backFile)
              }
            : it
        )
      );
      setEditingItem(null);
      setShowAppliedConfirm(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to apply layout.');
    } finally {
      setApplyingStudio(false);
    }
  };

  const calcItemQuote = (it: StudioItem) => {
    if (it.fileKind === 'image' && it.layoutMode === 'id_card') {
      return (it.isColor ? Number(shop.id_card_color_price ?? 15) : Number(shop.id_card_bw_price ?? 5)) * it.copies;
    }
    if (it.fileKind === 'image' && (it.layoutMode === 'passport_4' || it.layoutMode === 'passport_8')) {
      return (it.isColor ? Number(shop.passport_color_price ?? 40) : Number(shop.passport_bw_price ?? 20)) * it.copies;
    }
    const rule = pricingRules.find(
      (r) => r.paper_size === it.paperSize && r.is_color === it.isColor && r.is_double_sided === it.isDoubleSided
    );
    const rate = rule ? Number(rule.price_per_page) : it.isColor ? 10 : 2;
    return rate * Math.max(1, it.pages) * it.copies;
  };

  const totalQuote = items.reduce((s, it) => s + calcItemQuote(it), 0);
  const totalPagesCount = items.reduce((s, it) => s + Math.max(1, it.pages) * Math.max(1, it.copies), 0);
  const totalSheetsCount = items.reduce((s, it) => {
    const pgs = Math.max(1, it.pages);
    const perSheet = allowDuplex && it.isDoubleSided ? 2 : 1;
    return s + Math.ceil(pgs / perSheet) * Math.max(1, it.copies);
  }, 0);

  const handleRequestQueueConfirm = () => {
    if (!isDirectAllowed) { onUpgradeRequired(); return; }
    if (items.length === 0) { setErrorMsg('Please add at least one file.'); return; }
    setErrorMsg(null);
    setShowOrderSummaryConfirm(true);
  };

  const handleQueueAll = async () => {
    setShowOrderSummaryConfirm(false);
    if (!isDirectAllowed) { onUpgradeRequired(); return; }
    if (items.length === 0) { setErrorMsg('Please add at least one file.'); return; }
    setSubmitting(true);
    setErrorMsg(null);
    const submittedCount = items.length;
    const orderNumber = `DIR-${Math.floor(100000 + Math.random() * 900000)}`;
    const notePrefix = tokenNote.trim() ? `[${tokenNote.trim()}] ` : '[Counter Direct] ';
    const status = shop.auto_print_enabled ? 'paid' : 'pending';

    try {
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        let toUpload = it.file;
        if (it.fileKind === 'pdf' && (it.layoutMode !== 'fit_a4' || it.pageRangeText.trim() !== '')) {
          const pages = parsePageRange(it.pageRangeText, it.totalPdfPages);
          const perSheet: 1 | 2 | 4 = it.layoutMode === 'grid_4' ? 4 : it.layoutMode === 'half_a4' ? 2 : 1;
          const bytes = await buildPdfFromRange(await it.file.arrayBuffer(), pages, perSheet);
          toUpload = new File([bytes], `${it.name.replace(/\.[^/.]+$/, '')}_print.pdf`, { type: 'application/pdf' });
        }
        const ext = (toUpload.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
        const storagePath = `${shop.id}/direct_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}.${ext || 'pdf'}`;
        const { error: upErr } = await supabase.storage
          .from('print-files')
          .upload(storagePath, toUpload, { contentType: toUpload.type || 'application/pdf', upsert: false });
        if (upErr) throw upErr;

        const sheetPages = it.layoutMode === 'duplex_a4' ? 2 : Math.max(1, it.pages);
        const { error: insErr } = await supabase.from('print_orders').insert([
          {
            shop_id: shop.id,
            order_number: orderNumber,
            file_name: `${notePrefix}[${it.layoutMode}] ${it.name}`,
            file_url: storagePath,
            page_count: sheetPages,
            copies: Math.max(1, it.copies),
            is_color: it.isColor,
            is_double_sided: allowDuplex ? it.isDoubleSided : false,
            paper_size: it.paperSize,
            total_amount: 0,
            status,
            payment_ref: `counter_direct / paid_at_counter (${printerOverride})`
          }
        ]);
        if (insErr) throw insErr;
      }

      setItems([]);
      setTokenNote('');
      onJobQueued(orderNumber, submittedCount);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to send to RTS Print Agent.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDirectAllowed) {
    return (
      <div className="p-6 text-center space-y-3">
        <Lock className="w-8 h-8 text-amber-500 mx-auto" />
        <p className="text-sm font-black text-slate-900">Direct Print Kiosk is a Premium Feature</p>
        <button type="button" onClick={onUpgradeRequired} className="px-4 py-2.5 bg-emerald-600 text-white font-black rounded-xl text-xs">
          Upgrade / Enable AutoPay →
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 text-xs">
      <input ref={fileInputRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.heic,.heif" onChange={handleFilesPicked} className="hidden" />
      <input
        ref={studioFrontInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.heic,.heif"
        onChange={async (e) => {
          if (e.target.files?.[0]) {
            const f = await compressLargeImage(await convertHeicIfNeeded(e.target.files[0]));
            setFrontFile(f); setCroppedFrontBlob(null); setFrontPins(DEFAULT_PINS); setActiveCropSide('front');
          }
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={studioBackInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.heic,.heif"
        onChange={async (e) => {
          if (e.target.files?.[0]) {
            const f = await compressLargeImage(await convertHeicIfNeeded(e.target.files[0]));
            setBackFile(f); setCroppedBackBlob(null); setBackPins(DEFAULT_PINS); setActiveCropSide('back');
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-2xl border border-blue-200 bg-blue-50/60 font-bold text-blue-950 flex flex-col items-center gap-1">
          <FileText className="w-4 h-4 text-blue-600" /><span>Document / PDF</span>
        </button>
        {allowId && (
          <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/60 font-bold text-indigo-950 flex flex-col items-center gap-1">
            <UserSquare className="w-4 h-4 text-indigo-600" /><span>ID Card 2-in-1</span>
          </button>
        )}
        {allowPassport && (
          <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-2xl border border-pink-200 bg-pink-50/60 font-bold text-pink-950 flex flex-col items-center gap-1">
            <Camera className="w-4 h-4 text-pink-600" /><span>Passport Photo</span>
          </button>
        )}
        {allowScan && (
          <button type="button" onClick={() => fileInputRef.current?.click()} className="p-2.5 rounded-2xl border border-amber-200 bg-amber-50/60 font-bold text-amber-950 flex flex-col items-center gap-1">
            <UploadCloud className="w-4 h-4 text-amber-600" /><span>Scan &amp; Upload</span>
          </button>
        )}
      </div>

      <button type="button" disabled={processing} onClick={() => fileInputRef.current?.click()} className="w-full py-4 border-2 border-dashed border-sky-400 bg-sky-50/70 hover:bg-sky-100/70 rounded-2xl text-center font-black text-sky-950">
        {processing ? '⏳ Preparing files...' : '👆 Tap to Pick Files from PC (PDF / JPG / PNG / HEIC)'}
      </button>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-1.5 font-bold">
          <AlertCircle className="w-4 h-4 shrink-0" /><span>{errorMsg}</span>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {items.map((it) => (
            <div key={it.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-slate-900 truncate">{it.name}</p>
                  <p className="text-[10px] text-slate-500">
                    {it.fileKind.toUpperCase()} • {it.pages} pg • Layout: <strong>{it.layoutMode}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => openPreview(it)} className="px-2 py-1 bg-sky-50 text-sky-700 border border-sky-200 rounded-lg font-bold text-[10px] flex items-center gap-1">
                    <Eye className="w-3 h-3" /><span>Preview</span>
                  </button>
                  {it.fileKind === 'image' && (
                    <button type="button" onClick={() => openStudioForItem(it)} className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg font-bold text-[10px] flex items-center gap-1">
                      <Scissors className="w-3 h-3" /><span>Crop / Layout</span>
                    </button>
                  )}
                  <button type="button" onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))} className="p-1 text-rose-600 hover:bg-rose-100 rounded-lg">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {it.fileKind === 'pdf' && it.totalPdfPages > 1 && (
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="text-slate-600 font-semibold">Pages (1-{it.totalPdfPages}):</span>
                  <input
                    type="text"
                    placeholder="All or e.g. 1-2"
                    value={it.pageRangeText}
                    onChange={(e) => {
                      const val = e.target.value;
                      const count = parsePageRange(val, it.totalPdfPages).length;
                      setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, pageRangeText: val, pages: count } : x)));
                    }}
                    className="px-2 py-1 bg-white border border-slate-300 rounded-lg font-mono w-28"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-1.5 py-0.5">
                  <button type="button" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, copies: Math.max(1, x.copies - 1) } : x)))} className="p-1"><Minus className="w-3 h-3" /></button>
                  <span className="font-mono font-black px-1.5">{it.copies}</span>
                  <button type="button" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, copies: Math.min(100, x.copies + 1) } : x)))} className="p-1"><Plus className="w-3 h-3" /></button>
                </div>

                <select value={it.paperSize} onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, paperSize: e.target.value } : x)))} className="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold">
                  <option value="A4">A4</option><option value="Letter">Letter</option><option value="Legal">Legal</option>
                </select>

                <button type="button" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, isColor: !x.isColor } : x)))} className={`px-2.5 py-1 rounded-lg font-bold ${it.isColor ? 'bg-pink-600 text-white' : 'bg-slate-900 text-white'}`}>
                  {it.isColor ? '🌈 Color' : '⬛ B&W'}
                </button>

                {allowDuplex && (
                  <button type="button" onClick={() => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, isDoubleSided: !x.isDoubleSided } : x)))} className={`px-2.5 py-1 rounded-lg font-bold ${it.isDoubleSided ? 'bg-blue-600 text-white' : 'bg-white border border-slate-300 text-slate-700'}`}>
                    {it.isDoubleSided ? '🔄 2-Sided' : '📄 1-Sided'}
                  </button>
                )}

                <span className="font-mono font-black text-emerald-700 ml-auto">₹{calcItemQuote(it).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input type="text" placeholder="Customer / Token Note (e.g. Walk-in — Raju)" value={tokenNote} onChange={(e) => setTokenNote(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300" />
        <select value={printerOverride} onChange={(e) => setPrinterOverride(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold">
          <option value={shop.target_printer_name || 'Microsoft Print to PDF'}>{shop.target_printer_name || 'Primary Printer'}</option>
          {shop.photo_printer_name && <option value={shop.photo_printer_name}>{shop.photo_printer_name}</option>}
        </select>
      </div>

      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-900 text-white">
        <span className="text-[11px] text-slate-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /><span>Counter Quote (Not added to PG revenue):</span>
        </span>
        <span className="font-mono font-black text-emerald-400 text-sm">₹{totalQuote.toFixed(2)}</span>
      </div>

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={onClose} className="w-1/3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 flex items-center justify-center gap-1">
          <X className="w-3.5 h-3.5" /><span>Cancel</span>
        </button>
        <button type="button" disabled={submitting || items.length === 0} onClick={handleRequestQueueConfirm} className="w-2/3 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 text-white font-black rounded-xl shadow flex items-center justify-center gap-1.5">
          <Printer className="w-4 h-4" /><span>{submitting ? '⏳ Queueing...' : 'Send to RTS Print Agent'}</span>
        </button>
      </div>

      {previewData && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-3 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full h-[80vh] flex flex-col overflow-hidden text-slate-800">
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <span className="font-black text-sm truncate">{previewData.name}</span>
              <button type="button" onClick={() => setPreviewData(null)} className="px-3 py-1 bg-slate-100 rounded-xl font-bold">Close</button>
            </div>
            <div className="flex-1 bg-slate-100 p-2 overflow-auto flex items-center justify-center">
              {previewData.kind === 'pdf'
                ? <iframe src={previewData.url} title={previewData.name} className="w-full h-full bg-white rounded-xl" />
                : <img src={previewData.url} alt={previewData.name} className="max-h-full max-w-full object-contain rounded-xl" />}
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-3 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-4 space-y-3 max-h-[94vh] overflow-y-auto text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 className="font-black text-sm">✂️ Crop &amp; Layout — {editingItem.name}</h4>
              <button type="button" onClick={() => setEditingItem(null)} className="p-1.5 rounded-xl bg-slate-100"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button type="button" onClick={() => setStudioLayout('fit_a4')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'fit_a4' ? 'bg-emerald-600 text-white' : 'bg-slate-50'}`}>Full A4</button>
              {allowDuplex && <button type="button" onClick={() => setStudioLayout('duplex_a4')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'duplex_a4' ? 'bg-teal-600 text-white' : 'bg-slate-50'}`}>Front &amp; Back A4</button>}
              {allowHalfA4 && <button type="button" onClick={() => setStudioLayout('half_a4')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'half_a4' ? 'bg-blue-600 text-white' : 'bg-slate-50'}`}>2 Photos / A4</button>}
              {allowId && <button type="button" onClick={() => setStudioLayout('id_card')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'id_card' ? 'bg-indigo-600 text-white' : 'bg-slate-50'}`}>ID 2-in-1</button>}
              {allowPassport && (
                <>
                  <button type="button" onClick={() => setStudioLayout('passport_4')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'passport_4' ? 'bg-pink-600 text-white' : 'bg-slate-50'}`}>Passport 4</button>
                  <button type="button" onClick={() => setStudioLayout('passport_8')} className={`p-2 rounded-xl border font-bold ${studioLayout === 'passport_8' ? 'bg-pink-600 text-white' : 'bg-slate-50'}`}>Passport 8</button>
                </>
              )}
            </div>

            <div className="bg-slate-900 text-white p-3 rounded-2xl space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex gap-1">
                  <button type="button" onClick={() => handleSwitchSide('front')} className={`px-2.5 py-1 rounded-lg font-bold ${activeCropSide === 'front' ? 'bg-indigo-600' : 'bg-slate-800'}`}>1. Front {croppedFrontBlob ? '✓' : ''}</button>
                  {(studioLayout === 'id_card' || studioLayout === 'half_a4' || studioLayout === 'duplex_a4') && (
                    <button type="button" onClick={() => handleSwitchSide('back')} className={`px-2.5 py-1 rounded-lg font-bold ${activeCropSide === 'back' ? 'bg-emerald-600' : 'bg-slate-800'}`}>
                      2. {backFile ? 'Back ✓' : '+ Add 2nd'}
                    </button>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPinCropMode(!pinCropMode)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold ${pinCropMode ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-white'}`}
                  >
                    {pinCropMode ? '📌 Pin Crop: ON' : '📌 Pin Crop'}
                  </button>
                  {!pinCropMode && (
                    <button type="button" onClick={() => setFreeCropMode(!freeCropMode)} className="px-2 py-1 rounded-lg bg-slate-800 text-[10px] font-bold">
                      {freeCropMode ? 'Free Crop: ON' : 'Ratio Lock'}
                    </button>
                  )}
                </div>
              </div>

              {cropperUrl && (
                <div className="h-60 bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
                  {pinCropMode ? (
                    <PinCropper
                      imageUrl={cropperUrl}
                      pins={activeCropSide === 'front' ? frontPins : backPins}
                      onChange={(next) => {
                        if (activeCropSide === 'front') setFrontPins(next);
                        else setBackPins(next);
                      }}
                    />
                  ) : (
                    <img ref={cropperImgRef} src={cropperUrl} alt="Crop" className="max-h-full max-w-full" />
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex gap-1">
                  <button type="button" onClick={() => handleRotate(-90)} className="px-2.5 py-1.5 bg-slate-800 rounded-lg font-bold flex items-center gap-1"><RotateCcw className="w-3 h-3" />L</button>
                  <button type="button" onClick={() => handleRotate(90)} className="px-2.5 py-1.5 bg-slate-800 rounded-lg font-bold flex items-center gap-1"><RotateCw className="w-3 h-3" />R</button>
                  <button type="button" onClick={() => { cropperRef.current?.reset(); setCroppedFrontBlob(null); setCroppedBackBlob(null); setFrontPins(DEFAULT_PINS); setBackPins(DEFAULT_PINS); }} className="px-2.5 py-1.5 bg-slate-800 rounded-lg font-bold">Reset</button>
                </div>
                <button type="button" onClick={handleSaveCrop} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-black flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />Save Crop
                </button>
              </div>
              {cropToast && <p className="text-center text-emerald-400 font-bold">{cropToast}</p>}
            </div>

            <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold truncate">1. {frontFile?.name || 'None'}</span>
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => studioFrontInputRef.current?.click()} className="px-2 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-bold">Change</button>
                  {frontFile && (
                    <button type="button" onClick={() => { if (backFile) { setFrontFile(backFile); setCroppedFrontBlob(croppedBackBlob); setBackFile(null); setCroppedBackBlob(null); setActiveCropSide('front'); } else { setFrontFile(null); setCroppedFrontBlob(null); } }} className="px-2 py-1 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-bold">Remove</button>
                  )}
                </div>
              </div>
              {(studioLayout === 'id_card' || studioLayout === 'half_a4' || studioLayout === 'duplex_a4') && (
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200">
                  <span className="font-bold truncate">2. {backFile?.name || 'Optional 2nd Photo'}</span>
                  <div className="flex gap-1 shrink-0">
                    <button type="button" onClick={() => studioBackInputRef.current?.click()} className="px-2 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold">{backFile ? 'Change 2nd' : 'Add 2nd'}</button>
                    {backFile && (
                      <button type="button" onClick={() => { setBackFile(null); setCroppedBackBlob(null); setActiveCropSide('front'); }} className="px-2 py-1 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-[10px] font-bold">Remove</button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-center gap-3">
              <canvas ref={previewCanvasRef} className="w-24 aspect-[210/297] bg-white border rounded shadow-sm" />
              {studioLayout === 'duplex_a4' && backFile && (
                <canvas ref={previewBackCanvasRef} className="w-24 aspect-[210/297] bg-white border rounded shadow-sm" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                <span className="text-[10px]">Bright</span>
                <input type="range" min={80} max={140} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="flex-1" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px]">Contrast</span>
                <input type="range" min={80} max={140} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="flex-1" />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">Orientation:</span>
              <div className="flex gap-1">
                {(['auto', 'portrait', 'landscape'] as OrientationMode[]).map((m) => (
                  <button key={m} type="button" onClick={() => setOrientationMode(m)} className={`px-2.5 py-1 rounded-lg font-bold uppercase ${orientationMode === m ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>{m}</button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { setItems((prev) => prev.filter((x) => x.id !== editingItem.id)); setEditingItem(null); }} className="px-3 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">Discard</button>
              <button type="button" onClick={() => setEditingItem(null)} className="px-3 py-2.5 rounded-xl border border-slate-200 font-bold">Back</button>
              <button type="button" disabled={applyingStudio || !frontFile} onClick={handleApplyStudio} className="flex-1 py-2.5 bg-emerald-600 text-white font-black rounded-xl">
                {applyingStudio ? '⏳ Applying...' : '✅ Done • Apply to 1 A4 Sheet →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showOrderSummaryConfirm && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 text-slate-800 shadow-2xl border-2 border-sky-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h4 className="font-black text-sm flex items-center gap-1.5">
                <Printer className="w-4 h-4 text-sky-600" />
                <span>Confirm Your Print Order</span>
              </h4>
              <button type="button" onClick={() => setShowOrderSummaryConfirm(false)} className="p-1 rounded-lg bg-slate-100"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <div className="flex justify-between"><span className="text-slate-600">Files:</span><span className="font-black">{items.length}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Total Pages (incl. copies):</span><span className="font-black">{totalPagesCount}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Estimated A4 Sheets:</span><span className="font-black">{totalSheetsCount}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Printer:</span><span className="font-bold truncate max-w-[170px]">{printerOverride}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-bold text-slate-800">Counter Quote:</span>
                <span className="font-mono font-black text-emerald-700 text-sm">₹{totalQuote.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => setShowOrderSummaryConfirm(false)} className="w-1/2 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-700">
                Back / Edit
              </button>
              <button type="button" disabled={submitting} onClick={handleQueueAll} className="w-1/2 py-2.5 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl">
                {submitting ? '⏳ Sending...' : 'Confirm & Print'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showAppliedConfirm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-xs w-full p-5 text-center space-y-3 text-slate-800">
            <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
            <p className="font-black text-sm">✅ Ready on 1 A4 Sheet!</p>
            <button type="button" onClick={() => setShowAppliedConfirm(false)} className="w-full py-2.5 bg-emerald-600 text-white font-black rounded-xl text-xs">
              Continue to Print Queue →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
 
