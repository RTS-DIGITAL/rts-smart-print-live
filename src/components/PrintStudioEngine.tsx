import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  UserSquare,
  Camera,
  Layers,
  Printer,
  Trash2,
  X,
  CheckCircle2
} from 'lucide-react';

export interface PrintStudioShop {
  id: string;
  name: string;
  slug: string;
  auto_print_enabled: boolean;
  target_printer_name?: string | null;
  photo_printer_name?: string | null;
  duplex_supported?: boolean;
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

type StudioPreset = 'document' | 'id_card' | 'passport_4' | 'passport_8' | 'half_a4' | 'scanner';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const PrintStudioEngine: React.FC<PrintStudioEngineProps> = ({
  shop,
  pricingRules,
  onClose,
  onUpgradeRequired,
  onJobQueued
}) => {
  const [preset, setPreset] = useState<StudioPreset>('document');
  const [files, setFiles] = useState<File[]>([]);
  const [tokenNote, setTokenNote] = useState('');
  const [copies, setCopies] = useState(1);
  const [paperSize, setPaperSize] = useState('A4');
  const [isColor, setIsColor] = useState(false);
  const [isDoubleSided, setIsDoubleSided] = useState(false);
  const [printerOverride, setPrinterOverride] = useState<string>(
    shop.target_printer_name || 'Microsoft Print to PDF'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isDirectAllowed = shop.plan_direct_print_allowed !== false;
  const allowId = shop.plan_id_card_allowed !== false;
  const allowPassport = shop.plan_passport_allowed !== false;
  const allowScan = shop.plan_scan_pdf_allowed !== false;
  const allowHalfA4 = shop.plan_half_a4_allowed !== false;
  const allowDuplex = shop.plan_duplex_allowed !== false && (shop.duplex_supported ?? true);

  const getRate = () => {
    if (preset === 'id_card') {
      return isColor ? Number(shop.id_card_color_price ?? 15) : Number(shop.id_card_bw_price ?? 5);
    }
    if (preset === 'passport_4' || preset === 'passport_8') {
      return isColor ? Number(shop.passport_color_price ?? 40) : Number(shop.passport_bw_price ?? 20);
    }
    const rule = pricingRules.find(
      (r) => r.paper_size === paperSize && r.is_color === isColor && r.is_double_sided === isDoubleSided
    );
    return rule ? Number(rule.price_per_page) : isColor ? 10 : 2;
  };

  const estimatedQuote = Number((getRate() * Math.max(1, files.length) * Math.max(1, copies)).toFixed(2));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setErrorMsg(null);
    const valid: File[] = [];
    for (const f of Array.from(e.target.files)) {
      if (f.size > MAX_FILE_SIZE_BYTES) {
        setErrorMsg(`"${f.name}" exceeds 10 MB and was skipped.`);
        continue;
      }
      valid.push(f);
    }
    setFiles((prev) => [...prev, ...valid]);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirectAllowed) {
      onUpgradeRequired();
      return;
    }
    if (files.length === 0) {
      setErrorMsg('Please select at least one file from your computer.');
      return;
    }

    const submittedCount = files.length;
    const orderNumber = `DIR-${Math.floor(100000 + Math.random() * 900000)}`;
    const noteTag = tokenNote.trim() ? `[${tokenNote.trim()}] ` : '[Counter Direct] ';
    const presetTag =
      preset === 'id_card'
        ? '[ID-2in1] '
        : preset === 'passport_4'
        ? '[Passport-4] '
        : preset === 'passport_8'
        ? '[Passport-8] '
        : preset === 'half_a4'
        ? '[Half-A4] '
        : preset === 'scanner'
        ? '[Scan] '
        : '';
    const initialStatus = shop.auto_print_enabled ? 'paid' : 'pending';

    setSubmitting(true);
    setErrorMsg(null);
    try {
      for (let i = 0; i < submittedCount; i++) {
        const f = files[i];
        const ext = (f.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
        const storagePath = `${shop.id}/direct_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 7)}.${ext || 'bin'}`;

        const { error: upErr } = await supabase.storage
          .from('print-files')
          .upload(storagePath, f, { contentType: f.type || 'application/octet-stream', upsert: false });
        if (upErr) throw upErr;

        const { error: ordErr } = await supabase.from('print_orders').insert([
          {
            shop_id: shop.id,
            order_number: orderNumber,
            file_name: `${noteTag}${presetTag}${f.name}`,
            file_url: storagePath,
            page_count: preset === 'passport_8' ? 8 : preset === 'passport_4' ? 4 : 1,
            copies: Math.max(1, copies),
            is_color: isColor,
            is_double_sided: allowDuplex ? isDoubleSided : false,
            paper_size: paperSize,
            total_amount: 0,
            status: initialStatus,
            payment_ref: 'counter_direct / paid_at_counter'
          }
        ]);
        if (ordErr) throw ordErr;
      }

      setFiles([]);
      setTokenNote('');
      onJobQueued(orderNumber, submittedCount);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to queue direct print job.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isDirectAllowed) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm font-black text-slate-900">Direct Print Kiosk is a Premium Feature</p>
        <p className="text-xs text-slate-600">
          Upgrade your subscription to upload walk-in PC files straight into <strong>RTS Print Agent</strong>.
        </p>
        <button
          type="button"
          onClick={onUpgradeRequired}
          className="px-4 py-2.5 bg-emerald-600 text-white font-black rounded-xl text-xs"
        >
          Upgrade / Enable AutoPay →
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
      {/* Kiosk-Parity Service Presets */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setPreset('document')}
          className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 ${
            preset === 'document' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Document / PDF</span>
        </button>

        {allowId && (
          <button
            type="button"
            onClick={() => setPreset('id_card')}
            className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 ${
              preset === 'id_card' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <UserSquare className="w-3.5 h-3.5" />
            <span>ID Card 2-in-1</span>
          </button>
        )}

        {allowPassport && (
          <button
            type="button"
            onClick={() => {
              setPreset(preset === 'passport_4' ? 'passport_8' : 'passport_4');
              setIsColor(true);
            }}
            className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 ${
              preset === 'passport_4' || preset === 'passport_8'
                ? 'bg-pink-600 text-white border-pink-600'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{preset === 'passport_8' ? 'Passport 8 Pics' : 'Passport 4 Pics'}</span>
          </button>
        )}

        {allowHalfA4 && (
          <button
            type="button"
            onClick={() => setPreset('half_a4')}
            className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 ${
              preset === 'half_a4' ? 'bg-cyan-600 text-white border-cyan-600' : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>2 Photos / A4</span>
          </button>
        )}

        {allowScan && (
          <button
            type="button"
            onClick={() => setPreset('scanner')}
            className={`p-2 rounded-xl border font-bold flex flex-col items-center gap-1 ${
              preset === 'scanner' ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Scan &amp; Upload</span>
          </button>
        )}
      </div>

      {/* File Picker */}
      <label className="block w-full py-4 border-2 border-dashed border-sky-400 bg-sky-50/70 hover:bg-sky-100/70 rounded-2xl text-center cursor-pointer transition">
        <UploadCloud className="w-5 h-5 text-sky-600 mx-auto mb-1" />
        <span className="font-black text-sky-950 block">
          {files.length > 0 ? `${files.length} file(s) selected from PC` : 'Browse Computer File Manager (PDF / JPG / PNG)'}
        </span>
        <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} className="hidden" />
      </label>

      {files.length > 0 && (
        <div className="space-y-1 max-h-24 overflow-y-auto">
          {files.map((f, idx) => (
            <div key={`${f.name}-${idx}`} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200">
              <span className="truncate font-semibold text-slate-800">{f.name}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                className="text-rose-600 hover:text-rose-800 ml-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Token Note + Copies + Paper + Printer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Customer / Token Note</label>
          <input
            type="text"
            placeholder="e.g. Walk-in — Raju"
            value={tokenNote}
            onChange={(e) => setTokenNote(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Copies</label>
            <input
              type="number"
              min={1}
              max={100}
              value={copies}
              onChange={(e) => setCopies(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl border border-slate-300 font-mono font-bold text-center"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Paper</label>
            <select
              value={paperSize}
              onChange={(e) => setPaperSize(e.target.value)}
              className="w-full px-2 py-2 rounded-xl border border-slate-300 font-bold bg-white"
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
              <option value="Legal">Legal</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setIsColor(!isColor)}
          className={`py-2 rounded-xl font-bold border ${
            isColor ? 'bg-pink-600 text-white border-pink-600' : 'bg-slate-900 text-white border-slate-900'
          }`}
        >
          {isColor ? '🌈 Color' : '⬛ B&W'}
        </button>
        <button
          type="button"
          disabled={!allowDuplex}
          onClick={() => setIsDoubleSided(!isDoubleSided)}
          className={`py-2 rounded-xl font-bold border ${
            !allowDuplex
              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
              : isDoubleSided
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {isDoubleSided ? '🔄 2-Sided' : '📄 1-Sided'}
        </button>
        <select
          value={printerOverride}
          onChange={(e) => setPrinterOverride(e.target.value)}
          className="px-2 py-2 rounded-xl border border-slate-300 font-bold bg-white truncate"
        >
          <option value={shop.target_printer_name || 'Microsoft Print to PDF'}>
            {shop.target_printer_name || 'Primary Printer'}
          </option>
          {shop.photo_printer_name && (
            <option value={shop.photo_printer_name}>{shop.photo_printer_name}</option>
          )}
        </select>
      </div>

      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-slate-900 text-white">
        <span className="text-[11px] text-slate-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Counter Quote (Not added to PG revenue):</span>
        </span>
        <span className="font-mono font-black text-emerald-400 text-sm">₹{estimatedQuote.toFixed(2)}</span>
      </div>

      {errorMsg && <p className="text-rose-600 font-bold">{errorMsg}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="w-1/3 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 flex items-center justify-center gap-1"
        >
          <X className="w-3.5 h-3.5" />
          <span>Cancel</span>
        </button>
        <button
          type="submit"
          disabled={submitting || files.length === 0}
          className="w-2/3 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-300 text-white font-black rounded-xl shadow flex items-center justify-center gap-1.5"
        >
          <Printer className="w-4 h-4" />
          <span>{submitting ? '⏳ Queueing...' : 'Send to RTS Print Agent'}</span>
        </button>
      </div>
    </form>
  );
};
