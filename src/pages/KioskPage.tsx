// ======================== KioskPage.tsx — PART 1 OF 2 ========================
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SHOP_SLUG } from '@/lib/pricing';
import { A4_MM, A4_300DPI_PX, LAYOUTS, Slot, slotToPx } from '@/lib/printLayouts';
import PinCropper from '@/components/PinCropper';
import { warpFourPointsToBlob, Point } from '@/lib/perspectiveWarp';
import {
  speakTextWithFallback,
  speakKioskCue,
  speakStudioGuide,
  unlockBrowserVoice,
  VoiceLang,
  StudioGuideKey
} from '@/lib/voiceAnnouncer';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  Trash2,
  Plus,
  Minus,
  Printer,
  Banknote,
  Smartphone,
  AlertCircle,
  Copy,
  Check,
  Lock,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Clock,
  Download,
  Zap,
  Scissors,
  RotateCw,
  RotateCcw,
  Sun,
  Layers,
  X,
  CheckCircle2,
  Languages,
  UserSquare,
  Camera,
  ArrowLeft,
  QrCode,
  Volume2,
  VolumeX
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const CROPPER_CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css';
const CROPPER_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js';
const PDFLIB_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
const HEIC2ANY_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js';
const CASHFREE_JS_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MM_TO_PT = 72 / 25.4;

const STANDARD_RATIOS: Record<ImageLayoutType, number | undefined> = {
  id_card: LAYOUTS.id_card_pair.cropAspectRatio,
  passport_4: LAYOUTS.passport_4.cropAspectRatio,
  passport_8: LAYOUTS.passport_8.cropAspectRatio,
  half_a4: LAYOUTS.half_page_pair.cropAspectRatio,
  fit_a4: undefined,
  duplex_a4: undefined,
  grid_4: undefined,
  actual_size: undefined,
};

const DOC_SLOTS: Record<1 | 2 | 4, readonly Slot[]> = {
  1: LAYOUTS.fit_a4.slots,
  2: LAYOUTS.half_page_pair.slots,
  4: LAYOUTS.grid_4.slots,
};

interface ShopConfig {
  id: string;
  name: string;
  slug: string;
  phone: string | null;
  upi_id: string | null;
  upi_name?: string | null;
  require_payment: boolean;
  is_accepting_orders: boolean;
  counter_notice: string | null;
  subscription_status: string;
  is_pin_protected: boolean;
  counter_pin: string;
  auto_print_enabled: boolean;
  auto_delete_hours?: number | null;
  gateway_enabled?: boolean;
  gateway_provider?: string | null;
  gateway_key_id?: string | null;
  gateway_key_secret?: string | null;
  split_payment_enabled?: boolean;
  split_vendor_status?: string | null;
  cashfree_vendor_id?: string | null;
  duplex_supported?: boolean;
  id_card_bw_price?: number | null;
  id_card_color_price?: number | null;
  passport_bw_price?: number | null;
  passport_color_price?: number | null;
  created_at?: string;
  approved_at?: string | null;
  subscription_days?: number | null;
  id_card_enabled?: boolean;
  passport_enabled?: boolean;
  scan_pdf_enabled?: boolean;
  half_a4_enabled?: boolean;
  plan_id_card_allowed?: boolean;
  plan_passport_allowed?: boolean;
  plan_scan_pdf_allowed?: boolean;
  plan_duplex_allowed?: boolean;
  plan_half_a4_allowed?: boolean;
  plan_self_pg_allowed?: boolean;
  plan_pin_gate_allowed?: boolean;
  plan_direct_print_allowed?: boolean;
  plan_voice_alerts_allowed?: boolean;
  voice_alerts_enabled?: boolean;
  voice_alerts_lang?: VoiceLang | string | null;
  autopay_allowed?: boolean;
  autopay_status?: string | null;
  qr_only_enabled?: boolean;
  scan_session_minutes?: number | null;
  qr_scan_token?: string | null;
  direct_link_until?: string | null;
  max_pages_per_session?: number | null;
  max_copies_per_session?: number | null;
}

type ImageLayoutType =
  | 'fit_a4'
  | 'duplex_a4'
  | 'id_card'
  | 'half_a4'
  | 'grid_4'
  | 'actual_size'
  | 'passport_4'
  | 'passport_8';
type ServiceCategory = 'document' | 'id_card' | 'photo' | 'scanner' | null;
type OrientationMode = 'auto' | 'portrait' | 'landscape';

interface UploadedItem {
  id: string;
  file: File;
  originalFile: File;
  backOriginalFile?: File | null;
  croppedFrontBlob?: Blob | null;
  croppedBackBlob?: Blob | null;
  fileKind: 'pdf' | 'image';
  name: string;
  size: number;
  totalPdfPages: number;
  pages: number;
  copies: number;
  isColor: boolean;
  isDoubleSided: boolean;
  paperSize: string;
  layoutMode: ImageLayoutType;
  pageRangeText: string;
  hasBackImage?: boolean;
  serviceCategory?: ServiceCategory;
}

interface PricingRule {
  paper_size: string;
  is_color: boolean;
  is_double_sided: boolean;
  price_per_page: number;
}

type ScanLockReason = 'missing' | 'expired' | 'used' | 'revoked';

const KIOSK_TEXTS = {
  en: {
    backBtn: 'Back',
    subtitle: '✨ Easy Mobile & Kiosk Print Station',
    paymentMode: 'Payment Mode',
    onlineUpi: 'Online UPI',
    cashAtCounter: 'Cash at Counter',
    pinRequiredTitle: '🔐 Counter PIN Required',
    pinRequiredDesc: 'Please enter the 4-digit PIN displayed on the counter standee to unlock printing.',
    unlockBtn: '🔓 Unlock Print Station',
    incorrectPin: '❌ Incorrect PIN. Please check the counter standee.',
    scanRequiredTitle: '📷 Please scan the QR code at the counter to upload your file.',
    scanRequiredDesc: 'Direct link access is disabled for shop security. Point your phone camera at the printed counter QR standee.',
    scanExpiredTitle: '⏰ Your session has ended for security. Please scan the counter QR code again.',
    scanExpiredDesc: 'Scan sessions close automatically after the counter timeout to prevent unauthorized uploads.',
    scanUsedTitle: '✅ This session already has an order. Scan the counter QR code to start a new one.',
    scanUsedDesc: 'Each QR scan allows one order session for counter safety.',
    scanRevokedTitle: '🔄 This QR code is no longer active. Please scan the updated QR code at the counter.',
    scanRevokedDesc: 'The shop counter rotated its QR code. Scan the current standee at the counter.',
    servicesTitle: '🖨️ What would you like to print?',
    docPrintTitle: '📄 Document / PDF',
    docPrintSub: 'Normal PDF or Front & Back A4',
    idPrintTitle: '🪪 ID Card (2-in-1)',
    idPrintSub: 'Front + Back on 1 Sheet',
    photoPrintTitle: '📸 Passport Photo',
    photoPrintSub: '4 or 8 Photos on 1 A4 Sheet',
    scanPdfTitle: '📤 Scan & Upload',
    scanPdfSub: 'Camera Photo / PDF File',
    uploadTitle: '👆 Tap Here to Pick File (PDF or Photos)',
    uploadReading: '⏳ Preparing your file...',
    uploadSub: 'PDF, JPG, PNG, HEIC (Up to 10 MB) • Zero Paper Waste on A4',
    aadhaarSafetyNote:
      '🔒 Safe & Private: Upload only the page/ID you need. You can mask the first 8 digits of your ID number before uploading. Files are auto-deleted after printing.',
    uploadedFiles: '📂 Selected Files',
    addMoreBtn: 'Add File',
    copies: 'Copies:',
    singleSided: '1-Sided',
    doubleSided: '2-Sided',
    totalDocPages: 'Total Pages:',
    actualSheetsNeeded: 'A4 Paper Sheets Used:',
    totalBill: 'Total Amount:',
    proceedPayBtn: '💳 Pay & Print Now',
    sendCashBtn: '🖨️ Send to Print (Pay Cash at Counter)',
    submitStaffBtn: '📤 Send to Counter',
    cropGuidance: '✂️ Drag any corner to crop, then tap Save Crop.',
    useThisCrop: 'Save Crop',
    resetCrop: 'Reset',
    manualVerifyNote: 'Counter staff will verify payment before releasing your print.',
    invalidFileMsg:
      'Please choose a valid PDF, JPG, PNG, or HEIC file.\n\nദയവായി PDF, JPG, PNG അല്ലെങ്കിൽ HEIC ഫയൽ തിരഞ്ഞെടുക്കുക.',
    fileTooLargeMsg:
      'File size is above 10 MB. Please choose a smaller file.\n\nഫയൽ വലിപ്പം 10 MB-ൽ കൂടുതലാണ്. ചെറിയ ഫയൽ തിരഞ്ഞെടുക്കുക.'
  },
  ml: {
    backBtn: 'പിന്നിലേക്ക്',
    subtitle: '✨ ലളിതമായ മൊബൈൽ & പ്രിന്റ് കിയോസ്ക്',
    paymentMode: 'പേയ്‌മെന്റ് രീതി',
    onlineUpi: 'ഓൺലൈൻ UPI',
    cashAtCounter: 'കൗണ്ടറിൽ ക്യാഷ്',
    pinRequiredTitle: '🔐 കൗണ്ടർ PIN ആവശ്യമാണ്',
    pinRequiredDesc: 'പ്രിന്റിംഗ് തുടങ്ങാൻ കൗണ്ടറിലെ സ്റ്റാൻഡിയിൽ കാണുന്ന 4-അക്ക PIN നൽകുക.',
    unlockBtn: '🔓 പ്രിന്റ് സ്റ്റേഷൻ തുറക്കുക',
    incorrectPin: '❌ തെറ്റായ PIN. ദയവായി കൗണ്ടറിൽ പരിശോധിക്കുക.',
    scanRequiredTitle: '📷 ഫയൽ അപ്‌ലോഡ് ചെയ്യാൻ കൗണ്ടറിലെ QR കോഡ് സ്കാൻ ചെയ്യുക.',
    scanRequiredDesc: 'സുരക്ഷാ കാരണങ്ങളാൽ നേരിട്ടുള്ള ലിങ്ക് വഴി അപ്‌ലോഡ് ചെയ്യുന്നത് തടഞ്ഞിരിക്കുന്നു. കൗണ്ടറിലെ പ്രിന്റ് ചെയ്ത QR സ്കാൻ ചെയ്യുക.',
    scanExpiredTitle: '⏰ സുരക്ഷാ കാരണങ്ങളാൽ സെഷൻ അവസാനിച്ചു. ദയവായി കൗണ്ടറിലെ QR കോഡ് വീണ്ടും സ്കാൻ ചെയ്യുക.',
    scanExpiredDesc: 'അനാവശ്യ അപ്‌ലോഡുകൾ തടയാൻ നിശ്ചിത സമയത്തിന് ശേഷം സെഷൻ തനിയെ ലോക്ക് ആകുന്നതാണ്.',
    scanUsedTitle: '✅ ഈ സെഷനിൽ ഒരു ഓർഡർ പൂർത്തിയായി. പുതിയ ഓർഡറിനായി കൗണ്ടറിലെ QR കോഡ് വീണ്ടും സ്കാൻ ചെയ്യുക.',
    scanUsedDesc: 'ഓരോ QR സ്കാനിലും ഒരു ഓർഡർ മാത്രമേ നൽകാൻ സാധിക്കുകയുള്ളൂ.',
    scanRevokedTitle: '🔄 ഈ QR കോഡ് ഇപ്പോൾ പ്രവർത്തനക്ഷമമല്ല. കൗണ്ടറിലെ പുതിയ QR കോഡ് സ്കാൻ ചെയ്യുക.',
    scanRevokedDesc: 'കൗണ്ടറിലെ QR കോഡ് പുതുക്കിയിട്ടുണ്ട്. ദയവായി നിലവിലുള്ള QR സ്കാൻ ചെയ്യുക.',
    servicesTitle: '🖨️ നിങ്ങൾക്ക് എന്താണ് പ്രിന്റ് ചെയ്യേണ്ടത്?',
    docPrintTitle: '📄 ഡോക്യുമെന്റ് / PDF',
    docPrintSub: 'സാധാരണ PDF അല്ലെങ്കിൽ 2-വശം A4',
    idPrintTitle: '🪪 ഐഡി കാർഡ് (2-in-1)',
    idPrintSub: 'മുൻവശവും പിൻവശവും 1 ഷീറ്റിൽ',
    photoPrintTitle: '📸 പാസ്‌പോർട്ട് ഫോട്ടോ',
    photoPrintSub: '4 അല്ലെങ്കിൽ 8 ഫോട്ടോ 1 A4 ഷീറ്റിൽ',
    scanPdfTitle: '📤 സ്കാൻ & അപ്‌ലോഡ്',
    scanPdfSub: 'ക്യാമറ ഫോട്ടോ / PDF ഫയൽ',
    uploadTitle: '👆 ഫയൽ തിരഞ്ഞെടുക്കാൻ ഇവിടെ തൊടുക (PDF / ഫോട്ടോ)',
    uploadReading: '⏳ ഫയൽ തയ്യാറാക്കുന്നു...',
    uploadSub: 'PDF, JPG, PNG, HEIC (10 MB വരെ) • പേപ്പർ വേസ്റ്റ് ഇല്ലാതെ A4-ൽ പ്രിന്റ്',
    aadhaarSafetyNote:
      '🔒 സുരക്ഷിതം: ആവശ്യമുള്ള ഫയൽ മാത്രം അപ്‌ലോഡ് ചെയ്യുക. തിരിച്ചറിയൽ കാർഡിന്റെ ആദ്യ 8 അക്കങ്ങൾ മറച്ചുവെക്കാവുന്നതാണ്. പ്രിന്റിംഗിന് ശേഷം ഫയലുകൾ തനിയെ ഡിലീറ്റ് ആകും.',
    uploadedFiles: '📂 തിരഞ്ഞെടുത്ത ഫയലുകൾ',
    addMoreBtn: 'ഫയൽ ചേർക്കുക',
    copies: 'കോപ്പികൾ:',
    singleSided: 'ഒരു വശം (1-Sided)',
    doubleSided: 'രണ്ട് വശം (2-Sided)',
    totalDocPages: 'മൊത്തം പേജുകൾ:',
    actualSheetsNeeded: 'ആവശ്യമായ A4 ഷീറ്റുകൾ:',
    totalBill: 'മൊത്തം തുക:',
    proceedPayBtn: '💳 പണമടച്ച് പ്രിന്റ് ചെയ്യുക',
    sendCashBtn: '🖨️ പ്രിന്റ് നൽകുക (കൗണ്ടറിൽ പണം നൽകാം)',
    submitStaffBtn: '📤 കൗണ്ടറിലേക്ക് അയക്കുക',
    cropGuidance: '✂️ ഏത് ഭാഗവും ക്രോപ്പ് ചെയ്ത് Save Crop അമർത്തുക.',
    useThisCrop: 'Save Crop',
    resetCrop: 'റീസെറ്റ്',
    manualVerifyNote: 'കൗണ്ടറിൽ പേയ്‌മെന്റ് പരിശോധിച്ച് പ്രിന്റ് നൽകുന്നതാണ്.',
    invalidFileMsg:
      'ശരിയായ PDF, JPG, PNG, HEIC ഫയൽ തിരഞ്ഞെടുക്കുക.\n\nPlease choose a valid PDF, JPG, PNG, or HEIC file.',
    fileTooLargeMsg:
      'ഫയൽ വലിപ്പം 10 MB-ൽ കൂടുതലാണ്! ചെറിയ ഫയൽ തിരഞ്ഞെടുക്കുക.\n\nFile exceeds 10 MB limit!'
  }
};

function cleanVpa(input: string | null | undefined): string {
  return (input || '').trim().replace(/\s+/g, '').toLowerCase();
}

function fitInside(srcW: number, srcH: number, boxW: number, boxH: number) {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const s = Math.min(boxW / safeSrcW, boxH / safeSrcH);
  const w = safeSrcW * s;
  const h = safeSrcH * s;
  return { w, h, dx: (boxW - w) / 2, dy: (boxH - h) / 2 };
}

function isValidPdfBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

async function isFilePdfByBytes(file: File): Promise<boolean> {
  try {
    const bytes = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    return isValidPdfBytes(bytes);
  } catch {
    return false;
  }
}

export function parsePageRange(range: string, max: number): number[] {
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

function countSelectedPages(rangeStr: string, maxPages: number): number {
  return parsePageRange(rangeStr, maxPages).length;
}

function slotSpec(layout: ImageLayoutType, hasBack: boolean) {
  if (layout === 'id_card') return hasBack ? LAYOUTS.id_card_pair : LAYOUTS.id_card_single;
  if (layout === 'half_a4') return LAYOUTS.half_page_pair;
  if (layout === 'grid_4') return LAYOUTS.grid_4;
  if (layout === 'passport_4') return LAYOUTS.passport_4;
  if (layout === 'passport_8') return LAYOUTS.passport_8;
  return null;
}

function applyPixelBrightnessContrast(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brightnessPct: number,
  contrastPct: number,
  grayscale: boolean = false
) {
  if (brightnessPct === 100 && contrastPct === 100 && !grayscale) return;
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const bFactor = brightnessPct / 100;
    const cFactor = contrastPct / 100;
    const intercept = 128 * (1 - cFactor);

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i] * bFactor * cFactor + intercept;
      let g = data[i + 1] * bFactor * cFactor + intercept;
      let b = data[i + 2] * bFactor * cFactor + intercept;
      r = r < 0 ? 0 : r > 255 ? 255 : r;
      g = g < 0 ? 0 : g > 255 ? 255 : g;
      b = b < 0 ? 0 : b > 255 ? 255 : b;

      if (grayscale) {
        const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
      } else {
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Ignore edge cases
  }
}

function loadPdfLibAsset(): Promise<any> {
  return new Promise((resolve) => {
    if ((window as any).PDFLib) {
      resolve((window as any).PDFLib);
      return;
    }
    const existingScript = document.querySelector(`script[src="${PDFLIB_JS_URL}"]`) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve((window as any).PDFLib));
      existingScript.addEventListener('error', () => resolve(null));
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
    const existingScript = document.querySelector(`script[src="${HEIC2ANY_JS_URL}"]`) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve((window as any).heic2any));
      existingScript.addEventListener('error', () => resolve(null));
      return;
    }
    const script = document.createElement('script');
    script.src = HEIC2ANY_JS_URL;
    script.onload = () => resolve((window as any).heic2any);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

export async function buildDocumentPdf(
  srcBytes: ArrayBuffer,
  pageIndexes: number[],
  perSheet: 1 | 2 | 4
): Promise<Uint8Array> {
  const PDFLib = await loadPdfLibAsset();
  if (!PDFLib || !PDFLib.PDFDocument) {
    throw new Error('PDF layout engine failed to load. Please check your internet connection.');
  }
  const { PDFDocument, PageSizes } = PDFLib;

  let src: any;
  try {
    src = await PDFDocument.load(srcBytes);
  } catch (err: any) {
    const msg = String(err?.message || err).toLowerCase();
    if (msg.includes('encrypt') || msg.includes('password')) {
      throw new Error('This PDF is password-protected / encrypted. Please unlock it first before uploading.');
    }
    throw new Error('Could not read PDF structure: ' + (err?.message || 'Invalid PDF'));
  }

  const out = await PDFDocument.create();
  const validIndexes = pageIndexes.filter((idx) => idx >= 0 && idx < src.getPageCount());
  if (validIndexes.length === 0) {
    throw new Error('Selected page range is out of bounds for this PDF.');
  }

  const embedded = await out.embedPages(validIndexes.map((i) => src.getPage(i)));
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

function buildA4PdfFromJpegBytesPureJs(jpegBytes: Uint8Array, imgWidth: number, imgHeight: number): Blob {
  const encoder = new TextEncoder();
  const pageW = 595.28;
  const pageH = 841.89;
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteOffset = 0;

  const pushAscii = (str: string) => {
    const b = encoder.encode(str);
    chunks.push(b);
    byteOffset += b.length;
  };
  const pushBinary = (b: Uint8Array) => {
    chunks.push(b);
    byteOffset += b.length;
  };
  const markObj = (n: number) => {
    offsets[n] = byteOffset;
  };

  pushAscii('%PDF-1.4\n');
  pushBinary(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  markObj(1);
  pushAscii('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  markObj(2);
  pushAscii('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  markObj(3);
  pushAscii(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`
  );

  markObj(4);
  pushAscii(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBinary(jpegBytes);
  pushAscii('\nendstream\nendobj\n');

  const streamCmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const streamBytes = encoder.encode(streamCmd);
  markObj(5);
  pushAscii(`5 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`);
  pushBinary(streamBytes);
  pushAscii('\nendstream\nendobj\n');

  const xrefPos = byteOffset;
  pushAscii('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushAscii(`${String(offsets[i] || 0).padStart(10, '0')} 00000 n \n`);
  }
  pushAscii(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

async function convertJpegBlobToA4PdfBlob(
  jpegBlob: Blob,
  imgWidth: number = A4_300DPI_PX.w,
  imgHeight: number = A4_300DPI_PX.h
): Promise<Blob> {
  const arrayBuffer = await jpegBlob.arrayBuffer();
  const rawBytes = new Uint8Array(arrayBuffer);
  const PDFLib = await loadPdfLibAsset();

  if (PDFLib && PDFLib.PDFDocument) {
    try {
      const pdfDoc = await PDFLib.PDFDocument.create();
      const pageW = 595.28;
      const pageH = 841.89;
      const page = pdfDoc.addPage([pageW, pageH]);
      const jpgImage = await pdfDoc.embedJpg(rawBytes);
      page.drawImage(jpgImage, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH
      });
      const pdfBytes = await pdfDoc.save();
      if (pdfBytes && typeof pdfBytes[Symbol.iterator] === 'function') {
        return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      }
    } catch {
      // Fallback to pure-JS PDF builder
    }
  }

  return buildA4PdfFromJpegBytesPureJs(rawBytes, imgWidth, imgHeight);
}

async function convertMultiJpegBlobsToA4PdfBlob(jpegBlobs: Blob[]): Promise<Blob> {
  if (jpegBlobs.length === 1) {
    return convertJpegBlobToA4PdfBlob(jpegBlobs[0], A4_300DPI_PX.w, A4_300DPI_PX.h);
  }
  const PDFLib = await loadPdfLibAsset();
  if (!PDFLib || !PDFLib.PDFDocument) {
    throw new Error('PDF engine not loaded for 2-sided A4 document.');
  }
  const pdfDoc = await PDFLib.PDFDocument.create();
  const pageW = 595.28;
  const pageH = 841.89;
  for (const jBlob of jpegBlobs) {
    const rawBytes = new Uint8Array(await jBlob.arrayBuffer());
    const page = pdfDoc.addPage([pageW, pageH]);
    const jpgImage = await pdfDoc.embedJpg(rawBytes);
    page.drawImage(jpgImage, { x: 0, y: 0, width: pageW, height: pageH });
  }
  const pdfBytes = await pdfDoc.save();
  return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
}

async function rotateImageFilePhysically(sourceFile: File | Blob, deg: number, fileName: string): Promise<File> {
  const img = await loadImageElement(sourceFile);
  const canvas = document.createElement('canvas');
  const rad = ((deg % 360) * Math.PI) / 180;
  const isNinety = Math.abs(deg) % 180 === 90;

  canvas.width = isNinety ? img.height : img.width;
  canvas.height = isNinety ? img.width : img.height;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rad);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
  }

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Rotate blob failed'))), 'image/jpeg', 0.94);
  });
  return new File([blob], fileName, { type: 'image/jpeg' });
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function loadCashfreeScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Cashfree) {
      resolve(true);
      return;
    }
    const existingScript = document.querySelector(`script[src="${CASHFREE_JS_URL}"]`) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(Boolean((window as any).Cashfree)));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = CASHFREE_JS_URL;
    script.onload = () => resolve(Boolean((window as any).Cashfree));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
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
    const existingStyle = document.getElementById('rts-cropper-touch-styles');
    const cssText = `
      .cropper-point { width: 14px !important; height: 14px !important; background-color: #38bdf8 !important; opacity: 0.95 !important; border-radius: 50% !important; border: 2px solid #ffffff !important; }
      .cropper-point.point-se { width: 16px !important; height: 16px !important; }
      .cropper-line { background-color: #38bdf8 !important; opacity: 0.75 !important; }
      .cropper-view-box { outline: 2px solid #38bdf8 !important; }
    `;
    if (!existingStyle) {
      const style = document.createElement('style');
      style.id = 'rts-cropper-touch-styles';
      style.innerHTML = cssText;
      document.head.appendChild(style);
    } else {
      existingStyle.innerHTML = cssText;
    }

    if ((window as any).Cropper) {
      resolve(true);
      return;
    }
    const existingScript = document.querySelector(`script[src="${CROPPER_JS_URL}"]`) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = CROPPER_JS_URL;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

async function detectTrueFileKind(file: File): Promise<'pdf' | 'image' | 'heic' | 'invalid'> {
  try {
    const buffer = await file.slice(0, 16).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
      return 'pdf';
    }
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'image';
    }
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      return 'image';
    }
    if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
      if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].includes(brand)) {
        return 'heic';
      }
    }
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith('.heic') || lowerName.endsWith('.heif')) {
      return 'heic';
    }
    return 'invalid';
  } catch {
    return 'invalid';
  }
}

async function convertHeicToJpegFile(file: File): Promise<File> {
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
  if (!heic2any) {
    throw new Error('Could not load HEIC converter. Please convert the iPhone photo to JPG and try again.');
  }
  const converted = await heic2any({
    blob: file,
    toType: 'image/jpeg',
    quality: 0.92,
  });
  const resultBlob = Array.isArray(converted) ? converted[0] : converted;
  return new File([resultBlob], jpgName, { type: 'image/jpeg' });
}

async function compressLargeImageInBrowser(file: File): Promise<File> {
  if (file.size <= 1.8 * 1024 * 1024) return file;
  try {
    const img = await loadImageElement(file);
    const maxDim = 2500;
    let targetW = img.width;
    let targetH = img.height;
    if (targetW > maxDim || targetH > maxDim) {
      const ratio = Math.min(maxDim / targetW, maxDim / targetH);
      targetW = Math.round(targetW * ratio);
      targetH = Math.round(targetH * ratio);
    }
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob: Blob | null = await new Promise((res) => canvas.toBlob((b) => res(b), 'image/jpeg', 0.92));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

function calculateSheetsPerCopy(item: UploadedItem): number {
  if (item.fileKind === 'image') {
    return 1;
  }
  const perSide =
    item.layoutMode === 'grid_4' || item.layoutMode === 'passport_4' || item.layoutMode === 'passport_8'
      ? 4
      : item.layoutMode === 'id_card' || item.layoutMode === 'half_a4'
      ? 2
      : 1;
  const sidesNeeded = Math.ceil(item.pages / perSide);
  const sheetsPerCopy = item.isDoubleSided ? Math.ceil(sidesNeeded / 2) : sidesNeeded;
  return Math.max(1, sheetsPerCopy);
}

function calculateSheetsForItem(item: UploadedItem): number {
  return calculateSheetsPerCopy(item) * item.copies;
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

function PdfPreviewCanvas({ fileUrl }: { fileUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function renderPages() {
      setRendering(true);
      setRenderError(null);
      try {
        const res = await fetch(fileUrl);
        const arrayBuffer = await res.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const container = containerRef.current;
        if (!container || cancelled) return;
        container.innerHTML = '';

        const maxPagesToPreview = Math.min(pdf.numPages, 15);
        for (let pageNum = 1; pageNum <= maxPagesToPreview; pageNum++) {
          if (cancelled) break;
          const page = await pdf.getPage(pageNum);
          const unscaledViewport = page.getViewport({ scale: 1 });
          const targetWidth = Math.min(window.innerWidth - 48, 680);
          const scale = targetWidth / unscaledViewport.width;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = page.getViewport({ scale: scale * dpr });

          const wrapper = document.createElement('div');
          wrapper.className = 'w-full flex flex-col items-center gap-1';

          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
          canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
          canvas.className = 'bg-white rounded-xl shadow border border-slate-200 max-w-full';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            await page.render({ canvasContext: ctx, viewport }).promise;
          }

          const label = document.createElement('span');
          label.className = 'text-[10px] font-bold text-slate-500';
          label.textContent = `Page ${pageNum} of ${pdf.numPages}`;

          wrapper.appendChild(canvas);
          wrapper.appendChild(label);
          container.appendChild(wrapper);
        }

        if (pdf.numPages > maxPagesToPreview && !cancelled) {
          const note = document.createElement('p');
          note.className = 'text-[11px] font-bold text-slate-600 text-center py-2';
          note.textContent = `Showing first ${maxPagesToPreview} of ${pdf.numPages} pages in preview.`;
          container.appendChild(note);
        }
      } catch (err: any) {
        if (!cancelled) {
          setRenderError(err?.message || 'Could not render PDF preview.');
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    }
    renderPages();
    return () => {
      cancelled = true;
    };
  }, [fileUrl]);

  return (
    <div className="w-full flex flex-col items-center gap-3 p-2">
      {rendering && (
        <div className="py-10 text-xs font-extrabold text-emerald-700 animate-pulse">
          Rendering preview...
        </div>
      )}
      {renderError && (
        <div className="py-6 px-4 text-center space-y-2">
          <p className="text-xs font-bold text-rose-600">{renderError}</p>
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block px-4 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold"
          >
            Open PDF in New Tab
          </a>
        </div>
      )}
      <div ref={containerRef} className="w-full flex flex-col items-center gap-3" />
    </div>
  );
}

export default function KioskPage() {
  const { shopSlug } = useParams<{ shopSlug: string }>();
  const activeSlug = shopSlug || DEFAULT_SHOP_SLUG;
  const navigate = useNavigate();

  // Default kiosk language is English ('en'); users can switch to Malayalam with the header toggle
  const [lang, setLang] = useState<'en' | 'ml'>('en');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const t = KIOSK_TEXTS[lang];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const studioFrontInputRef = useRef<HTMLInputElement>(null);
  const studioBackInputRef = useRef<HTMLInputElement>(null);

  const [shop, setShop] = useState<ShopConfig | null>(null);
  const [pricingRules, setPricingRules] = useState<PricingRule[]>([]);
  const [loadingShop, setLoadingShop] = useState(true);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);

  const [scanUnlocked, setScanUnlocked] = useState(true);
  const [scanLockReason, setScanLockReason] = useState<ScanLockReason>('missing');
  const [activeSessionToken, setActiveSessionToken] = useState<string | null>(null);
  const [sessionSecondsLeft, setSessionSecondsLeft] = useState<number | null>(null);
  const [copiedLinkFallback, setCopiedLinkFallback] = useState(false);

  const [selectedServiceCategory, setSelectedServiceCategory] = useState<ServiceCategory>(null);
  const [items, setItems] = useState<UploadedItem[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [uploadErrorBanner, setUploadErrorBanner] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [launchingGateway, setLaunchingGateway] = useState(false);
  const [pendingCashfreeOrderId, setPendingCashfreeOrderId] = useState<string | null>(null);
  const [pendingPrintOrderNumber, setPendingPrintOrderNumber] = useState<string | null>(null);
  const [gatewayStatusHint, setGatewayStatusHint] = useState<string | null>(null);
  const completingCashfreeRef = useRef<boolean>(false);
  const verifyingCashfreeRef = useRef<boolean>(false);

  const [showOrderSummaryPopup, setShowOrderSummaryPopup] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [savingQr, setSavingQr] = useState(false);

  const warned2MinRef = useRef(false);
  const announcedPinRef = useRef(false);
  const announcedLockReasonRef = useRef<string | null>(null);

  const isShopVoiceActive = Boolean(
    shop?.plan_voice_alerts_allowed && shop?.voice_alerts_enabled && !voiceMuted
  );
  const activeVoiceLang: VoiceLang =
    shop?.voice_alerts_lang === 'ml' ? 'ml' : lang === 'ml' ? 'ml' : 'en';

  const announce = (enText: string, mlText: string) => {
    if (!isShopVoiceActive) return;
    speakTextWithFallback(enText, mlText, activeVoiceLang, { fallbackChimeIfNoMl: true });
  };

  // Memory-safe file preview modal state
  const [previewItem, setPreviewItem] = useState<{
    name: string;
    url: string;
    kind: 'pdf' | 'image';
    summary: string;
  } | null>(null);

  const openFilePreview = (item: UploadedItem) => {
    if (previewItem?.url) {
      URL.revokeObjectURL(previewItem.url);
    }
    const url = URL.createObjectURL(item.file);
    const kind: 'pdf' | 'image' =
      item.file.type === 'application/pdf' || item.file.name.toLowerCase().endsWith('.pdf')
        ? 'pdf'
        : 'image';
    const summary = `${item.pages} ${item.pages === 1 ? 'pg' : 'pgs'} • ${item.copies} ${item.copies === 1 ? 'copy' : 'copies'} • ${item.isColor ? 'Color' : 'B&W'} • ${item.isDoubleSided ? '2-Sided' : '1-Sided'}`;
    setPreviewItem({
      name: item.name,
      url,
      kind,
      summary,
    });
    speakStudioGuide('preview_file', activeVoiceLang, isShopVoiceActive);
  };

  const closeFilePreview = () => {
    if (previewItem?.url) {
      URL.revokeObjectURL(previewItem.url);
    }
    setPreviewItem(null);
  };

  useEffect(() => {
    return () => {
      if (previewItem?.url) {
        URL.revokeObjectURL(previewItem.url);
      }
    };
  }, [previewItem]);

  const [editingItem, setEditingItem] = useState<UploadedItem | null>(null);
  const [studioLayout, setStudioLayout] = useState<ImageLayoutType>('fit_a4');
  const [orientationMode, setOrientationMode] = useState<OrientationMode>('auto');
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [frontRotation, setFrontRotation] = useState<number>(0);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [backRotation, setBackRotation] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(105);
  const [contrast, setContrast] = useState<number>(110);
  const [applyingStudio, setApplyingStudio] = useState<boolean>(false);
  const [isRotatingFile, setIsRotatingFile] = useState<boolean>(false);
  const [freeCropMode, setFreeCropMode] = useState<boolean>(false);
  const [pinCropMode, setPinCropMode] = useState<boolean>(false);
  const [pins, setPins] = useState<[Point, Point, Point, Point]>([
    { x: 0.08, y: 0.08 },
    { x: 0.92, y: 0.08 },
    { x: 0.92, y: 0.92 },
    { x: 0.08, y: 0.92 },
  ]);

  const isFreshUploadRef = useRef<boolean>(false);

  const [activeCropSide, setActiveCropSide] = useState<'front' | 'back'>('front');
  const [cropperSourceUrl, setCropperSourceUrl] = useState<string | null>(null);
  const [croppedFrontBlob, setCroppedFrontBlob] = useState<Blob | null>(null);
  const [croppedBackBlob, setCroppedBackBlob] = useState<Blob | null>(null);
  const [cropAppliedToast, setCropAppliedToast] = useState<string | null>(null);
  const [isCropperReady, setIsCropperReady] = useState<boolean>(false);
  const cropperImageRef = useRef<HTMLImageElement>(null);
  const cropperInstanceRef = useRef<any>(null);

  const [showEditConfirmPopup, setShowEditConfirmPopup] = useState<boolean>(false);
  const [lastEditedItemId, setLastEditedItemId] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const previewBackCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    loadCropperAssets();
    loadPdfLibAsset();
  }, []);

  const loadShopAndPricing = async (silent = false) => {
    if (!silent) setLoadingShop(true);
    try {
      const { data: shopData } = await supabase.from('shops').select('*').eq('slug', activeSlug).single();

      if (shopData) {
        if (
          !shopData.qr_only_enabled &&
          shopData.direct_link_until &&
          new Date(shopData.direct_link_until).getTime() <= Date.now()
        ) {
          shopData.qr_only_enabled = true;
          shopData.direct_link_until = null;
          try {
            await supabase
              .from('shops')
              .update({ qr_only_enabled: true, direct_link_until: null })
              .eq('id', shopData.id);
          } catch {
            // Ignore if optional column not migrated yet
          }
        }

        setShop(shopData);
        const effectivePinGate =
          shopData.plan_pin_gate_allowed !== false && Boolean(shopData.is_pin_protected);
        if (!effectivePinGate) {
          setIsUnlocked(true);
        }

        const { data: pricingData } = await supabase.from('pricing_rules').select('*').eq('shop_id', shopData.id);
        if (pricingData) setPricingRules(pricingData);
      }
    } catch (err) {
      console.error('Failed to load shop kiosk:', err);
    } finally {
      if (!silent) setLoadingShop(false);
    }
  };

  useEffect(() => {
    loadShopAndPricing(false);

    const handleWakeUp = () => {
      if (document.visibilityState === 'visible') {
        loadShopAndPricing(true);
      }
    };
    window.addEventListener('focus', handleWakeUp);
    document.addEventListener('visibilitychange', handleWakeUp);
    return () => {
      window.removeEventListener('focus', handleWakeUp);
      document.removeEventListener('visibilitychange', handleWakeUp);
    };
  }, [activeSlug]);

  useEffect(() => {
    if (!shop) return;
    const params = new URLSearchParams(window.location.search);
    const returnedCfOrderId = (params.get('cf_order_id') || '').trim();
    const returnedPrintNo = (params.get('order_no') || '').trim();

    let savedCfOrderId = '';
    let savedPrintNo = '';
    try {
      savedCfOrderId = (sessionStorage.getItem(`rts_pending_cf_order_${shop.id}`) || '').trim();
      savedPrintNo = (sessionStorage.getItem(`rts_pending_print_no_${shop.id}`) || '').trim();
    } catch {
      // Ignore storage error
    }

    const targetCfId = returnedCfOrderId || savedCfOrderId;
    const targetPrintNo = returnedPrintNo || savedPrintNo;

    if (targetCfId && !pendingCashfreeOrderId) {
      setPendingCashfreeOrderId(targetCfId);
      if (targetPrintNo) {
        setPendingPrintOrderNumber(targetPrintNo);
      }
      setGatewayStatusHint(
        lang === 'ml'
          ? '⏳ പേയ്‌മെന്റ് പരിശോധിക്കുന്നു... ദയവായി കാത്തിരിക്കുക.'
          : '⏳ Verifying payment after redirect... please wait.'
      );
      if (returnedCfOrderId || returnedPrintNo) {
        try {
          params.delete('cf_order_id');
          params.delete('order_no');
          const nextSearch = params.toString();
          const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
          window.history.replaceState({}, document.title, nextUrl);
        } catch {
          // Ignore history restriction
        }
      }
    }
  }, [shop?.id, lang, pendingCashfreeOrderId]);

  useEffect(() => {
    if (!shop) return;

    const isQrOnly = Boolean(shop.qr_only_enabled);
    if (!isQrOnly) {
      setScanUnlocked(true);
      setSessionSecondsLeft(null);
      return;
    }

    const sessionMinutes = [5, 10, 15, 20].includes(Number(shop.scan_session_minutes))
      ? Number(shop.scan_session_minutes)
      : 10;
    const expectedStandeeToken =
      shop.qr_scan_token || localStorage.getItem(`rts_qr_token_${shop.id}`) || '';

    const params = new URLSearchParams(window.location.search);
    const urlScanToken = (params.get('scan') || '').trim();
    const storageKey = `rts_kiosk_scan_session_${shop.id}`;

    let cancelled = false;

    async function establishOrVerifyScanSession() {
      if (urlScanToken) {
        if (expectedStandeeToken && urlScanToken !== expectedStandeeToken) {
          if (!cancelled) {
            sessionStorage.removeItem(storageKey);
            setScanLockReason('revoked');
            setScanUnlocked(false);
            setSessionSecondsLeft(null);
          }
          return;
        }

        const expiresAtMs = Date.now() + sessionMinutes * 60 * 1000;
        const sessionToken = `sess_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;

        try {
          await supabase.from('scan_sessions').insert([
            {
              shop_id: shop!.id,
              session_token: sessionToken,
              status: 'active',
              expires_at: new Date(expiresAtMs).toISOString(),
              order_count: 0,
              page_total: 0
            }
          ]);
        } catch {
          // Safe fallback if scan_sessions table hasn't been created yet
        }

        sessionStorage.setItem(
          storageKey,
          JSON.stringify({
            standeeToken: urlScanToken,
            sessionToken,
            expiresAt: expiresAtMs,
            used: false
          })
        );

        try {
          window.history.replaceState({}, document.title, window.location.pathname);
        } catch {
          // Ignore history restriction
        }

        if (!cancelled) {
          setActiveSessionToken(sessionToken);
          setScanUnlocked(true);
          setSessionSecondsLeft(Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000)));
        }
        return;
      }

      try {
        const raw = sessionStorage.getItem(storageKey);
        if (!raw) {
          if (!cancelled) {
            setScanLockReason('missing');
            setScanUnlocked(false);
            setSessionSecondsLeft(null);
          }
          return;
        }

        const parsed = JSON.parse(raw);
        if (expectedStandeeToken && parsed.standeeToken && parsed.standeeToken !== expectedStandeeToken) {
          sessionStorage.removeItem(storageKey);
          if (!cancelled) {
            setScanLockReason('revoked');
            setScanUnlocked(false);
            setSessionSecondsLeft(null);
          }
          return;
        }

        if (parsed.used) {
          if (!cancelled) {
            setScanLockReason('used');
            setScanUnlocked(false);
            setSessionSecondsLeft(null);
          }
          return;
        }

        if (!parsed.expiresAt || Date.now() >= parsed.expiresAt) {
          sessionStorage.removeItem(storageKey);
          if (!cancelled) {
            setScanLockReason('expired');
            setScanUnlocked(false);
            setSessionSecondsLeft(null);
          }
          return;
        }

        if (parsed.sessionToken) {
          try {
            const { data: dbSess, error: dbErr } = await supabase
              .from('scan_sessions')
              .select('status, order_count, expires_at')
              .eq('session_token', parsed.sessionToken)
              .maybeSingle();

            if (!dbErr && dbSess) {
              if (dbSess.status === 'revoked') {
                sessionStorage.removeItem(storageKey);
                if (!cancelled) {
                  setScanLockReason('revoked');
                  setScanUnlocked(false);
                  setSessionSecondsLeft(null);
                }
                return;
              }
              if (dbSess.status === 'used' || (dbSess.order_count || 0) >= 1) {
                sessionStorage.removeItem(storageKey);
                if (!cancelled) {
                  setScanLockReason('used');
                  setScanUnlocked(false);
                  setSessionSecondsLeft(null);
                }
                return;
              }
            }
          } catch {
            // Safe fallback if table not migrated yet
          }
        }

        if (!cancelled) {
          setActiveSessionToken(parsed.sessionToken || null);
          setScanUnlocked(true);
          setSessionSecondsLeft(Math.max(0, Math.ceil((parsed.expiresAt - Date.now()) / 1000)));
        }
      } catch {
        if (!cancelled) {
          setScanLockReason('missing');
          setScanUnlocked(false);
        }
      }
    }

    establishOrVerifyScanSession();

    const timer = setInterval(() => {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (!raw) {
          setScanUnlocked(false);
          setSessionSecondsLeft(null);
          return;
        }
        const parsed = JSON.parse(raw);
        if (parsed.used) {
          setScanLockReason('used');
          setScanUnlocked(false);
          setSessionSecondsLeft(null);
          return;
        }
        const remainingSec = Math.ceil(((parsed.expiresAt || 0) - Date.now()) / 1000);
        if (remainingSec <= 0) {
          sessionStorage.removeItem(storageKey);
          setScanLockReason('expired');
          setScanUnlocked(false);
          setSessionSecondsLeft(0);
          setEditingItem(null);
          setShowCheckout(false);
        } else {
          setSessionSecondsLeft(remainingSec);
        }
      } catch {
        setScanUnlocked(false);
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [shop]);

  const clearPendingCashfreeSession = (shopId: string) => {
    try {
      sessionStorage.removeItem(`rts_pending_cf_order_${shopId}`);
      sessionStorage.removeItem(`rts_pending_print_no_${shopId}`);
    } catch {
      // Ignore storage error
    }
    setPendingCashfreeOrderId(null);
    setPendingPrintOrderNumber(null);
    setGatewayStatusHint(null);
  };

  const markOrderPaidLocally = async (
    targetShopId: string,
    targetPrintOrderNo: string | undefined,
    cfOrderId: string,
    isSplitMode: boolean
  ) => {
    if (!targetPrintOrderNo) {
      console.error('markOrderPaidLocally skipped: missing printOrderNumber for', cfOrderId);
      return;
    }
    const refTag = `${isSplitMode ? 'SPLIT_CF' : 'CASHFREE'}_${cfOrderId}`;

    const { error: ordErr } = await supabase
      .from('print_orders')
      .update({ status: 'paid', payment_ref: refTag })
      .eq('shop_id', targetShopId)
      .eq('order_number', targetPrintOrderNo);

    if (ordErr) {
      console.error('Failed to mark print_orders paid locally:', ordErr.message);
    }

    const { error: txErr } = await supabase
      .from('shop_transactions')
      .update({ status: 'paid', payment_ref: refTag })
      .eq('shop_id', targetShopId)
      .eq('order_number', targetPrintOrderNo);

    if (txErr) {
      console.error('Failed to mark shop_transactions paid locally:', txErr.message);
    }
  };

  useEffect(() => {
    if (!shop) return;

    const params = new URLSearchParams(window.location.search);
    const urlOrderId = (params.get('cf_order_id') || '').trim();
    const urlOrderNo = (params.get('order_no') || '').trim();
    const activeOrderId = (pendingCashfreeOrderId || urlOrderId || '').trim();
    if (!activeOrderId) return;

    if (urlOrderId || urlOrderNo) {
      try {
        if (urlOrderId) sessionStorage.setItem(`rts_pending_cf_order_${shop.id}`, urlOrderId);
        if (urlOrderNo) sessionStorage.setItem(`rts_pending_print_no_${shop.id}`, urlOrderNo);
        params.delete('cf_order_id');
        params.delete('order_no');
        const nextQuery = params.toString();
        window.history.replaceState({}, document.title, `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}`);
      } catch {
        // Ignore history/storage errors
      }
    }

    let stopped = false;
    const isSplitMode = Boolean(
      shop.split_payment_enabled &&
        shop.split_vendor_status === 'approved' &&
        shop.cashfree_vendor_id
    );

    const resolvedPrintOrderNo = (() => {
      if (pendingPrintOrderNumber) return pendingPrintOrderNumber;
      if (urlOrderNo) return urlOrderNo;
      try {
        return (sessionStorage.getItem(`rts_pending_print_no_${shop.id}`) || '').trim() || undefined;
      } catch {
        return undefined;
      }
    })();

    const checkOnce = async () => {
      if (stopped || completingCashfreeRef.current || verifyingCashfreeRef.current) return;
      verifyingCashfreeRef.current = true;
      try {
        const { data: verifyData, error: verifyErr } = await supabase.functions.invoke(
          'shop-gateway-checkout',
          {
            body: {
              action: isSplitMode ? 'verify_easy_split_order' : 'verify_order',
              shopId: shop.id,
              orderId: activeOrderId,
              printOrderNumber: resolvedPrintOrderNo
            }
          }
        );

        if (!stopped && !verifyErr && verifyData?.paid) {
          if (completingCashfreeRef.current) return;
          completingCashfreeRef.current = true;
          stopped = true;
          await markOrderPaidLocally(
            shop.id,
            resolvedPrintOrderNo,
            activeOrderId,
            isSplitMode
          );
          const finalOrderNo = resolvedPrintOrderNo || verifyData.orderId || activeOrderId;
          clearPendingCashfreeSession(shop.id);
          setLaunchingGateway(false);
          setShowCheckout(false);
          if (shop.qr_only_enabled) {
            try {
              const sk = `rts_kiosk_scan_session_${shop.id}`;
              const raw = sessionStorage.getItem(sk);
              if (raw) {
                const parsed = JSON.parse(raw);
                sessionStorage.setItem(sk, JSON.stringify({ ...parsed, used: true }));
              }
            } catch {
              // Ignore
            }
          }
          navigate(`/shop/${shop.slug}/order/${finalOrderNo}`, { replace: true });
        }
      } catch {
        // Ignore transient network errors
      } finally {
        verifyingCashfreeRef.current = false;
      }
    };

    checkOnce();
    const handleReturnToBrowser = () => {
      if (document.visibilityState === 'visible') {
        checkOnce();
      }
    };

    window.addEventListener('focus', checkOnce);
    window.addEventListener('pageshow', checkOnce);
    document.addEventListener('visibilitychange', handleReturnToBrowser);
    const bgInterval = setInterval(checkOnce, 2500);

    return () => {
      stopped = true;
      window.removeEventListener('focus', checkOnce);
      window.removeEventListener('pageshow', checkOnce);
      document.removeEventListener('visibilitychange', handleReturnToBrowser);
      clearInterval(bgInterval);
    };
  }, [
    pendingCashfreeOrderId,
    pendingPrintOrderNumber,
    shop?.id,
    shop?.slug,
    shop?.split_payment_enabled,
    shop?.split_vendor_status,
    shop?.cashfree_vendor_id,
    shop?.qr_only_enabled,
    navigate
  ]);
  // ======================== END OF PART 1 OF 2 ========================
  // ======================== KioskPage.tsx — PART 2 OF 2 ========================
  const isPinGateActive =
    shop?.plan_pin_gate_allowed !== false && Boolean(shop?.is_pin_protected);

  // Voice Alert: Prompt for Counter PIN below scanner
  useEffect(() => {
    if (!isShopVoiceActive || !shop) return;
    if (isPinGateActive && !isUnlocked && scanUnlocked && !announcedPinRef.current) {
      announcedPinRef.current = true;
      speakKioskCue('enter_pin', activeVoiceLang);
    }
  }, [isShopVoiceActive, shop, isPinGateActive, isUnlocked, scanUnlocked, activeVoiceLang]);

  // Voice Alert: 2-minute window expiry warning
  useEffect(() => {
    if (!isShopVoiceActive || !shop?.qr_only_enabled || !scanUnlocked) return;
    if (
      sessionSecondsLeft !== null &&
      sessionSecondsLeft <= 120 &&
      sessionSecondsLeft > 0 &&
      !warned2MinRef.current
    ) {
      warned2MinRef.current = true;
      speakKioskCue('session_warning_2m', activeVoiceLang);
    }
    if (sessionSecondsLeft !== null && sessionSecondsLeft > 120) {
      warned2MinRef.current = false;
    }
  }, [isShopVoiceActive, shop?.qr_only_enabled, scanUnlocked, sessionSecondsLeft, activeVoiceLang]);

  // Voice Alert: Expired / Already-used window on refresh (when link sharing is OFF)
  useEffect(() => {
    if (!isShopVoiceActive || !shop?.qr_only_enabled || scanUnlocked) {
      announcedLockReasonRef.current = null;
      return;
    }
    if (announcedLockReasonRef.current === scanLockReason) return;
    announcedLockReasonRef.current = scanLockReason;

    if (scanLockReason === 'used') {
      speakKioskCue('session_used', activeVoiceLang);
    } else {
      speakKioskCue('session_expired', activeVoiceLang);
    }
  }, [isShopVoiceActive, shop?.qr_only_enabled, scanUnlocked, scanLockReason, activeVoiceLang]);

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop) return;

    if (enteredPin.trim() === (shop.counter_pin || '1234').trim()) {
      setIsUnlocked(true);
      setPinError(false);
      announce(
        `Welcome to ${shop.name}. Please upload your document or photo.`,
        `${shop.name}-ലേക്ക് സ്വാഗതം. ദയവായി നിങ്ങളുടെ ഡോക്യുമെന്റോ ഫോട്ടോയോ അപ്‌ലോഡ് ചെയ്യുക.`
      );
    } else {
      setPinError(true);
      setEnteredPin('');
      if (isShopVoiceActive) {
        speakKioskCue('pin_incorrect', activeVoiceLang);
      }
    }
  };

  const getPageCount = async (file: File): Promise<number> => {
    const arrayBuffer = await file.arrayBuffer();

    // Primary: pdf.js
    try {
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer.slice(0) }).promise;
      if (pdf.numPages && pdf.numPages > 0) return pdf.numPages;
    } catch (err) {
      console.warn('pdf.js page count failed, trying pdf-lib fallback:', err);
    }

    // Fallback: pdf-lib (already loaded in this file)
    try {
      const PDFLib = await loadPdfLibAsset();
      if (PDFLib?.PDFDocument) {
        const srcDoc = await PDFLib.PDFDocument.load(arrayBuffer.slice(0), {
          ignoreEncryption: true,
        });
        const count = srcDoc.getPageCount();
        if (count > 0) return count;
      }
    } catch (err) {
      console.error('pdf-lib page count fallback failed:', err);
    }

    return 1;
  };

  const handleCategoryClick = (category: ServiceCategory) => {
    setSelectedServiceCategory(category);
    if (isShopVoiceActive) {
      speakKioskCue('pick_file', activeVoiceLang);
    }
    setTimeout(() => {
      if (fileInputRef.current) fileInputRef.current.click();
    }, 60);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    const allowId = shop?.plan_id_card_allowed !== false && shop?.id_card_enabled !== false;
    const allowPassport = shop?.plan_passport_allowed !== false && shop?.passport_enabled !== false;
    const allowDuplex = shop?.plan_duplex_allowed !== false && shop?.duplex_supported !== false;

    setIsProcessingFiles(true);
    setUploadErrorBanner(null);
    const newPdfItems: UploadedItem[] = [];
    const newImageItems: UploadedItem[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const rawFile = selectedFiles[i];

      if (rawFile.size > MAX_FILE_SIZE_BYTES) {
        setUploadErrorBanner(`"${rawFile.name}": ${t.fileTooLargeMsg}`);
        alert(`"${rawFile.name}"\n\n${t.fileTooLargeMsg}`);
        continue;
      }

      const detectedKind = await detectTrueFileKind(rawFile);
      if (detectedKind === 'invalid') {
        setUploadErrorBanner(`"${rawFile.name}": ${t.invalidFileMsg}`);
        alert(`"${rawFile.name}"\n\n${t.invalidFileMsg}`);
        continue;
      }

      let processedFile = rawFile;
      const fileKind: 'pdf' | 'image' = detectedKind === 'pdf' ? 'pdf' : 'image';

      if (detectedKind === 'heic') {
        try {
          processedFile = await convertHeicToJpegFile(rawFile);
        } catch (heicErr: any) {
          setUploadErrorBanner(`"${rawFile.name}": ${heicErr?.message || 'HEIC conversion failed'}`);
          continue;
        }
      }

      const file = fileKind === 'image' ? await compressLargeImageInBrowser(processedFile) : processedFile;
      const pages = fileKind === 'pdf' ? await getPageCount(file) : 1;

      let initialLayout: ImageLayoutType = 'fit_a4';
      if (fileKind === 'image') {
        if (selectedServiceCategory === 'id_card' && allowId) initialLayout = 'id_card';
        else if (selectedServiceCategory === 'photo' && allowPassport) initialLayout = 'passport_4';
        else if (selectedServiceCategory === 'document') initialLayout = 'fit_a4';
      }

      const newItem: UploadedItem = {
        id: `${Date.now()}-${i}-${Math.random().toString(36).substr(2, 5)}`,
        file,
        originalFile: file,
        backOriginalFile: null,
        croppedFrontBlob: null,
        croppedBackBlob: null,
        fileKind,
        name: rawFile.name,
        size: file.size,
        totalPdfPages: pages,
        pages,
        copies: 1,
        isColor: selectedServiceCategory === 'photo' && allowPassport ? true : false,
        isDoubleSided: false,
        paperSize: 'A4',
        layoutMode: initialLayout,
        pageRangeText: '',
        hasBackImage: false,
        serviceCategory: selectedServiceCategory
      };

      if (fileKind === 'pdf') {
        newPdfItems.push(newItem);
      } else {
        newImageItems.push(newItem);
      }
    }

    if (
      newImageItems.length >= 2 &&
      ((selectedServiceCategory === 'id_card' && allowId) ||
        (selectedServiceCategory === 'document' && allowDuplex))
    ) {
      const targetLayout: ImageLayoutType =
        selectedServiceCategory === 'id_card' && allowId ? 'id_card' : 'duplex_a4';
      const pairedItem: UploadedItem = {
        ...newImageItems[0],
        backOriginalFile: newImageItems[1].originalFile,
        hasBackImage: true,
        isDoubleSided: targetLayout === 'duplex_a4',
        pages: targetLayout === 'duplex_a4' ? 2 : 1,
        layoutMode: targetLayout
      };
      const extraImages = newImageItems.slice(2);
      setItems((prev) => [...prev, ...newPdfItems, pairedItem, ...extraImages]);
      isFreshUploadRef.current = true;
      openImageStudio(pairedItem, newImageItems[1].originalFile);
      if (isShopVoiceActive) speakKioskCue('file_uploaded', activeVoiceLang);
    } else if (newImageItems.length > 0) {
      setItems((prev) => [...prev, ...newPdfItems, ...newImageItems]);
      isFreshUploadRef.current = true;
      openImageStudio(newImageItems[0]);
      if (isShopVoiceActive) speakKioskCue('file_uploaded', activeVoiceLang);
    } else if (newPdfItems.length > 0) {
      setItems((prev) => [...prev, ...newPdfItems]);
      if (isShopVoiceActive) speakKioskCue('file_uploaded', activeVoiceLang);
    }

    setIsProcessingFiles(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const activeSlot = (): Slot | null => {
    if (freeCropMode) return null;
    const spec = slotSpec(studioLayout, Boolean(backFile));
    if (!spec) return null;
    return spec.slots[activeCropSide === 'back' ? Math.min(1, spec.slots.length - 1) : 0];
  };

  const openImageStudio = (item: UploadedItem, preloadedBackFile?: File | null) => {
    const allowId = shop?.plan_id_card_allowed !== false && shop?.id_card_enabled !== false;
    const allowPassport = shop?.plan_passport_allowed !== false && shop?.passport_enabled !== false;
    const allowHalfA4 = shop?.plan_half_a4_allowed !== false && shop?.half_a4_enabled !== false;
    const allowDuplex = shop?.plan_duplex_allowed !== false && shop?.duplex_supported !== false;

    setEditingItem(item);
    setFrontFile(item.originalFile);
    let initialLayout: ImageLayoutType =
      item.serviceCategory === 'id_card' && allowId
        ? 'id_card'
        : item.serviceCategory === 'photo' && allowPassport
        ? item.layoutMode === 'passport_8'
          ? 'passport_8'
          : 'passport_4'
        : item.layoutMode;

    if (initialLayout === 'id_card' && !allowId) initialLayout = 'fit_a4';
    if ((initialLayout === 'passport_4' || initialLayout === 'passport_8') && !allowPassport) initialLayout = 'fit_a4';
    if (initialLayout === 'half_a4' && !allowHalfA4) initialLayout = 'fit_a4';
    if (initialLayout === 'duplex_a4' && !allowDuplex) initialLayout = 'fit_a4';

    const shouldLockRatio =
      initialLayout === 'id_card' || initialLayout === 'passport_4' || initialLayout === 'passport_8';

    setStudioLayout(initialLayout);
    setFreeCropMode(!shouldLockRatio);
    setPinCropMode(false);
    setOrientationMode('auto');
    setActiveCropSide('front');
    setFrontRotation(0);

    let resolvedBack = preloadedBackFile !== undefined ? preloadedBackFile : item.backOriginalFile || null;
    if (!resolvedBack && (initialLayout === 'id_card' || initialLayout === 'half_a4' || initialLayout === 'duplex_a4')) {
      const candidate = items.find(
        (other) =>
          other.id !== item.id &&
          other.fileKind === 'image' &&
          !other.hasBackImage &&
          !other.backOriginalFile
      );
      if (candidate) {
        resolvedBack = candidate.originalFile;
        setItems((prev) => prev.filter((other) => other.id !== candidate.id));
      }
    }

    setBackFile(resolvedBack);
    setBackRotation(0);
    setCroppedFrontBlob(item.croppedFrontBlob || null);
    setCroppedBackBlob(item.croppedBackBlob || null);
    setBrightness(105);
    setContrast(110);
  };

  const applyCropperRatioForCurrentState = (layout: ImageLayoutType, useFree: boolean) => {
    if (!cropperInstanceRef.current || !isCropperReady) return;
    if (useFree) {
      cropperInstanceRef.current.setAspectRatio(NaN);
    } else {
      const lockedRatio = STANDARD_RATIOS[layout];
      if (lockedRatio) {
        cropperInstanceRef.current.setAspectRatio(lockedRatio);
      } else {
        const spec = slotSpec(layout, Boolean(backFile));
        const slot = spec?.slots[activeCropSide === 'back' ? Math.min(1, spec.slots.length - 1) : 0];
        cropperInstanceRef.current.setAspectRatio(slot ? slot.w / slot.h : NaN);
      }
    }
    cropperInstanceRef.current.reset();
  };

  const handleSelectStudioLayout = (layout: ImageLayoutType) => {
    const shouldLockRatio =
      layout === 'id_card' || layout === 'passport_4' || layout === 'passport_8';

    setStudioLayout(layout);
    setFreeCropMode(!shouldLockRatio);
    setCroppedFrontBlob(null);
    setCroppedBackBlob(null);

    if (
      layout === 'fit_a4' ||
      layout === 'duplex_a4' ||
      layout === 'half_a4' ||
      layout === 'id_card' ||
      layout === 'passport_4' ||
      layout === 'passport_8'
    ) {
      speakStudioGuide(layout as StudioGuideKey, activeVoiceLang, isShopVoiceActive);
    }

    let nextBack = backFile;
    if ((layout === 'id_card' || layout === 'half_a4' || layout === 'duplex_a4') && !nextBack && editingItem) {
      const candidate = items.find(
        (other) =>
          other.id !== editingItem.id &&
          other.fileKind === 'image' &&
          !other.hasBackImage &&
          !other.backOriginalFile
      );
      if (candidate) {
        nextBack = candidate.originalFile;
        setBackFile(candidate.originalFile);
        setItems((prev) => prev.filter((other) => other.id !== candidate.id));
      }
    }

    setTimeout(() => {
      const ratio = shouldLockRatio ? STANDARD_RATIOS[layout] : NaN;
      if (cropperInstanceRef.current && isCropperReady) {
        cropperInstanceRef.current.setAspectRatio(ratio ?? NaN);
        cropperInstanceRef.current.reset();
      }
    }, 30);
  };

  const handleToggleFreeCrop = (nextFree: boolean) => {
    setFreeCropMode(nextFree);
    setPinCropMode(false);
    setCroppedFrontBlob(null);
    setCroppedBackBlob(null);
    applyCropperRatioForCurrentState(studioLayout, nextFree);
    if (nextFree) {
      speakStudioGuide('free_crop', activeVoiceLang, isShopVoiceActive);
    }
  };

  useEffect(() => {
    if (!editingItem) {
      if (cropperInstanceRef.current) {
        cropperInstanceRef.current.destroy();
        cropperInstanceRef.current = null;
      }
      setIsCropperReady(false);
      setCropperSourceUrl(null);
      return;
    }
    const targetFile = activeCropSide === 'front' ? frontFile : backFile;
    if (!targetFile) {
      setIsCropperReady(false);
      setCropperSourceUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(targetFile);
    setCropperSourceUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [editingItem, activeCropSide, frontFile, backFile]);

  useEffect(() => {
    if (pinCropMode) {
      if (cropperInstanceRef.current) {
        cropperInstanceRef.current.destroy();
        cropperInstanceRef.current = null;
      }
      setIsCropperReady(false);
      return;
    }

    let mounted = true;
    async function initCropper() {
      if (!cropperSourceUrl || !cropperImageRef.current) return;
      const loaded = await loadCropperAssets();
      if (!loaded || !mounted || !cropperImageRef.current) return;

      if (cropperInstanceRef.current) {
        cropperInstanceRef.current.destroy();
        cropperInstanceRef.current = null;
      }
      setIsCropperReady(false);

      const CropperClass = (window as any).Cropper;
      if (!CropperClass) return;

      const initialRatio = !freeCropMode ? STANDARD_RATIOS[studioLayout] : undefined;
      const initialSpec = !freeCropMode && !initialRatio ? slotSpec(studioLayout, Boolean(backFile)) : null;
      const initialSlot = initialSpec?.slots[activeCropSide === 'back' ? Math.min(1, initialSpec.slots.length - 1) : 0];

      cropperInstanceRef.current = new CropperClass(cropperImageRef.current, {
        aspectRatio: initialRatio ?? (initialSlot ? initialSlot.w / initialSlot.h : NaN),
        viewMode: 1,
        dragMode: 'none',
        movable: false,
        zoomOnTouch: false,
        zoomOnWheel: false,
        autoCropArea: 0.94,
        responsive: true,
        restore: false,
        checkOrientation: true,
        guides: true,
        center: true,
        highlight: false,
        cropBoxMovable: true,
        cropBoxResizable: true,
        toggleDragModeOnDblclick: false,
        ready() {
          if (mounted) {
            setIsCropperReady(true);
          }
        }
      });
    }
    initCropper();

    return () => {
      mounted = false;
      setIsCropperReady(false);
      if (cropperInstanceRef.current) {
        cropperInstanceRef.current.destroy();
        cropperInstanceRef.current = null;
      }
    };
  }, [cropperSourceUrl, pinCropMode]);

  const extractCurrentCropperBlob = async (): Promise<Blob | null> => {
    const targetSlot =
      studioLayout === 'id_card'
        ? LAYOUTS.id_card_pair.slots[0]
        : studioLayout === 'passport_4'
        ? LAYOUTS.passport_4.slots[0]
        : studioLayout === 'passport_8'
        ? LAYOUTS.passport_8.slots[0]
        : activeSlot();

    if (pinCropMode) {
      const activeFile = activeCropSide === 'front' ? frontFile : backFile;
      if (!activeFile) return null;
      const targetDims = targetSlot ? slotToPx(targetSlot) : { width: 1240, height: 1754 };
      return warpFourPointsToBlob(activeFile, pins, targetDims.width, targetDims.height);
    }

    if (!cropperInstanceRef.current || !isCropperReady) return null;

    const croppedCanvas = cropperInstanceRef.current.getCroppedCanvas({
      ...(targetSlot
        ? slotToPx(targetSlot)
        : {
            maxWidth: A4_300DPI_PX.w,
            maxHeight: A4_300DPI_PX.h,
          }),
      fillColor: '#ffffff',
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high',
    });
    if (!croppedCanvas || croppedCanvas.width === 0 || croppedCanvas.height === 0) return null;

    const blob: Blob | null = await new Promise((res) =>
      croppedCanvas.toBlob((b: Blob | null) => res(b), 'image/jpeg', 0.94)
    );
    return blob;
  };

  const handleUseThisCrop = async () => {
    const blob = await extractCurrentCropperBlob();
    if (!blob) return;

    if (activeCropSide === 'front') {
      setCroppedFrontBlob(blob);
      setFrontRotation(0);
      setCropAppliedToast(
        lang === 'en' ? '✅ Top / Front crop saved!' : '✅ മുൻവശം / മുകളിലെ ഭാഗം ക്രോപ്പ് സേവ് ചെയ്തു!'
      );
      if ((studioLayout === 'id_card' || studioLayout === 'half_a4' || studioLayout === 'duplex_a4') && backFile && !croppedBackBlob) {
        setTimeout(() => setActiveCropSide('back'), 350);
      }
    } else {
      setCroppedBackBlob(blob);
      setBackRotation(0);
      setCropAppliedToast(
        lang === 'en' ? '✅ Bottom / Back crop saved!' : '✅ താഴത്തെ / പിൻവശം ക്രോപ്പ് സേവ് ചെയ്തു!'
      );
    }
    speakStudioGuide('save_crop', activeVoiceLang, isShopVoiceActive);
    setTimeout(() => setCropAppliedToast(null), 2000);
  };

  const handleResetCropper = () => {
    if (pinCropMode) {
      setPins([
        { x: 0.08, y: 0.08 },
        { x: 0.92, y: 0.08 },
        { x: 0.92, y: 0.92 },
        { x: 0.08, y: 0.92 },
      ]);
    } else if (cropperInstanceRef.current && isCropperReady) {
      cropperInstanceRef.current.reset();
    }
    if (activeCropSide === 'front') {
      setCroppedFrontBlob(null);
      setFrontRotation(0);
    } else {
      setCroppedBackBlob(null);
      setBackRotation(0);
    }
    speakStudioGuide('reset_crop', activeVoiceLang, isShopVoiceActive);
  };

  const handleRotateCropper = async (deg: number) => {
    if (isRotatingFile) return;
    const targetFile = activeCropSide === 'front' ? frontFile : backFile;
    if (!targetFile) return;

    setIsRotatingFile(true);
    try {
      const rotatedFile = await rotateImageFilePhysically(targetFile, deg, targetFile.name);
      if (activeCropSide === 'front') {
        setFrontFile(rotatedFile);
        setCroppedFrontBlob(null);
        setFrontRotation(0);
      } else {
        setBackFile(rotatedFile);
        setCroppedBackBlob(null);
        setBackRotation(0);
      }
      speakStudioGuide('rotate', activeVoiceLang, isShopVoiceActive);
    } catch (err) {
      console.error('Physical rotation error:', err);
    } finally {
      setIsRotatingFile(false);
    }
  };

  const handleSwitchCropSideTab = async (targetSide: 'front' | 'back') => {
    if (targetSide === activeCropSide) return;
    const currentBlob = await extractCurrentCropperBlob();
    if (currentBlob) {
      if (activeCropSide === 'front') {
        setCroppedFrontBlob(currentBlob);
      } else {
        setCroppedBackBlob(currentBlob);
      }
    }
    if (targetSide === 'back' && !backFile) {
      studioBackInputRef.current?.click();
    }
    setActiveCropSide(targetSide);
  };

  const handleRemoveFrontInStudio = () => {
    if (backFile) {
      setFrontFile(backFile);
      setCroppedFrontBlob(croppedBackBlob);
      setFrontRotation(backRotation);
      setBackFile(null);
      setCroppedBackBlob(null);
      setBackRotation(0);
      setActiveCropSide('front');
    } else {
      setFrontFile(null);
      setCroppedFrontBlob(null);
      setFrontRotation(0);
    }
  };

  const handleCloseStudio = () => {
    if (isFreshUploadRef.current && editingItem) {
      removeItem(editingItem.id);
    }
    isFreshUploadRef.current = false;
    setEditingItem(null);
  };

  const handleDeleteItemFromStudio = () => {
    if (!editingItem) return;
    removeItem(editingItem.id);
    isFreshUploadRef.current = false;
    setEditingItem(null);
  };

  const resolveOrientationRotation = (
    img: HTMLImageElement,
    layout: ImageLayoutType,
    rotationDeg: number,
    mode: OrientationMode
  ): number => {
    let rot = rotationDeg;
    if (layout === 'fit_a4' || layout === 'duplex_a4') {
      const isLandscapeImg = img.width > img.height * 1.15;
      if (mode === 'landscape' && !isLandscapeImg) {
        rot = (rot + 90) % 360;
      } else if (mode === 'portrait' && isLandscapeImg) {
        rot = (rot + 90) % 360;
      } else if (mode === 'auto' && isLandscapeImg) {
        rot = (rot + 90) % 360;
      }
    }
    return rot;
  };

  const drawSlotMm = (
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    img: HTMLImageElement,
    slot: Slot,
    rotationDeg: number,
    drawCutBorder: boolean,
    fillSlotExactly: boolean,
    grayscale: boolean = false
  ) => {
    const scaleFromMm = canvasW / A4_MM.w;
    const targetX = Math.round(slot.x * scaleFromMm);
    const targetY = Math.round(slot.y * scaleFromMm);
    const targetW = Math.round(slot.w * scaleFromMm);
    const targetH = Math.round(slot.h * scaleFromMm);

    const offCanvas = document.createElement('canvas');
    const rad = ((rotationDeg % 360) * Math.PI) / 180;
    const sin = Math.abs(Math.sin(rad));
    const cos = Math.abs(Math.cos(rad));

    const outW = Math.max(1, Math.round(img.width * cos + img.height * sin));
    const outH = Math.max(1, Math.round(img.width * sin + img.height * cos));
    offCanvas.width = outW;
    offCanvas.height = outH;

    const offCtx = offCanvas.getContext('2d');
    if (offCtx) {
      offCtx.fillStyle = '#ffffff';
      offCtx.fillRect(0, 0, outW, outH);
      offCtx.translate(outW / 2, outH / 2);
      offCtx.rotate(rad);
      offCtx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height);
    }

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(targetX, targetY, targetW, targetH);

    const slotCanvas = document.createElement('canvas');
    slotCanvas.width = Math.max(1, targetW);
    slotCanvas.height = Math.max(1, targetH);
    const slotCtx = slotCanvas.getContext('2d');
    if (slotCtx) {
      slotCtx.fillStyle = '#ffffff';
      slotCtx.fillRect(0, 0, targetW, targetH);
      if (fillSlotExactly && (!freeCropMode || pinCropMode)) {
        slotCtx.drawImage(offCanvas, 0, 0, outW, outH, 0, 0, targetW, targetH);
      } else {
        const { w, h, dx, dy } = fitInside(outW, outH, targetW, targetH);
        slotCtx.drawImage(offCanvas, 0, 0, outW, outH, dx, dy, w, h);
      }
      applyPixelBrightnessContrast(slotCtx, targetW, targetH, brightness, contrast, grayscale);
      ctx.drawImage(slotCanvas, targetX, targetY);
    }

    if (drawCutBorder) {
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = Math.max(1, Math.round(0.3 * scaleFromMm));
      ctx.setLineDash([Math.round(1.5 * scaleFromMm), Math.round(1.2 * scaleFromMm)]);
      ctx.strokeRect(targetX, targetY, targetW, targetH);
    }
    ctx.restore();
  };

  const composeA4SheetOnCanvas = async (
    canvas: HTMLCanvasElement,
    layout: ImageLayoutType,
    fSource: File | Blob,
    bSource: File | Blob | null,
    isFrontCropped: boolean,
    isBackCropped: boolean,
    fRot: number,
    bRot: number,
    grayscale: boolean = false,
    mode: OrientationMode = orientationMode
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const frontImg = await loadImageElement(fSource);
    const backImg = bSource ? await loadImageElement(bSource) : null;
    const effFrontRot = resolveOrientationRotation(frontImg, layout, isFrontCropped ? 0 : fRot, mode);
    const effBackRot = backImg ? resolveOrientationRotation(backImg, layout, isBackCropped ? 0 : bRot, mode) : 0;

    if (layout === 'id_card') {
      if (backImg) {
        drawSlotMm(ctx, canvas.width, frontImg, LAYOUTS.id_card_pair.slots[0], effFrontRot, true, isFrontCropped, grayscale);
        drawSlotMm(ctx, canvas.width, backImg, LAYOUTS.id_card_pair.slots[1], effBackRot, true, isBackCropped, grayscale);
      } else {
        drawSlotMm(ctx, canvas.width, frontImg, LAYOUTS.id_card_single.slots[0], effFrontRot, true, isFrontCropped, grayscale);
      }
    } else if (layout === 'passport_4') {
      for (const slot of LAYOUTS.passport_4.slots) {
        drawSlotMm(ctx, canvas.width, frontImg, slot, effFrontRot, true, isFrontCropped, grayscale);
      }
    } else if (layout === 'passport_8') {
      for (const slot of LAYOUTS.passport_8.slots) {
        drawSlotMm(ctx, canvas.width, frontImg, slot, effFrontRot, true, isFrontCropped, grayscale);
      }
    } else if (layout === 'half_a4') {
      drawSlotMm(ctx, canvas.width, frontImg, LAYOUTS.half_page_pair.slots[0], effFrontRot, false, isFrontCropped, grayscale);
      if (backImg) {
        drawSlotMm(ctx, canvas.width, backImg, LAYOUTS.half_page_pair.slots[1], effBackRot, false, isBackCropped, grayscale);
      }
    } else {
      drawSlotMm(ctx, canvas.width, frontImg, LAYOUTS.fit_a4.slots[0], effFrontRot, false, false, grayscale);
    }
  };

  useEffect(() => {
    let active = true;
    async function renderPreview() {
      if (!editingItem || !previewCanvasRef.current) return;
      const canvas = previewCanvasRef.current;
      canvas.width = 420;
      canvas.height = 594;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (!frontFile) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No Image Selected', canvas.width / 2, canvas.height / 2);
        return;
      }

      try {
        await composeA4SheetOnCanvas(
          canvas,
          studioLayout === 'duplex_a4' ? 'fit_a4' : studioLayout,
          croppedFrontBlob || frontFile,
          studioLayout === 'duplex_a4' ? null : backFile ? croppedBackBlob || backFile : null,
          Boolean(croppedFrontBlob),
          Boolean(croppedBackBlob),
          frontRotation,
          backRotation,
          !editingItem.isColor,
          orientationMode
        );

        if (studioLayout === 'duplex_a4' && previewBackCanvasRef.current) {
          const backCanvas = previewBackCanvasRef.current;
          backCanvas.width = 420;
          backCanvas.height = 594;
          const bCtx = backCanvas.getContext('2d');
          if (bCtx) {
            if (backFile) {
              await composeA4SheetOnCanvas(
                backCanvas,
                'fit_a4',
                croppedBackBlob || backFile,
                null,
                Boolean(croppedBackBlob),
                false,
                backRotation,
                0,
                !editingItem.isColor,
                orientationMode
              );
            } else {
              bCtx.fillStyle = '#ffffff';
              bCtx.fillRect(0, 0, backCanvas.width, backCanvas.height);
              bCtx.fillStyle = '#94a3b8';
              bCtx.font = 'bold 13px sans-serif';
              bCtx.textAlign = 'center';
              bCtx.fillText('2. Back Side (Optional)', backCanvas.width / 2, backCanvas.height / 2);
            }
          }
        }
        if (!active) return;
      } catch (err) {
        console.error('Preview render error:', err);
      }
    }
    renderPreview();
    return () => {
      active = false;
    };
  }, [
    editingItem,
    frontFile,
    croppedFrontBlob,
    studioLayout,
    orientationMode,
    frontRotation,
    backFile,
    croppedBackBlob,
    backRotation,
    brightness,
    contrast,
    freeCropMode,
    pinCropMode
  ]);

  const handleApplyImageStudio = async () => {
    if (!editingItem || !frontFile) return;

    setApplyingStudio(true);

    try {
      let finalFrontBlob = croppedFrontBlob;
      let finalBackBlob = croppedBackBlob;

      const latestActiveBlob = await extractCurrentCropperBlob();
      if (latestActiveBlob) {
        if (activeCropSide === 'front') {
          finalFrontBlob = latestActiveBlob;
          setCroppedFrontBlob(latestActiveBlob);
        } else if (activeCropSide === 'back') {
          finalBackBlob = latestActiveBlob;
          setCroppedBackBlob(latestActiveBlob);
        }
      }

      const hiCanvas = document.createElement('canvas');
      hiCanvas.width = A4_300DPI_PX.w;
      hiCanvas.height = A4_300DPI_PX.h;

      await composeA4SheetOnCanvas(
        hiCanvas,
        studioLayout === 'duplex_a4' ? 'fit_a4' : studioLayout,
        finalFrontBlob || frontFile,
        studioLayout === 'duplex_a4' ? null : backFile ? finalBackBlob || backFile : null,
        Boolean(finalFrontBlob),
        Boolean(finalBackBlob),
        frontRotation,
        backRotation,
        false, // Always keep PDF full-color; B&W/Color is controlled by the print button
        orientationMode
      );

      const frontJpegBlob: Blob = await new Promise((resolve, reject) => {
        hiCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob failed'))), 'image/jpeg', 0.93);
      });

      const pageBlobs: Blob[] = [frontJpegBlob];
      const isDuplexPair = studioLayout === 'duplex_a4' && Boolean(backFile);

      if (isDuplexPair && backFile) {
        const backCanvas = document.createElement('canvas');
        backCanvas.width = A4_300DPI_PX.w;
        backCanvas.height = A4_300DPI_PX.h;
        await composeA4SheetOnCanvas(
          backCanvas,
          'fit_a4',
          finalBackBlob || backFile,
          null,
          Boolean(finalBackBlob),
          false,
          backRotation,
          0,
          false, // Always keep PDF full-color
          orientationMode
        );
        const backJpegBlob: Blob = await new Promise((resolve, reject) => {
          backCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Back blob failed'))), 'image/jpeg', 0.93);
        });
        pageBlobs.push(backJpegBlob);
      }

      const pdfBlob = await convertMultiJpegBlobsToA4PdfBlob(pageBlobs);
      const baseName = frontFile.name.replace(/\.[^/.]+$/, '');
      const layoutTag =
        studioLayout === 'duplex_a4'
          ? 'Front_Back_2Sided_A4'
          : studioLayout === 'id_card'
          ? 'ID_Card_2in1_A4'
          : studioLayout === 'passport_4'
          ? 'Passport_4_A4'
          : studioLayout === 'passport_8'
          ? 'Passport_8_A4'
          : studioLayout === 'half_a4'
          ? 'Half_A4_2in1'
          : 'Full_A4';
      const composedPdfFile = new File([pdfBlob], `${baseName}_${layoutTag}_A4.pdf`, {
        type: 'application/pdf'
      });

      updateItem(editingItem.id, {
        file: composedPdfFile,
        originalFile: frontFile,
        backOriginalFile: backFile,
        croppedFrontBlob: finalFrontBlob,
        croppedBackBlob: finalBackBlob,
        name: frontFile.name,
        size: composedPdfFile.size,
        layoutMode: studioLayout,
        pages: isDuplexPair ? 2 : 1,
        isDoubleSided: isDuplexPair ? true : editingItem.isDoubleSided,
        hasBackImage: Boolean(backFile)
      });

      isFreshUploadRef.current = false;
      setLastEditedItemId(editingItem.id);
      setEditingItem(null);
      setShowEditConfirmPopup(true);
      speakStudioGuide('apply_a4', activeVoiceLang, isShopVoiceActive);
    } catch (err: any) {
      alert('Failed to apply layout: ' + (err?.message || String(err)));
    } finally {
      setApplyingStudio(false);
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    speakStudioGuide('remove_file', activeVoiceLang, isShopVoiceActive);
  };

  const updateItem = (id: string, updates: Partial<UploadedItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const calculateItemPrice = (item: UploadedItem): number => {
    const rule = pricingRules.find(
      (r) =>
        r.paper_size === item.paperSize &&
        r.is_color === item.isColor &&
        r.is_double_sided === item.isDoubleSided
    );
    const standardPerPageRate = rule ? Number(rule.price_per_page) : item.isColor ? 10.0 : 2.0;

    if (
      item.fileKind === 'image' &&
      (item.layoutMode === 'id_card' ||
        (item.layoutMode === 'half_a4' && item.hasBackImage) ||
        item.layoutMode === 'grid_4')
    ) {
      const customIdRate = item.isColor
        ? Number(shop?.id_card_color_price || standardPerPageRate * 2)
        : Number(shop?.id_card_bw_price || standardPerPageRate * 2);
      return customIdRate * item.copies;
    }

    if (
      item.fileKind === 'image' &&
      (item.layoutMode === 'passport_4' || item.layoutMode === 'passport_8')
    ) {
      const customPassportRate = item.isColor
        ? Number(shop?.passport_color_price || standardPerPageRate)
        : Number(shop?.passport_bw_price || standardPerPageRate);
      return customPassportRate * item.copies;
    }

    const sheetsUsed = calculateSheetsForItem(item);
    return item.isDoubleSided ? sheetsUsed * standardPerPageRate * 2 : sheetsUsed * standardPerPageRate;
  };

  const totalAmount = items.reduce((sum, item) => sum + calculateItemPrice(item), 0);
  const totalPages = items.reduce((sum, item) => sum + item.pages * item.copies, 0);
  const totalSheetsNeeded = items.reduce((sum, item) => sum + calculateSheetsForItem(item), 0);

  const cleanUpiId = cleanVpa(shop?.upi_id);
  const payeeName =
    shop?.upi_name && shop.upi_name.trim() !== ''
      ? shop.upi_name.trim()
      : (shop?.name || 'RTS Smart Print').trim();
  const formattedAmount = Number(totalAmount || 0).toFixed(2);

  const hasActiveEasySplit = Boolean(
    shop?.split_payment_enabled &&
      shop?.split_vendor_status === 'approved' &&
      shop?.cashfree_vendor_id &&
      shop.cashfree_vendor_id.trim() !== ''
  );

  const hasActiveShopGateway = Boolean(
    !hasActiveEasySplit &&
      shop?.plan_self_pg_allowed !== false &&
      shop?.gateway_enabled &&
      shop?.gateway_key_id &&
      shop.gateway_key_id.trim() !== ''
  );
  const activeGatewayProvider = hasActiveEasySplit
    ? 'cashfree'
    : (shop?.gateway_provider || 'cashfree').toLowerCase();
  const isDuplexSupported =
    shop?.plan_duplex_allowed !== false && (shop?.duplex_supported ?? true);

  const upiQrPayload = cleanUpiId
    ? `upi://pay?pa=${encodeURIComponent(cleanUpiId)}&pn=${encodeURIComponent(payeeName)}&am=${formattedAmount}&cu=INR`
    : '';

  const qrCodeImageUrl = cleanUpiId
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=10&data=${encodeURIComponent(upiQrPayload)}`
    : '';

  const handleDownloadQrForGallery = async () => {
    if (!qrCodeImageUrl) return;
    setSavingQr(true);
    try {
      const response = await fetch(qrCodeImageUrl);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `RTS-Pay-Rs${formattedAmount}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(qrCodeImageUrl, '_blank');
    } finally {
      setSavingQr(false);
    }
  };

  const handleProceedOrder = async (
    verifiedGatewayPaymentId?: string,
    isSplitSettlement: boolean = false,
    options?: { initialStatus?: string; preOrderRef?: string; skipNavigate?: boolean }
  ): Promise<string | null> => {
    if (!shop || items.length === 0) return null;

    const maxPagesLimit = Number(shop.max_pages_per_session || 50);
    const maxCopiesLimit = Number(shop.max_copies_per_session || 10);
    const maxCopiesInOrder = items.reduce((m, it) => Math.max(m, it.copies), 1);

    if (totalSheetsNeeded > maxPagesLimit) {
      alert(
        lang === 'ml'
          ? `ഒരു സ്കാൻ സെഷനിൽ പരമാവധി ${maxPagesLimit} ഷീറ്റുകൾ മാത്രമേ പ്രിന്റ് ചെയ്യാൻ സാധിക്കുകയുള്ളൂ.`
          : `Maximum ${maxPagesLimit} sheets allowed per scan session.`
      );
      return null;
    }

    if (maxCopiesInOrder > maxCopiesLimit) {
      alert(
        lang === 'ml'
          ? `ഒരു ഫയലിന് പരമാവധി ${maxCopiesLimit} കോപ്പികൾ മാത്രമേ അനുവദിക്കൂ.`
          : `Maximum ${maxCopiesLimit} copies allowed per scan session.`
      );
      return null;
    }

    const storageKey = `rts_kiosk_scan_session_${shop.id}`;
    if (shop.qr_only_enabled && !options?.skipNavigate) {
      try {
        const raw = sessionStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : null;
        if (!parsed || parsed.used || !parsed.expiresAt || Date.now() >= parsed.expiresAt) {
          setScanLockReason(parsed?.used ? 'used' : 'expired');
          setScanUnlocked(false);
          setShowCheckout(false);
          return null;
        }
      } catch {
        setScanLockReason('missing');
        setScanUnlocked(false);
        return null;
      }
    }

    setSubmittingOrder(true);

    try {
      const { data: latestShop } = await supabase
        .from('shops')
        .select('auto_print_enabled, require_payment, split_payment_enabled')
        .eq('id', shop.id)
        .maybeSingle();

      const isAutoPilot = latestShop ? Boolean(latestShop.auto_print_enabled) : Boolean(shop.auto_print_enabled);
      const isSplitFlow = isSplitSettlement || Boolean(latestShop?.split_payment_enabled && hasActiveEasySplit);
      const isCashMode = !(latestShop ? latestShop.require_payment : shop.require_payment) && !isSplitFlow;
      const isGatewayVerified = Boolean(verifiedGatewayPaymentId);

      const finalStatus =
        options?.initialStatus || (isGatewayVerified || isAutoPilot ? 'paid' : 'pending');
      const insertStatus =
        items.length > 1 && !options?.initialStatus ? 'awaiting_payment' : finalStatus;

      const orderNumber = `RTS-${Math.floor(100000 + Math.random() * 900000)}`;
      const basePaymentRef = options?.preOrderRef
        ? options.preOrderRef
        : isGatewayVerified
        ? `${isSplitFlow ? 'SPLIT_CF' : activeGatewayProvider.toUpperCase()}_${verifiedGatewayPaymentId}`
        : isCashMode
        ? 'CASH_AT_COUNTER'
        : utrNumber || 'UPI_QR_SUBMITTED';
      const finalPaymentRef =
        items.length > 1 ? `${basePaymentRef}_${orderNumber}` : basePaymentRef;

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        let fileToUpload = item.file;

        if (item.fileKind === 'pdf') {
          if ((item.layoutMode !== 'fit_a4' && item.layoutMode !== 'duplex_a4') || item.pageRangeText.trim() !== '') {
            const pages = parsePageRange(item.pageRangeText, item.totalPdfPages);
            const perSheet: 1 | 2 | 4 =
              item.layoutMode === 'grid_4' ? 4 : item.layoutMode === 'half_a4' ? 2 : 1;
            const bytes = await item.file.arrayBuffer();
            const outBytes = await buildDocumentPdf(bytes, pages, perSheet);
            fileToUpload = new File(
              [outBytes],
              `${item.name.replace(/\.[^/.]+$/, '')}_print.pdf`,
              { type: 'application/pdf' }
            );
          }
        } else if (!(item.file.type === 'application/pdf' && item.file.name.endsWith('_A4.pdf'))) {
          const c = document.createElement('canvas');
          c.width = A4_300DPI_PX.w;
          c.height = A4_300DPI_PX.h;
          await composeA4SheetOnCanvas(
            c,
            item.layoutMode === 'duplex_a4' ? 'fit_a4' : item.layoutMode,
            item.croppedFrontBlob || item.originalFile,
            item.layoutMode === 'duplex_a4' ? null : item.backOriginalFile ? item.croppedBackBlob || item.backOriginalFile : null,
            Boolean(item.croppedFrontBlob),
            Boolean(item.croppedBackBlob),
            0,
            0,
            false, // Always keep PDF full-color
            orientationMode
          );
          const jBlob: Blob | null = await new Promise((res) =>
            c.toBlob((b) => res(b), 'image/jpeg', 0.93)
          );
          if (jBlob) {
            const blobsToBuild: Blob[] = [jBlob];
            if (item.layoutMode === 'duplex_a4' && item.backOriginalFile) {
              const bc = document.createElement('canvas');
              bc.width = A4_300DPI_PX.w;
              bc.height = A4_300DPI_PX.h;
              await composeA4SheetOnCanvas(
                bc,
                'fit_a4',
                item.croppedBackBlob || item.backOriginalFile,
                null,
                Boolean(item.croppedBackBlob),
                false,
                0,
                0,
                false, // Always keep PDF full-color
                orientationMode
              );
              const bjBlob: Blob | null = await new Promise((res) =>
                bc.toBlob((b) => res(b), 'image/jpeg', 0.93)
              );
              if (bjBlob) blobsToBuild.push(bjBlob);
            }
            const pBlob = await convertMultiJpegBlobsToA4PdfBlob(blobsToBuild);
            fileToUpload = new File(
              [pBlob],
              `${item.name.replace(/\.[^/.]+$/, '')}_A4.pdf`,
              { type: 'application/pdf' }
            );
          }
        }

        if (!(await isFilePdfByBytes(fileToUpload))) {
          throw new Error(`"${item.name}" is not a valid PDF file. Please try again.`);
        }

        const storagePath = `${shop.id}/${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 6)}.pdf`;

        const { error: uploadError } = await supabase.storage
          .from('print-files')
          .upload(storagePath, fileToUpload, {
            contentType: 'application/pdf',
            upsert: false
          });

        if (uploadError) throw uploadError;

        const itemTotal = Number(calculateItemPrice(item).toFixed(2));
        const rowPaymentRef =
          items.length > 1 ? `${finalPaymentRef}_${idx + 1}` : finalPaymentRef;
        const displayDocName =
          item.fileKind === 'image' && item.layoutMode === 'duplex_a4'
            ? `[Front+Back-2Sided] ${item.name}`
            : item.fileKind === 'image' && item.layoutMode === 'id_card'
            ? `[ID-2in1] ${item.name}`
            : item.fileKind === 'image' && item.layoutMode === 'passport_4'
            ? `[Passport-4] ${item.name}`
            : item.fileKind === 'image' && item.layoutMode === 'passport_8'
            ? `[Passport-8] ${item.name}`
            : item.fileKind === 'image' && item.layoutMode === 'half_a4'
            ? `[Half-A4-2in1] ${item.name}`
            : item.layoutMode === 'grid_4'
            ? `[4-Per-Page] ${item.name}`
            : item.pageRangeText
            ? `[Pages ${item.pageRangeText}] ${item.name}`
            : item.name;

        const { error: orderError } = await supabase.from('print_orders').insert([
          {
            shop_id: shop.id,
            order_number: orderNumber,
            file_name: displayDocName,
            file_url: storagePath,
            page_count: calculateSheetsPerCopy(item),
            copies: item.copies,
            is_color: item.isColor,
            is_double_sided: item.isDoubleSided,
            paper_size: item.paperSize,
            total_amount: itemTotal,
            status: insertStatus,
            payment_ref: rowPaymentRef
          }
        ]);

        if (orderError) throw orderError;
      }

      if (insertStatus !== finalStatus) {
        const { error: flipErr } = await supabase
          .from('print_orders')
          .update({ status: finalStatus })
          .eq('shop_id', shop.id)
          .eq('order_number', orderNumber);
        if (flipErr) throw flipErr;
      }

      try {
        await supabase.from('shop_transactions').insert([
          {
            shop_id: shop.id,
            order_number: orderNumber,
            amount: Number(formattedAmount),
            payment_mode: isSplitFlow
              ? 'CASHFREE SPLIT'
              : isGatewayVerified || options?.preOrderRef
              ? activeGatewayProvider.toUpperCase()
              : isCashMode
              ? 'CASH'
              : 'UPI QR',
            collection_type: isSplitFlow ? 'SPLIT_SETTLEMENT' : 'DIRECT_SHOP',
            payment_ref: finalPaymentRef,
            status: finalStatus
          }
        ]);
      } catch {
        // Ignore if table not created
      }

      if (options?.skipNavigate) {
        return orderNumber;
      }

      clearPendingCashfreeSession(shop.id);

      if (shop.qr_only_enabled) {
        try {
          const raw = sessionStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw);
            sessionStorage.setItem(storageKey, JSON.stringify({ ...parsed, used: true }));
          }
        } catch {
          // Ignore storage error
        }

        if (activeSessionToken) {
          try {
            await supabase
              .from('scan_sessions')
              .update({
                status: 'used',
                order_count: 1,
                page_total: totalSheetsNeeded
              })
              .eq('session_token', activeSessionToken);
          } catch {
            // Ignore if table not migrated yet
          }
        }
      }

      if (isCashMode) {
        if (isShopVoiceActive) speakKioskCue('pay_cash', activeVoiceLang);
        announce(
          'Thank you for printing with us. Please visit again.',
          'ഞങ്ങളോടൊപ്പം പ്രിന്റ് ചെയ്തതിന് നന്ദി. വീണ്ടും സന്ദർശിക്കുക.'
        );
      } else {
        if (isShopVoiceActive) speakKioskCue('payment_confirmed', activeVoiceLang);
      }

      navigate(`/shop/${shop.slug}/order/${orderNumber}`, { replace: true });
      return orderNumber;
    } catch (err: any) {
      completingCashfreeRef.current = false;
      alert('Error creating print job: ' + (err?.message || 'Please check with counter staff'));
      return null;
    } finally {
      setSubmittingOrder(false);
    }
  };

  const pollAndCompleteCashfreeOrder = async (
    cfOrderId: string,
    isSplit: boolean = false,
    explicitPrintOrderNo?: string | null
  ) => {
    if (!shop || completingCashfreeRef.current || verifyingCashfreeRef.current) return;
    verifyingCashfreeRef.current = true;
    setLaunchingGateway(true);
    try {
      const targetPrintNo = explicitPrintOrderNo || pendingPrintOrderNumber || undefined;
      let verifiedPaid = false;
      let lastOrderStatus = 'PENDING';

      for (let attempt = 0; attempt < 15; attempt++) {
        if (completingCashfreeRef.current) return;
        const { data: verifyData, error: verifyErr } = await supabase.functions.invoke(
          'shop-gateway-checkout',
          {
            body: {
              action: isSplit ? 'verify_easy_split_order' : 'verify_order',
              shopId: shop.id,
              orderId: cfOrderId,
              printOrderNumber: targetPrintNo
            }
          }
        );

        if (!verifyErr && verifyData?.paid) {
          verifiedPaid = true;
          lastOrderStatus = 'PAID';
          break;
        }

        lastOrderStatus = verifyData?.orderStatus || 'PENDING';
        if (lastOrderStatus === 'FAILED' || lastOrderStatus === 'CANCELLED' || lastOrderStatus === 'EXPIRED') {
          break;
        }

        await new Promise((r) => setTimeout(r, 2000));
      }

      if (verifiedPaid) {
        if (completingCashfreeRef.current) return;
        completingCashfreeRef.current = true;
        await markOrderPaidLocally(shop.id, targetPrintNo, cfOrderId, isSplit);
        clearPendingCashfreeSession(shop.id);
        setShowCheckout(false);
        if (isShopVoiceActive) speakKioskCue('payment_confirmed', activeVoiceLang);
        navigate(`/shop/${shop.slug}/order/${targetPrintNo || cfOrderId}`, { replace: true });
      } else {
        setPendingCashfreeOrderId(cfOrderId);
        setGatewayStatusHint(
          lang === 'ml'
            ? '⏳ പേയ്‌മെന്റ് പരിശോധിക്കുന്നു... പണമടച്ചെങ്കിൽ "Check & Print Now" അമർത്തുക.'
            : '⏳ Waiting for payment confirmation. If you already paid, tap "Check & Print Now".'
        );
      }
    } catch (err: any) {
      setPendingCashfreeOrderId(cfOrderId);
      alert('Cashfree verification error: ' + (err?.message || String(err)));
    } finally {
      setLaunchingGateway(false);
      verifyingCashfreeRef.current = false;
    }
  };

  const handlePayWithEasySplit = async () => {
    if (!shop || !hasActiveEasySplit || items.length === 0) return;
    const numericAmt = Number(totalAmount || 0);
    if (numericAmt <= 0) {
      alert('Invalid order amount.');
      return;
    }

    setLaunchingGateway(true);
    try {
      if (pendingCashfreeOrderId) {
        await pollAndCompleteCashfreeOrder(pendingCashfreeOrderId, true, pendingPrintOrderNumber);
        return;
      }

      const sdkLoaded = await loadCashfreeScript();
      if (!sdkLoaded || !(window as any).Cashfree) {
        throw new Error('Failed to load Cashfree SDK.');
      }

      const preOrderNo = await handleProceedOrder(undefined, true, {
        initialStatus: 'awaiting_payment',
        preOrderRef: 'CASHFREE_SPLIT_PENDING',
        skipNavigate: true
      });
      if (!preOrderNo) {
        setLaunchingGateway(false);
        return;
      }

      const returnUrl = `${window.location.origin}${window.location.pathname}?cf_order_id={order_id}&order_no=${encodeURIComponent(preOrderNo)}`;

      const { data: sessionData, error: fnError } = await supabase.functions.invoke(
        'shop-gateway-checkout',
        {
          body: {
            action: 'create_easy_split_order',
            shopId: shop.id,
            amount: numericAmt,
            customerPhone: shop.phone || '',
            customerName: shop.name,
            printOrderNumber: preOrderNo,
            returnUrl
          }
        }
      );

      if (fnError || !sessionData?.paymentSessionId) {
        throw new Error(
          sessionData?.error ||
            fnError?.message ||
            'Could not start Cashfree Easy Split checkout.'
        );
      }

      setPendingCashfreeOrderId(sessionData.orderId);
      setPendingPrintOrderNumber(preOrderNo);
      try {
        sessionStorage.setItem(`rts_pending_cf_order_${shop.id}`, sessionData.orderId);
        sessionStorage.setItem(`rts_pending_print_no_${shop.id}`, preOrderNo);
      } catch {
        // Ignore storage error
      }

      const cashfree = (window as any).Cashfree({
        mode: sessionData.mode === 'production' ? 'production' : 'sandbox'
      });

      setLaunchingGateway(false);
      await cashfree.checkout({
        paymentSessionId: sessionData.paymentSessionId,
        redirectTarget: '_self'
      });
    } catch (err: any) {
      alert('Cashfree Easy Split error: ' + (err?.message || String(err)));
    } finally {
      setLaunchingGateway(false);
    }
  };

  const handlePayWithShopGateway = async () => {
    if (!shop || !hasActiveShopGateway || items.length === 0) return;
    const keyId = (shop.gateway_key_id || '').trim();
    const numericAmt = Number(totalAmount || 0);

    if (numericAmt <= 0) {
      alert('Invalid order amount.');
      return;
    }

    if (activeGatewayProvider.includes('cashfree')) {
      setLaunchingGateway(true);
      try {
        if (pendingCashfreeOrderId) {
          await pollAndCompleteCashfreeOrder(pendingCashfreeOrderId, false, pendingPrintOrderNumber);
          return;
        }

        const sdkLoaded = await loadCashfreeScript();
        if (!sdkLoaded || !(window as any).Cashfree) {
          throw new Error('Failed to load Cashfree SDK. Please check your internet connection.');
        }

        const preOrderNo = await handleProceedOrder(undefined, false, {
          initialStatus: 'awaiting_payment',
          preOrderRef: 'CASHFREE_PENDING',
          skipNavigate: true
        });
        if (!preOrderNo) {
          setLaunchingGateway(false);
          return;
        }

        const returnUrl = `${window.location.origin}${window.location.pathname}?cf_order_id={order_id}&order_no=${encodeURIComponent(preOrderNo)}`;

        const { data: sessionData, error: fnError } = await supabase.functions.invoke(
          'shop-gateway-checkout',
          {
            body: {
              action: 'create_order',
              shopId: shop.id,
              amount: numericAmt,
              customerPhone: shop.phone || '',
              customerName: shop.name,
              printOrderNumber: preOrderNo,
              returnUrl
            }
          }
        );

        if (fnError || !sessionData?.paymentSessionId) {
          throw new Error(
            sessionData?.error ||
              fnError?.message ||
              'Could not start Cashfree checkout. Please verify your App ID and Secret Key in Shop Admin.'
          );
        }

        setPendingCashfreeOrderId(sessionData.orderId);
        setPendingPrintOrderNumber(preOrderNo);
        try {
          sessionStorage.setItem(`rts_pending_cf_order_${shop.id}`, sessionData.orderId);
          sessionStorage.setItem(`rts_pending_print_no_${shop.id}`, preOrderNo);
        } catch {
          // Ignore storage error
        }

        const cashfree = (window as any).Cashfree({
          mode: sessionData.mode === 'production' ? 'production' : 'sandbox'
        });

        setLaunchingGateway(false);
        await cashfree.checkout({
          paymentSessionId: sessionData.paymentSessionId,
          redirectTarget: '_self'
        });
      } catch (err: any) {
        alert('Cashfree checkout error: ' + (err?.message || String(err)));
      } finally {
        setLaunchingGateway(false);
      }
      return;
    }

    if (activeGatewayProvider.includes('razorpay')) {
      setLaunchingGateway(true);
      const loaded = await loadRazorpayScript();
      setLaunchingGateway(false);

      if (!loaded || !(window as any).Razorpay) {
        alert('Failed to load Razorpay Checkout. Please check your internet connection.');
        return;
      }

      const amountInPaise = Math.round(numericAmt * 100);
      const options = {
        key: keyId,
        amount: amountInPaise,
        currency: 'INR',
        name: shop.name,
        description: `Print Job (${totalSheetsNeeded} sheets)`,
        prefill: {
          contact: shop.phone || ''
        },
        theme: {
          color: '#059669'
        },
        handler: function (response: any) {
          const paymentId = response?.razorpay_payment_id || `RZP_${Date.now()}`;
          setShowCheckout(false);
          handleProceedOrder(paymentId, false);
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
      return;
    }

    if (keyId.startsWith('http://') || keyId.startsWith('https://')) {
      window.open(keyId, '_blank');
    } else {
      alert(`Opening ${activeGatewayProvider.toUpperCase()} checkout for ₹${formattedAmount}...`);
    }
  };

  if (loadingShop) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-cyan-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="bg-white px-6 py-4 rounded-3xl shadow-lg border border-emerald-200 flex items-center gap-3">
          <span className="text-xl animate-bounce">🖨️</span>
          <p className="text-xs font-extrabold text-emerald-800 animate-pulse">Connecting to Print Counter...</p>
        </div>
      </div>
    );
  }

  const renderShopApprovalTimestamp = shop?.approved_at
    ? new Date(shop.approved_at).getTime()
    : new Date(shop?.created_at || Date.now()).getTime();
  const renderShopElapsedDays = Math.floor((Date.now() - renderShopApprovalTimestamp) / (1000 * 60 * 60 * 24));
  const renderShopRemainingDays = Math.max(0, (shop?.subscription_days || 7) - renderShopElapsedDays);
  const isShopExpired =
    !shop ||
    !shop.is_accepting_orders ||
    shop.subscription_status === 'suspended' ||
    renderShopRemainingDays <= 0;

  if (isShopExpired) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-rose-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border-2 border-amber-300 text-center max-w-sm space-y-3 shadow-xl">
          <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-slate-900">⏸️ {shop?.name || 'Counter Offline'}</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {renderShopRemainingDays <= 0
              ? 'This print counter subscription has expired. Please ask the shop operator to renew their RTS Smart Print plan.'
              : 'This print counter is currently paused or offline. Please contact the shop operator.'}
          </p>
        </div>
      </div>
    );
  }

  const isIdCardEnabled =
    shop?.plan_id_card_allowed !== false && shop?.id_card_enabled !== false;
  const isPassportEnabled =
    shop?.plan_passport_allowed !== false && shop?.passport_enabled !== false;
  const isHalfA4Enabled =
    shop?.plan_half_a4_allowed !== false && shop?.half_a4_enabled !== false;
  const isScanPdfEnabled =
    shop?.plan_scan_pdf_allowed !== false && shop?.scan_pdf_enabled !== false;
  const canShowVoiceButton = Boolean(
    shop?.plan_voice_alerts_allowed && shop?.voice_alerts_enabled
  );

  const activeLayoutSpec =
    studioLayout === 'duplex_a4'
      ? { label: '🔄 Front + Back A4 (2-Sided Sheet)', sizeMm: '210×297mm × 2 Sides' }
      : studioLayout === 'id_card'
      ? backFile
        ? LAYOUTS.id_card_pair
        : LAYOUTS.id_card_single
      : studioLayout === 'half_a4'
      ? LAYOUTS.half_page_pair
      : studioLayout === 'passport_4'
      ? LAYOUTS.passport_4
      : studioLayout === 'passport_8'
      ? LAYOUTS.passport_8
      : LAYOUTS.fit_a4;

  const formattedSessionTimer =
    sessionSecondsLeft !== null
      ? `${Math.floor(sessionSecondsLeft / 60)}:${String(sessionSecondsLeft % 60).padStart(2, '0')}`
      : null;

  const kioskShareUrl = `${window.location.origin}/shop/${shop.slug}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50/70 via-sky-50/60 to-indigo-50/70 text-slate-800 flex flex-col justify-between relative overflow-x-hidden">
      <div>
        <header className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800 text-white py-3.5 px-4 sm:px-6 sticky top-0 z-40 shadow-lg flex justify-between items-center gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {(items.length > 0 || selectedServiceCategory !== null) && scanUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setItems([]);
                  setSelectedServiceCategory(null);
                  setShowCheckout(false);
                  setShowOrderSummaryPopup(false);
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-xs font-extrabold text-white flex items-center gap-1 transition shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backBtn}</span>
              </button>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300 animate-pulse shadow shrink-0"></span>
                <h1 className="font-black text-white text-sm sm:text-base tracking-tight truncate">{shop.name}</h1>
              </div>
              <p className="text-[11px] text-emerald-100 truncate">{t.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {shop.qr_only_enabled && scanUnlocked && formattedSessionTimer && (
              <span className="px-2.5 py-1 rounded-xl bg-amber-400 text-slate-950 font-mono font-black text-[11px] flex items-center gap-1 shadow">
                <Clock className="w-3 h-3 text-slate-900" />
                <span>{formattedSessionTimer}</span>
              </span>
            )}

            {canShowVoiceButton && (
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !voiceMuted;
                  setVoiceMuted(nextMuted);
                  if (!nextMuted) {
                    unlockBrowserVoice();
                    speakTextWithFallback(
                      `${shop.name} voice guide enabled.`,
                      `${shop.name} വോയ്സ് ഗൈഡ് ഓൺ ചെയ്തു.`,
                      activeVoiceLang,
                      { fallbackChimeIfNoMl: true }
                    );
                  }
                }}
                className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition shadow-sm"
                title={voiceMuted ? 'Unmute Voice Guide' : 'Mute Voice Guide'}
              >
                {voiceMuted ? <VolumeX className="w-4 h-4 text-rose-300" /> : <Volume2 className="w-4 h-4 text-emerald-300" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-xs font-extrabold text-white flex items-center gap-1.5 transition shadow-sm"
            >
              <Languages className="w-3.5 h-3.5 text-amber-300" />
              <span>{lang === 'en' ? 'മലയാളം' : 'English'}</span>
            </button>

            <div className="text-right hidden sm:block">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-100 block">
                {t.paymentMode}
              </span>
              <span
                className={`text-xs font-black px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 shadow-sm ${
                  shop.require_payment || hasActiveEasySplit ? 'bg-amber-300 text-slate-950' : 'bg-white text-emerald-900'
                }`}
              >
                {shop.require_payment || hasActiveEasySplit ? <Smartphone className="w-3 h-3" /> : <Banknote className="w-3 h-3" />}
                {hasActiveEasySplit
                  ? '⚡ Easy Split'
                  : shop.require_payment
                  ? hasActiveShopGateway
                    ? `⚡ ${activeGatewayProvider.toUpperCase()}`
                    : `📱 ${t.onlineUpi}`
                  : `💵 ${t.cashAtCounter}`}
              </span>
            </div>
          </div>
        </header>

        <main className="max-w-xl mx-auto px-4 pt-6 space-y-5 relative z-10">
          {pendingCashfreeOrderId && (
            <div className="bg-amber-50 border-2 border-amber-400 text-amber-950 px-4 py-3.5 rounded-2xl text-xs space-y-2 shadow">
              <p className="font-extrabold">
                {gatewayStatusHint || '⏳ Checking payment status...'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={launchingGateway}
                  onClick={() => pollAndCompleteCashfreeOrder(pendingCashfreeOrderId, hasActiveEasySplit, pendingPrintOrderNumber)}
                  className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl text-xs transition"
                >
                  {launchingGateway ? 'Checking...' : '✅ Check & Complete Print Now'}
                </button>
                <button
                  type="button"
                  disabled={launchingGateway}
                  onClick={() => clearPendingCashfreeSession(shop.id)}
                  className="px-3 py-2.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 font-bold rounded-xl text-xs transition"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {Boolean(shop.qr_only_enabled) && !scanUnlocked ? (
            <div className="bg-white rounded-3xl p-8 border-2 border-rose-300 shadow-xl text-center space-y-4">
              <div className="w-16 h-16 bg-gradient-to-br from-rose-100 to-amber-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-200 shadow-inner">
                <QrCode className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  {scanLockReason === 'expired'
                    ? t.scanExpiredTitle
                    : scanLockReason === 'used'
                    ? t.scanUsedTitle
                    : scanLockReason === 'revoked'
                    ? t.scanRevokedTitle
                    : t.scanRequiredTitle}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  {scanLockReason === 'expired'
                    ? t.scanExpiredDesc
                    : scanLockReason === 'used'
                    ? t.scanUsedDesc
                    : scanLockReason === 'revoked'
                    ? t.scanRevokedDesc
                    : t.scanRequiredDesc}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 max-w-xs mx-auto space-y-2">
                <p className="text-[11px] text-slate-500">
                  Camera not scanning screen glare? Copy the shop kiosk link to share with counter staff:
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(kioskShareUrl);
                    setCopiedLinkFallback(true);
                    setTimeout(() => setCopiedLinkFallback(false), 2000);
                  }}
                  className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                >
                  {copiedLinkFallback ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLinkFallback ? 'Kiosk Link Copied!' : 'Copy Kiosk Link'}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <input
                type="file"
                multiple
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept={
                  selectedServiceCategory === 'id_card' || selectedServiceCategory === 'photo'
                    ? '.png,.jpg,.jpeg,.heic,.heif'
                    : '.pdf,.png,.jpg,.jpeg,.heic,.heif'
                }
                className="hidden"
              />

              {shop.counter_notice && (
                <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-emerald-50 border-2 border-amber-300 text-slate-900 px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2.5 shadow-sm">
                  <span className="text-base">📢</span>
                  <span>{shop.counter_notice}</span>
                </div>
              )}

              {uploadErrorBanner && (
                <div className="bg-rose-50 border-2 border-rose-300 text-rose-900 px-4 py-3 rounded-2xl text-xs flex items-start justify-between gap-2 shadow">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <p className="whitespace-pre-line font-semibold leading-relaxed">{uploadErrorBanner}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setUploadErrorBanner(null)}
                    className="p-1 text-rose-500 hover:text-rose-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {!isUnlocked && isPinGateActive ? (
                <div className="bg-white rounded-3xl p-8 border-2 border-amber-300 shadow-xl text-center space-y-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-amber-100 to-orange-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-amber-200">
                    <Lock className="w-8 h-8" />
                  </div>

                  <div>
                    <h2 className="text-base font-black text-slate-900">{t.pinRequiredTitle}</h2>
                    <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto">{t.pinRequiredDesc}</p>
                  </div>

                  <form onSubmit={handleVerifyPin} className="max-w-xs mx-auto space-y-3">
                    <div className="relative">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="Enter PIN"
                        value={enteredPin}
                        onChange={(e) => setEnteredPin(e.target.value)}
                        className="w-full min-h-[48px] py-3 px-4 border-2 border-amber-300 rounded-2xl text-center font-mono font-black text-lg tracking-widest text-slate-900 outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <KeyRound className="w-4 h-4 text-amber-600 absolute left-4 top-1/2 -translate-y-1/2" />
                    </div>

                    {pinError && <p className="text-xs font-bold text-rose-600">{t.incorrectPin}</p>}

                    <button
                      type="submit"
                      className="w-full min-h-[48px] py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-2xl text-xs shadow-lg transition flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {t.unlockBtn}
                    </button>
                  </form>
                </div>
              ) : (
                <>
                  {items.length === 0 ? (
                    <div className="space-y-4">
                      <div className="text-center space-y-1">
                        <h2 className="text-lg sm:text-xl font-black text-slate-900">
                          {isProcessingFiles ? t.uploadReading : t.servicesTitle}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-600">{t.uploadSub}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <button
                          type="button"
                          onClick={() => handleCategoryClick('document')}
                          className="bg-gradient-to-br from-white via-blue-50/70 to-cyan-100/70 border-2 border-blue-200 hover:border-blue-500 hover:shadow-lg rounded-3xl p-4 flex flex-col items-center justify-center gap-2.5 transition text-center min-h-[142px] shadow-sm"
                        >
                          <div className="w-13 h-13 p-3 bg-gradient-to-br from-blue-500 to-cyan-600 text-white rounded-2xl flex items-center justify-center shadow-md shadow-blue-500/25">
                            <FileText className="w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="font-black text-slate-900 text-xs sm:text-sm">{t.docPrintTitle}</h3>
                            <p className="text-[10px] font-semibold text-blue-800 mt-0.5">{t.docPrintSub}</p>
                          </div>
                        </button>

                        {isIdCardEnabled && (
                          <button
                            type="button"
                            onClick={() => handleCategoryClick('id_card')}
                            className="bg-gradient-to-br from-white via-indigo-50/70 to-purple-100/70 border-2 border-indigo-200 hover:border-indigo-500 hover:shadow-lg rounded-3xl p-4 flex flex-col items-center justify-center gap-2.5 transition text-center min-h-[142px] shadow-sm"
                          >
                            <div className="w-13 h-13 p-3 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-2xl flex items-center justify-center shadow-md shadow-indigo-500/25">
                              <UserSquare className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-black text-slate-900 text-xs sm:text-sm">{t.idPrintTitle}</h3>
                              <p className="text-[10px] font-semibold text-indigo-800 mt-0.5">{t.idPrintSub}</p>
                            </div>
                          </button>
                        )}

                        {isPassportEnabled && (
                          <button
                            type="button"
                            onClick={() => handleCategoryClick('photo')}
                            className="bg-gradient-to-br from-white via-pink-50/70 to-rose-100/70 border-2 border-pink-200 hover:border-pink-500 hover:shadow-lg rounded-3xl p-4 flex flex-col items-center justify-center gap-2.5 transition text-center min-h-[142px] shadow-sm"
                          >
                            <div className="w-13 h-13 p-3 bg-gradient-to-br from-pink-500 to-rose-600 text-white rounded-2xl flex items-center justify-center shadow-md shadow-pink-500/25">
                              <Camera className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-black text-slate-900 text-xs sm:text-sm">{t.photoPrintTitle}</h3>
                              <p className="text-[10px] font-semibold text-pink-800 mt-0.5">{t.photoPrintSub}</p>
                            </div>
                          </button>
                        )}

                        {isScanPdfEnabled && (
                          <button
                            type="button"
                            onClick={() => handleCategoryClick('scanner')}
                            className="bg-gradient-to-br from-white via-amber-50/70 to-orange-100/70 border-2 border-amber-200 hover:border-amber-500 hover:shadow-lg rounded-3xl p-4 flex flex-col items-center justify-center gap-2.5 transition text-center min-h-[142px] shadow-sm"
                          >
                            <div className="w-13 h-13 p-3 bg-gradient-to-br from-amber-500 to-orange-500 text-white rounded-2xl flex items-center justify-center shadow-md shadow-amber-500/25">
                              <UploadCloud className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="font-black text-slate-900 text-xs sm:text-sm">{t.scanPdfTitle}</h3>
                              <p className="text-[10px] font-semibold text-amber-800 mt-0.5">{t.scanPdfSub}</p>
                            </div>
                          </button>
                        )}
                      </div>

                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-emerald-500 bg-gradient-to-br from-emerald-100/80 via-teal-50 to-cyan-100/80 hover:from-emerald-100 hover:to-cyan-100 p-5 rounded-3xl text-center cursor-pointer transition space-y-2.5 shadow-md"
                      >
                        <h3 className="font-black text-emerald-950 text-sm sm:text-base">
                          {isProcessingFiles ? t.uploadReading : t.uploadTitle}
                        </h3>
                        <div className="bg-white/95 border border-emerald-200 rounded-2xl p-3 text-[11px] text-slate-700 leading-relaxed max-w-md mx-auto shadow-sm">
                          {t.aadhaarSafetyNote}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center px-1 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setItems([]);
                            setSelectedServiceCategory(null);
                          }}
                          className="min-h-[38px] px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-extrabold transition flex items-center gap-1 shadow-sm"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{t.backBtn}</span>
                        </button>

                        <span className="text-xs font-black text-slate-800">
                          {t.uploadedFiles} ({items.length})
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedServiceCategory(null);
                            fileInputRef.current?.click();
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-extrabold transition flex items-center gap-1 shadow-md"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>➕ {t.addMoreBtn}</span>
                        </button>
                      </div>

                      <div className="space-y-3">
                        {items.map((item) => {
                          const itemTotal = calculateItemPrice(item);
                          const sheetsCount = calculateSheetsForItem(item);
                          const isPdf = item.fileKind === 'pdf';
                          const maxCopiesCap = Math.max(1, Number(shop.max_copies_per_session || 10));

                          return (
                            <div
                              key={item.id}
                              className="bg-white p-4 rounded-3xl border-2 border-emerald-200/80 shadow-md space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2.5">
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                    isPdf ? 'bg-rose-100 text-rose-600' : 'bg-blue-100 text-blue-600'
                                  }`}>
                                    {isPdf ? (
                                      <FileText className="w-5 h-5" />
                                    ) : (
                                      <ImageIcon className="w-5 h-5" />
                                    )}
                                  </div>
                                  <div className="truncate">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                          isPdf ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                                        }`}
                                      >
                                        {isPdf ? '📄 PDF' : '🖼️ A4 PDF'}
                                      </span>
                                      <p className="font-extrabold text-xs text-slate-900 truncate">{item.name}</p>
                                    </div>
                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                      {item.pages} {item.pages === 1 ? 'Page' : 'Pages'} •{' '}
                                      <strong className="text-emerald-700">
                                        {sheetsCount} A4 {sheetsCount === 1 ? 'Sheet' : 'Sheets'}
                                      </strong>
                                      {item.layoutMode === 'duplex_a4' && (
                                        <span className="ml-1.5 text-teal-700 font-bold">
                                          · 🔄 Front + Back A4 (2-Sided)
                                        </span>
                                      )}
                                      {item.layoutMode === 'id_card' && (
                                        <span className="ml-1.5 text-indigo-600 font-bold">
                                          · 🪪 ID Card {item.hasBackImage ? '(Front+Back)' : '(1-Side)'}
                                        </span>
                                      )}
                                      {item.layoutMode === 'passport_4' && (
                                        <span className="ml-1.5 text-pink-600 font-bold">
                                          · 📸 Passport 4 Pics
                                        </span>
                                      )}
                                      {item.layoutMode === 'passport_8' && (
                                        <span className="ml-1.5 text-pink-600 font-bold">
                                          · 📸 Passport 8 Pics
                                        </span>
                                      )}
                                      {item.layoutMode === 'half_a4' && !isPdf && (
                                        <span className="ml-1.5 text-blue-600 font-bold">
                                          · 🖼️ 2 Photos on 1 A4 {item.hasBackImage ? '(Top+Bottom)' : ''}
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                                  <button
                                    type="button"
                                    onClick={() => openFilePreview(item)}
                                    className="min-h-[38px] px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-[11px] font-bold transition flex items-center gap-1"
                                    title="Preview File"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>Preview</span>
                                  </button>
                                  {!isPdf && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        isFreshUploadRef.current = false;
                                        openImageStudio(item);
                                      }}
                                      className="min-h-[38px] px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white rounded-xl font-extrabold text-[11px] transition flex items-center gap-1 shadow-sm"
                                    >
                                      <Scissors className="w-3.5 h-3.5" />
                                      <span>✂️ Crop / Layout</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => removeItem(item.id)}
                                    className="min-h-[38px] px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-[11px] font-bold transition flex items-center gap-1"
                                    title="Remove File"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </div>

                              {isPdf && isScanPdfEnabled && (
                                <div className="bg-slate-50 px-3 py-2.5 rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                                  {item.totalPdfPages > 1 && (
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-semibold text-slate-600">
                                        Pages (1-{item.totalPdfPages}):
                                      </span>
                                      <input
                                        type="text"
                                        placeholder="All or e.g. 1-2"
                                        value={item.pageRangeText}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          const newCount = countSelectedPages(val, item.totalPdfPages);
                                          updateItem(item.id, { pageRangeText: val, pages: newCount });
                                        }}
                                        className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono w-32 outline-none focus:border-emerald-500"
                                      />
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-slate-600">Layout:</span>
                                    <select
                                      value={item.layoutMode}
                                      onChange={(e) =>
                                        updateItem(item.id, { layoutMode: e.target.value as ImageLayoutType })
                                      }
                                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-slate-800 outline-none"
                                    >
                                      <option value="fit_a4">Normal A4 (1 Page)</option>
                                      {isHalfA4Enabled && <option value="half_a4">2 Pages on 1 A4</option>}
                                      <option value="grid_4">4 Pages on 1 A4</option>
                                    </select>
                                  </div>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-bold text-slate-600">{t.copies}</span>
                                  <div className="flex items-center bg-slate-100 rounded-xl p-1 border border-slate-200">
                                    <button
                                      type="button"
                                      onClick={() => updateItem(item.id, { copies: Math.max(1, item.copies - 1) })}
                                      className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition"
                                    >
                                      <Minus className="w-3.5 h-3.5 text-slate-700" />
                                    </button>
                                    <span className="px-2.5 font-black text-xs text-slate-900">{item.copies}</span>
                                    <button
                                      type="button"
                                      onClick={() => updateItem(item.id, { copies: Math.min(maxCopiesCap, item.copies + 1) })}
                                      className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition"
                                    >
                                      <Plus className="w-3.5 h-3.5 text-slate-700" />
                                    </button>
                                  </div>
                                </div>

                                <select
                                  value={item.paperSize}
                                  onChange={(e) => updateItem(item.id, { paperSize: e.target.value })}
                                  className="min-h-[36px] px-2.5 py-1 bg-slate-100 border border-slate-200 rounded-xl text-[11px] font-extrabold text-slate-800 outline-none"
                                >
                                  <option value="A4">A4</option>
                                </select>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateItem(item.id, { isColor: false });
                                      speakStudioGuide('bw_mode', activeVoiceLang, isShopVoiceActive);
                                    }}
                                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                                      !item.isColor ? 'bg-slate-900 text-white shadow' : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    ⬛ B&amp;W
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateItem(item.id, { isColor: true });
                                      speakStudioGuide('color_mode', activeVoiceLang, isShopVoiceActive);
                                    }}
                                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                                      item.isColor ? 'bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow' : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    🌈 Color
                                  </button>
                                </div>

                                {isDuplexSupported && (item.pages > 1 || item.fileKind === 'pdf') && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateItem(item.id, { isDoubleSided: false });
                                        speakStudioGuide('single_sided', activeVoiceLang, isShopVoiceActive);
                                      }}
                                      className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${
                                        !item.isDoubleSided ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {t.singleSided}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateItem(item.id, { isDoubleSided: true });
                                        speakStudioGuide('double_sided', activeVoiceLang, isShopVoiceActive);
                                      }}
                                      className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${
                                        item.isDoubleSided ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 text-slate-600'
                                      }`}
                                    >
                                      {t.doubleSided}
                                    </button>
                                  </div>
                                )}

                                <div className="font-black text-emerald-700 text-base ml-auto font-mono">
                                  ₹{itemTotal.toFixed(2)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white p-5 rounded-3xl shadow-2xl border-2 border-emerald-500/40 space-y-2.5">
                        <div className="flex justify-between items-center text-xs text-slate-300">
                          <span>📄 {t.totalDocPages}</span>
                          <span className="font-bold text-white">
                            {totalPages} {totalPages === 1 ? 'page' : 'pages'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-cyan-300">
                          <span className="flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{t.actualSheetsNeeded}</span>
                          </span>
                          <span className="font-black text-white font-mono">
                            {totalSheetsNeeded} A4 {totalSheetsNeeded === 1 ? 'Sheet' : 'Sheets'}
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline border-t border-slate-800 pt-2">
                          <span className="text-sm font-bold">💰 {t.totalBill}</span>
                          <span className="text-3xl font-black text-emerald-400 font-mono">₹{formattedAmount}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setShowOrderSummaryPopup(true);
                            announce(
                              `Please confirm your ${totalPages} pages and total amount ${formattedAmount} rupees.`,
                              `${totalPages} പേജുകളും ആകെ തുക ${formattedAmount} രൂപയും ഉറപ്പാക്കുക.`
                            );
                          }}
                          disabled={submittingOrder || launchingGateway}
                          className="w-full min-h-[50px] py-3.5 bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:from-emerald-300 hover:to-teal-400 text-slate-950 font-black rounded-2xl shadow-xl shadow-emerald-500/25 transition flex items-center justify-center gap-2 text-xs sm:text-sm"
                        >
                          <Printer className="w-4 h-4" />
                          {submittingOrder
                            ? '⏳ Uploading & Preparing Order...'
                            : launchingGateway
                            ? '⏳ Opening Payment Checkout...'
                            : hasActiveEasySplit
                            ? `⚡ Pay ₹${formattedAmount} & Print (Easy Split)`
                            : shop.require_payment
                            ? hasActiveShopGateway
                              ? `⚡ Pay ₹${formattedAmount} via ${activeGatewayProvider.toUpperCase()} & Print`
                              : t.proceedPayBtn
                            : shop.auto_print_enabled
                            ? t.sendCashBtn
                            : t.submitStaffBtn}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>

      {/* Bottom Promotional Link + Security Shield & Privacy Icons Section */}
      <div className="mt-10 relative pt-6 bg-gradient-to-b from-transparent via-sky-50/70 to-blue-100/60">
        <div className="max-w-xl mx-auto px-4 text-center">
          <div className="border-t border-slate-200/80 pt-5 mb-6">
            <p className="text-xs text-slate-600">
              🏪 Own a printing or digital service shop?{' '}
              <a
                href="/for-business"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 font-extrabold hover:underline inline-flex items-center gap-1"
              >
                Get RTS Smart Print for your shop →
              </a>
            </p>
          </div>

          <div className="relative mx-auto w-28 h-28 flex items-center justify-center mb-5">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-emerald-400/30 rounded-full blur-xl"></div>
            <div className="absolute w-28 h-12 border-2 border-emerald-400/60 rounded-full -rotate-12 shadow-[0_0_12px_rgba(16,185,129,0.3)]"></div>
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full absolute right-0 top-7 shadow-md"></div>

            <div className="relative z-10 w-20 h-24 bg-gradient-to-b from-sky-400 via-blue-600 to-blue-900 rounded-t-2xl rounded-b-[40px] p-1 shadow-xl shadow-blue-900/20 flex items-center justify-center border-2 border-white/80">
              <div className="w-full h-full rounded-t-xl rounded-b-[36px] bg-gradient-to-br from-sky-400/40 via-blue-600 to-indigo-950 flex items-center justify-center">
                <div className="bg-white text-blue-700 p-2.5 rounded-xl shadow-md">
                  <Lock className="w-7 h-7 stroke-[2.5]" />
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 max-w-md mx-auto pb-8 px-2">
            <div className="flex flex-col items-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-white/95 border border-emerald-200 shadow-sm flex items-center justify-center text-emerald-600">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 leading-tight">🛡️ 100% Safe</span>
            </div>

            <div className="flex flex-col items-center space-y-1.5 border-l border-slate-200/70 pl-1">
              <div className="w-12 h-12 rounded-2xl bg-white/95 border border-blue-200 shadow-sm flex items-center justify-center text-blue-600">
                <FileText className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 leading-tight">🔒 SSL Locked</span>
            </div>

            <div className="flex flex-col items-center space-y-1.5 border-l border-slate-200/70 pl-1">
              <div className="w-12 h-12 rounded-2xl bg-white/95 border border-emerald-200 shadow-sm flex items-center justify-center text-emerald-600">
                <Clock className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 leading-tight">🧹 Auto-Delete</span>
            </div>

            <div className="flex flex-col items-center space-y-1.5 border-l border-slate-200/70 pl-1">
              <div className="w-12 h-12 rounded-2xl bg-white/95 border border-blue-200 shadow-sm flex items-center justify-center text-blue-700">
                <EyeOff className="w-6 h-6" />
              </div>
              <span className="text-[10px] font-bold text-slate-700 leading-tight">👁️ Zero Leak</span>
            </div>
          </div>
        </div>

        <div className="w-full overflow-hidden leading-none">
          <svg viewBox="0 0 1440 110" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-14 sm:h-20 preserve-3d">
            <path d="M0 50C320 120 1120 -20 1440 40V110H0V50Z" fill="#10b981" />
            <path d="M0 65C400 125 1040 5 1440 60V110H0V65Z" fill="#0f296b" />
          </svg>
        </div>
      </div>

      {/* MEMORY-SAFE FILE PREVIEW MODAL */}
      {previewItem && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-black text-slate-900 text-sm truncate">{previewItem.name}</h3>
                <p className="text-[11px] font-semibold text-emerald-700">{previewItem.summary}</p>
              </div>
              <button
                type="button"
                onClick={closeFilePreview}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 shrink-0"
              >
                Close
              </button>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto p-2">
              {previewItem.kind === 'pdf' ? (
                <PdfPreviewCanvas fileUrl={previewItem.url} />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <img
                    src={previewItem.url}
                    alt={previewItem.name}
                    className="max-w-full max-h-full object-contain rounded-xl shadow bg-white"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRE-PRINT / PRE-PAYMENT CONFIRMATION POPUP */}
      {showOrderSummaryPopup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl border-2 border-emerald-300 my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    {lang === 'ml' ? 'പ്രിന്റ് ഓർഡർ ഉറപ്പാക്കുക' : 'Confirm Your Print Order'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'ml'
                      ? 'പേയ്‌മെന്റിന് മുമ്പ് ഫയലുകളും കോപ്പികളും പരിശോധിക്കുക'
                      : 'Check files, copies & color before proceeding'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOrderSummaryPopup(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {items.map((item, idx) => {
                const itemTotal = calculateItemPrice(item);
                const sheetsCount = calculateSheetsForItem(item);
                const layoutLabel =
                  item.layoutMode === 'duplex_a4'
                    ? 'Front+Back 2-Sided'
                    : item.layoutMode === 'id_card'
                    ? item.hasBackImage
                      ? 'ID Card Front+Back'
                      : 'ID Card 1-Side'
                    : item.layoutMode === 'passport_4'
                    ? 'Passport 4 Pics'
                    : item.layoutMode === 'passport_8'
                    ? 'Passport 8 Pics'
                    : item.layoutMode === 'half_a4'
                    ? '2-in-1 Half A4'
                    : item.layoutMode === 'grid_4'
                    ? '4-Per-Page Grid'
                    : 'Full A4';

                return (
                  <div
                    key={item.id}
                    className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-extrabold text-slate-900 truncate">
                        {idx + 1}. {item.name}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {layoutLabel} •{' '}
                        <strong className={item.isColor ? 'text-pink-600' : 'text-slate-800'}>
                          {item.isColor ? 'Color' : 'B&W'}
                        </strong>{' '}
                        - {item.isDoubleSided ? '2-Sided' : '1-Sided'}
                      </p>
                      <p className="text-[11px] font-bold text-emerald-700">
                        {item.pages} {item.pages === 1 ? 'pg' : 'pgs'} × {item.copies}{' '}
                        {item.copies === 1 ? 'copy' : 'copies'} = {sheetsCount} A4{' '}
                        {sheetsCount === 1 ? 'sheet' : 'sheets'}
                      </p>
                    </div>
                    <div className="font-black font-mono text-emerald-700 text-sm shrink-0">
                      ₹{itemTotal.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>{t.totalDocPages}</span>
                <span className="font-bold text-white">{totalPages}</span>
              </div>
              <div className="flex justify-between text-cyan-300">
                <span>{t.actualSheetsNeeded}</span>
                <span className="font-black text-white font-mono">
                  {totalSheetsNeeded} A4 {totalSheetsNeeded === 1 ? 'Sheet' : 'Sheets'}
                </span>
              </div>
              <div className="flex justify-between items-baseline border-t border-slate-700 pt-2">
                <span className="font-bold text-sm">{t.totalBill}</span>
                <span className="font-black font-mono text-2xl text-emerald-400">
                  ₹{formattedAmount}
                </span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowOrderSummaryPopup(false)}
                className="w-1/2 min-h-[46px] py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-2xl text-xs transition flex items-center justify-center gap-1"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{lang === 'ml' ? 'തിരുത്തുക' : 'Back / Edit'}</span>
              </button>

              <button
                type="button"
                disabled={submittingOrder || launchingGateway}
                onClick={() => {
                  setShowOrderSummaryPopup(false);
                  if (hasActiveEasySplit) {
                    handlePayWithEasySplit();
                  } else if (!shop.require_payment) {
                    handleProceedOrder();
                  } else if (hasActiveShopGateway) {
                    handlePayWithShopGateway();
                  } else {
                    setShowCheckout(true);
                    announce(
                      `Please complete payment of ${formattedAmount} rupees using UPI.`,
                      `ദയവായി UPI വഴി ${formattedAmount} രൂപ പേയ്‌മെന്റ് പൂർത്തിയാക്കുക.`
                    );
                  }
                }}
                className="w-1/2 min-h-[46px] py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-2xl text-xs shadow-lg transition flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>
                  {shop.require_payment || hasActiveEasySplit
                    ? lang === 'ml'
                      ? 'പണമടയ്ക്കുക →'
                      : 'Confirm & Pay →'
                    : lang === 'ml'
                    ? 'പ്രിന്റ് ചെയ്യുക →'
                    : 'Confirm & Print →'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDIO MODAL */}
      {editingItem && scanUnlocked && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-5 space-y-3.5 shadow-2xl my-auto max-h-[96vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={handleCloseStudio}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 text-xs font-bold shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{t.backBtn}</span>
                </button>
                <div className="min-w-0">
                  <h3 className="font-black text-slate-900 text-sm flex items-center gap-1.5 truncate">
                    <Scissors className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span className="truncate">{activeLayoutSpec.label}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {t.cropGuidance}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseStudio}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleSelectStudioLayout('fit_a4')}
                className={`p-2.5 rounded-2xl border text-left transition ${
                  studioLayout === 'fit_a4'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="font-extrabold block text-[11px]">📄 Full A4 Sheet</span>
                <span className="text-[10px] opacity-85 block">1-Sided Full Page</span>
              </button>

              {isDuplexSupported && (
                <button
                  type="button"
                  onClick={() => handleSelectStudioLayout('duplex_a4')}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    studioLayout === 'duplex_a4'
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-extrabold block text-[11px]">🔄 Front &amp; Back A4</span>
                  <span className="text-[10px] opacity-85 block">2-Sided Duplex Print</span>
                </button>
              )}

              {isHalfA4Enabled && (
                <button
                  type="button"
                  onClick={() => handleSelectStudioLayout('half_a4')}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    studioLayout === 'half_a4'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-extrabold block text-[11px]">🖼️ 2 Photos on 1 A4</span>
                  <span className="text-[10px] opacity-85 block">190×133mm Top &amp; Bottom</span>
                </button>
              )}

              {isIdCardEnabled && (
                <button
                  type="button"
                  onClick={() => handleSelectStudioLayout('id_card')}
                  className={`p-2.5 rounded-2xl border text-left transition ${
                    studioLayout === 'id_card'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-extrabold block text-[11px]">🪪 ID Card (2-in-1)</span>
                  <span className="text-[10px] opacity-85 block">85.6×54mm Same Side</span>
                </button>
              )}

              {isPassportEnabled && (
                <div className="col-span-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectStudioLayout('passport_4')}
                    className={`p-2 rounded-2xl border text-center transition ${
                      studioLayout === 'passport_4'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-extrabold block text-[11px]">📸 4 Passport Photos</span>
                    <span className="text-[9px] opacity-85 block">35×45mm on 1 A4</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectStudioLayout('passport_8')}
                    className={`p-2 rounded-2xl border text-center transition ${
                      studioLayout === 'passport_8'
                        ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-extrabold block text-[11px]">📸 8 Passport Photos</span>
                    <span className="text-[9px] opacity-85 block">35×45mm on 1 A4</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bg-slate-900 text-white p-3.5 rounded-2xl space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => handleSwitchCropSideTab('front')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      activeCropSide === 'front'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    1. {studioLayout === 'half_a4' ? 'Top Photo' : studioLayout === 'duplex_a4' ? 'Front Side' : 'Front'} {croppedFrontBlob ? '✓' : ''}
                  </button>
                  {(studioLayout === 'id_card' || studioLayout === 'half_a4' || studioLayout === 'duplex_a4') && (
                    <button
                      type="button"
                      onClick={() => handleSwitchCropSideTab('back')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                        activeCropSide === 'back'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      2. {studioLayout === 'half_a4' ? 'Bottom Photo' : studioLayout === 'duplex_a4' ? 'Back Side' : 'Back'}{' '}
                      {croppedBackBlob ? '✓' : backFile ? '✓' : '(+ Add)'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextPin = !pinCropMode;
                      setPinCropMode(nextPin);
                      if (nextPin) {
                        speakStudioGuide('pin_crop', activeVoiceLang, isShopVoiceActive);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                      pinCropMode
                        ? 'bg-sky-500 text-white border-sky-400'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {pinCropMode ? '📌 Pin Crop: ON' : '📌 Pin Crop'}
                  </button>

                  {!pinCropMode && (
                    <button
                      type="button"
                      onClick={() => handleToggleFreeCrop(!freeCropMode)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition border ${
                        freeCropMode
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {freeCropMode ? 'Free Crop: ON' : `Ratio: ${activeLayoutSpec.sizeMm}`}
                    </button>
                  )}
                </div>
              </div>

              {cropperSourceUrl ? (
                <div className="w-full h-72 sm:h-80 bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center relative">
                  {isRotatingFile && (
                    <div className="absolute inset-0 bg-slate-950/70 z-20 flex items-center justify-center text-xs font-bold text-emerald-400">
                      Rotating...
                    </div>
                  )}
                  {pinCropMode ? (
                    <PinCropper
                      imageUrl={cropperSourceUrl}
                      pins={pins}
                      onChange={setPins}
                    />
                  ) : (
                    <img
                      ref={cropperImageRef}
                      src={cropperSourceUrl}
                      alt="Crop Target"
                      className="max-h-full max-w-full block"
                    />
                  )}
                </div>
              ) : (
                <div className="w-full h-56 bg-slate-950 rounded-xl border border-dashed border-slate-700 flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <p className="text-xs text-slate-400">
                    {activeCropSide === 'back'
                      ? 'No second photo added yet.'
                      : 'No photo selected.'}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      activeCropSide === 'back'
                        ? studioBackInputRef.current?.click()
                        : studioFrontInputRef.current?.click()
                    }
                    className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {activeCropSide === 'back' ? 'Pick Second Photo' : 'Pick Photo'}
                    </span>
                  </button>
                </div>
              )}

              {cropperSourceUrl && (
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isRotatingFile}
                      onClick={() => handleRotateCropper(-90)}
                      className="min-h-[42px] px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Rotate L</span>
                    </button>
                    <button
                      type="button"
                      disabled={isRotatingFile}
                      onClick={() => handleRotateCropper(90)}
                      className="min-h-[42px] px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-xs flex items-center gap-1"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Rotate R</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCropper}
                      className="min-h-[42px] px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs"
                    >
                      {t.resetCrop}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleUseThisCrop}
                    className="min-h-[42px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs shadow flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>✅ {pinCropMode ? 'Straighten & Save' : t.useThisCrop}</span>
                  </button>
                </div>
              )}

              {cropAppliedToast && (
                <p className="text-center text-xs font-extrabold text-[#78C900] animate-pulse">
                  {cropAppliedToast}
                </p>
              )}
            </div>

            <div className="bg-slate-200/80 p-3 rounded-2xl flex flex-col items-center">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                {studioLayout === 'duplex_a4'
                  ? 'A4 Duplex Preview (Front & Back of 1 Sheet)'
                  : 'A4 Sheet Preview (1 Sheet)'}
              </span>
              {studioLayout === 'duplex_a4' ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="flex flex-col items-center gap-1">
                    <canvas
                      ref={previewCanvasRef}
                      className="w-28 aspect-[210/297] bg-white shadow-md rounded border border-slate-300"
                    />
                    <span className="text-[9px] font-extrabold text-slate-600">Side 1 (Front)</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <canvas
                      ref={previewBackCanvasRef}
                      className="w-28 aspect-[210/297] bg-white shadow-md rounded border border-slate-300"
                    />
                    <span className="text-[9px] font-extrabold text-slate-600">Side 2 (Back)</span>
                  </div>
                </div>
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  className="w-36 aspect-[210/297] bg-white shadow-md rounded border border-slate-300"
                />
              )}
            </div>

            <input
              type="file"
              ref={studioFrontInputRef}
              accept=".png,.jpg,.jpeg,.heic,.heif"
              onChange={async (e) => {
                if (e.target.files && e.target.files[0]) {
                  let raw = e.target.files[0];
                  if ((await detectTrueFileKind(raw)) === 'heic') {
                    raw = await convertHeicToJpegFile(raw);
                  }
                  const f = await compressLargeImageInBrowser(raw);
                  setFrontFile(f);
                  setCroppedFrontBlob(null);
                  setFrontRotation(0);
                  setActiveCropSide('front');
                }
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              type="file"
              ref={studioBackInputRef}
              accept=".png,.jpg,.jpeg,.heic,.heif"
              onChange={async (e) => {
                if (e.target.files && e.target.files[0]) {
                  let raw = e.target.files[0];
                  if ((await detectTrueFileKind(raw)) === 'heic') {
                    raw = await convertHeicToJpegFile(raw);
                  }
                  const f = await compressLargeImageInBrowser(raw);
                  setBackFile(f);
                  setCroppedBackBlob(null);
                  setBackRotation(0);
                  setActiveCropSide('back');
                }
                e.target.value = '';
              }}
              className="hidden"
            />

            <div className="space-y-2.5 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs">
              <div className="flex items-center justify-between gap-1">
                <span className="font-extrabold text-slate-800 truncate max-w-[160px]">
                  1. {frontFile ? frontFile.name : 'None'}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => studioFrontInputRef.current?.click()}
                    className="min-h-[34px] px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-[10px] flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Change</span>
                  </button>
                  {frontFile && (
                    <button
                      type="button"
                      onClick={handleRemoveFrontInStudio}
                      className="min-h-[34px] px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg font-bold text-[10px]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {(studioLayout === 'id_card' || studioLayout === 'half_a4' || studioLayout === 'duplex_a4') && (
                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-1">
                  <span className="font-extrabold text-indigo-950 truncate max-w-[160px]">
                    2. {backFile ? backFile.name : 'Optional 2nd Photo'}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        if (activeCropSide === 'front') {
                          const fBlob = await extractCurrentCropperBlob();
                          if (fBlob) setCroppedFrontBlob(fBlob);
                        }
                        studioBackInputRef.current?.click();
                      }}
                      className="min-h-[34px] px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[10px] flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{backFile ? 'Change 2nd' : 'Add 2nd Photo'}</span>
                    </button>
                    {backFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setBackFile(null);
                          setCroppedBackBlob(null);
                          setActiveCropSide('front');
                        }}
                        className="min-h-[34px] px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-lg font-bold text-[10px]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="text-[11px] text-slate-500 w-20 shrink-0">Brightness:</span>
                <input
                  type="range"
                  min={80}
                  max={140}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="flex-1 accent-emerald-600"
                />
                <span className="text-[10px] font-mono font-bold text-slate-700 w-8">{brightness}%</span>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-600">Orientation:</span>
                <div className="flex gap-1">
                  {(['auto', 'portrait', 'landscape'] as OrientationMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setOrientationMode(mode)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase transition ${
                        orientationMode === mode
                          ? 'bg-slate-900 text-white'
                          : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={handleDeleteItemFromStudio}
                className="min-h-[44px] px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 font-bold rounded-xl text-xs text-rose-700 flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Discard</span>
              </button>
              <button
                type="button"
                onClick={handleCloseStudio}
                className="min-h-[44px] px-3 py-2 bg-slate-100 hover:bg-slate-200 font-bold rounded-xl text-xs text-slate-700"
              >
                {t.backBtn}
              </button>
              <button
                type="button"
                disabled={applyingStudio || !frontFile}
                onClick={handleApplyImageStudio}
                className="col-span-2 sm:flex-1 min-h-[46px] py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:bg-slate-300 text-white font-black rounded-xl text-xs sm:text-sm shadow-lg transition flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4 text-amber-200" />
                <span>{applyingStudio ? 'Saving...' : '✅ Done • Apply to 1 A4 Sheet →'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION POPUP */}
      {showEditConfirmPopup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border-2 border-emerald-200">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1">
              <h3 className="font-black text-slate-900 text-base">✅ Ready on 1 A4 Sheet!</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Formatted cleanly onto <strong>1 A4 PDF</strong>. Continue to print or edit again.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowEditConfirmPopup(false)}
                className="w-full min-h-[46px] py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-2xl text-xs shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>🖨️ Continue to Print →</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowEditConfirmPopup(false);
                  const target = items.find((i) => i.id === lastEditedItemId);
                  if (target) openImageStudio(target);
                }}
                className="w-full min-h-[44px] py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl text-xs transition"
              >
                ← Edit Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PAYMENT MODAL */}
      {showCheckout && shop.require_payment && !hasActiveEasySplit && scanUnlocked && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 text-center space-y-4 shadow-2xl border-2 border-emerald-200 my-auto">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowCheckout(false)}
                className="min-h-[36px] px-2.5 py-1 border border-slate-200 hover:bg-slate-50 font-bold rounded-xl text-xs text-slate-600 flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backBtn}</span>
              </button>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-0.5">
                🏦 {payeeName}
              </span>
            </div>

            <div>
              <h3 className="font-black text-slate-900 text-base">💳 Payment for {shop.name}</h3>
            </div>

            {hasActiveShopGateway ? (
              <div className="space-y-4">
                <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-400/50 rounded-2xl space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block">
                    ⚡ Verified Merchant Gateway ({activeGatewayProvider.toUpperCase()})
                  </span>
                  <button
                    type="button"
                    disabled={launchingGateway || submittingOrder}
                    onClick={handlePayWithShopGateway}
                    className="w-full min-h-[48px] py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black rounded-xl text-xs transition shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    <span>
                      {launchingGateway
                        ? '⏳ Confirming Payment...'
                        : pendingCashfreeOrderId
                        ? '✅ Check Payment & Print Now →'
                        : `⚡ Pay ₹${formattedAmount} via ${activeGatewayProvider.toUpperCase()} (Auto-Print)`}
                    </span>
                  </button>
                  <p className="text-[11px] text-indigo-900 leading-relaxed">
                    1-Click GPay / PhonePe / Paytm payment. Your document prints right after payment succeeds.
                  </p>
                  {gatewayStatusHint && (
                    <p className="text-[11px] text-amber-800 bg-amber-100/80 border border-amber-300 rounded-xl p-2 font-semibold leading-snug">
                      {gatewayStatusHint}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setShowCheckout(false)}
                  className="w-full min-h-[44px] py-2.5 border border-slate-200 hover:bg-slate-50 font-bold rounded-xl text-xs text-slate-600"
                >
                  {t.backBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {cleanUpiId && (
                  <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-4 rounded-2xl border border-emerald-200 space-y-2.5">
                    <p className="text-xs font-black text-emerald-950">
                      Scan QR Code to Pay ₹{formattedAmount}
                    </p>
                    <img
                      src={qrCodeImageUrl}
                      alt={`UPI QR Code for Rs ${formattedAmount}`}
                      className="w-44 h-44 mx-auto rounded-xl border-2 border-emerald-300 bg-white p-1.5 shadow-sm"
                    />

                    <button
                      type="button"
                      onClick={handleDownloadQrForGallery}
                      disabled={savingQr}
                      className="w-full min-h-[42px] py-2 px-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{savingQr ? 'Saving QR...' : '📥 Save QR & Pay via GPay/PhonePe Gallery'}</span>
                    </button>
                    <p className="text-[10px] text-slate-600 leading-tight">
                      Scan with any UPI app OR tap <strong>Save QR</strong> → Open GPay/PhonePe → <strong>Scan QR</strong> → <strong>Upload from Gallery</strong>.
                    </p>
                  </div>
                )}

                {cleanUpiId && (
                  <div className="bg-slate-50 px-3 py-2 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-slate-700 truncate">{cleanUpiId}</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(cleanUpiId);
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg font-bold text-[10px] text-slate-700 flex items-center gap-1 shrink-0"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-slate-500" />
                          <span>Copy UPI ID</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1 text-left">
                    Enter Last 4 Digits of UPI Ref / UTR (Optional):
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="e.g. 8492"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-center font-mono text-xs outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {!shop.auto_print_enabled && (
                  <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 leading-tight">
                    {t.manualVerifyNote}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCheckout(false)}
                    className="w-1/2 min-h-[44px] py-2.5 border border-slate-200 hover:bg-slate-50 font-bold rounded-xl text-xs text-slate-600"
                  >
                    {t.backBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProceedOrder()}
                    disabled={submittingOrder}
                    className="w-1/2 min-h-[44px] py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black rounded-xl text-xs shadow transition"
                  >
                    {submittingOrder ? '⏳ Submitting...' : '✅ I Have Paid'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
// ======================== END OF PART 2 OF 2 ========================
