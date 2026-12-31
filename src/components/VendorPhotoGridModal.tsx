import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Grid, Plus, Minus, RotateCw, Trash2, X, Printer } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface GridImageItem {
  id: string;
  file: File;
  url: string;
  rotation: number;
}

interface VendorPhotoGridModalProps {
  open: boolean;
  onClose: () => void;
  shop: { id: string; name: string };
  onJobQueued?: (orderNumber: string, count: number) => void;
}

const PDFLIB_JS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';

function loadPdfLibAsset(): Promise<any> {
  return new Promise((resolve) => {
    const w = window as any;
    if (w.PDFLib) return resolve(w.PDFLib);
    const existing = document.querySelector(`script[src="${PDFLIB_JS_URL}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(w.PDFLib));
      existing.addEventListener('error', () => resolve(null));
      return;
    }
    const script = document.createElement('script');
    script.src = PDFLIB_JS_URL;
    script.onload = () => resolve(w.PDFLib);
    script.onerror = () => resolve(null);
    document.body.appendChild(script);
  });
}

function loadImageEl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function getGridDimensions(count: number): { cols: number; rows: number } {
  if (count <= 1) return { cols: 1, rows: 1 };
  if (count === 2) return { cols: 1, rows: 2 };
  if (count <= 4) return { cols: 2, rows: 2 };
  if (count <= 6) return { cols: 2, rows: 3 };
  if (count <= 8) return { cols: 2, rows: 4 };
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  return { cols, rows };
}

function buildA4PdfFromJpegBytes(jpegBytes: Uint8Array, imgWidth: number, imgHeight: number): Blob {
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
  pushAscii(`3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`);
  markObj(4);
  pushAscii(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);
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

async function convertCanvasJpegToA4Pdf(jpegBlob: Blob, w: number, h: number): Promise<Blob> {
  const rawBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const PDFLib = await loadPdfLibAsset();
  if (PDFLib?.PDFDocument) {
    try {
      const pdfDoc = await PDFLib.PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]);
      const jpgImage = await pdfDoc.embedJpg(rawBytes);
      page.drawImage(jpgImage, { x: 0, y: 0, width: 595.28, height: 841.89 });
      const pdfBytes = await pdfDoc.save();
      return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
    } catch {
      // Fallback to pure-JS PDF writer
    }
  }
  return buildA4PdfFromJpegBytes(rawBytes, w, h);
}

export const VendorPhotoGridModal: React.FC<VendorPhotoGridModalProps> = ({
  open,
  onClose,
  shop,
  onJobQueued,
}) => {
  const [gridCount, setGridCount] = useState<number>(4);
  const [gridImages, setGridImages] = useState<GridImageItem[]>([]);
  const [repeatFirst, setRepeatFirst] = useState<boolean>(false);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [showBorders, setShowBorders] = useState<boolean>(true);
  const [isColor, setIsColor] = useState<boolean>(true);
  const [copies, setCopies] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const previewRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const drawGrid = useCallback(
    async (canvas: HTMLCanvasElement, targetW: number, targetH: number) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);

      const safeCount = Math.max(1, Math.min(24, Number(gridCount) || 4));
      const { cols, rows } = getGridDimensions(safeCount);
      const margin = Math.round(targetW * 0.03);
      const gap = Math.round(targetW * 0.02);
      const cellW = (targetW - margin * 2 - gap * (cols - 1)) / cols;
      const cellH = (targetH - margin * 2 - gap * (rows - 1)) / rows;

      for (let i = 0; i < safeCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = margin + col * (cellW + gap);
        const y = margin + row * (cellH + gap);

        const item = repeatFirst ? gridImages[0] : gridImages[i];
        if (item) {
          try {
            const el = await loadImageEl(item.url);
            const rot = ((item.rotation % 360) + 360) % 360;
            const is90 = rot === 90 || rot === 270;
            const srcW = is90 ? el.height : el.width;
            const srcH = is90 ? el.width : el.height;
            const scale = fitMode === 'cover' ? Math.max(cellW / srcW, cellH / srcH) : Math.min(cellW / srcW, cellH / srcH);
            const drawW = srcW * scale;
            const drawH = srcH * scale;

            ctx.save();
            ctx.beginPath();
            ctx.rect(x, y, cellW, cellH);
            ctx.clip();
            if (!isColor) ctx.filter = 'grayscale(100%)';
            ctx.translate(x + cellW / 2, y + cellH / 2);
            ctx.rotate((rot * Math.PI) / 180);
            ctx.drawImage(el, is90 ? -drawH / 2 : -drawW / 2, is90 ? -drawW / 2 : -drawH / 2, is90 ? drawH : drawW, is90 ? drawW : drawH);
            ctx.restore();
          } catch {
            // Skip invalid image
          }
        } else {
          ctx.save();
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(x, y, cellW, cellH);
          ctx.fillStyle = '#94a3b8';
          ctx.font = `bold ${Math.max(11, Math.round(cellW * 0.14))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`#${i + 1}`, x + cellW / 2, y + cellH / 2);
          ctx.restore();
        }

        if (showBorders) {
          ctx.save();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = Math.max(1, Math.round(targetW * 0.002));
          ctx.setLineDash([Math.round(targetW * 0.01), Math.round(targetW * 0.008)]);
          ctx.strokeRect(x, y, cellW, cellH);
          ctx.restore();
        }
      }
    },
    [gridCount, gridImages, repeatFirst, fitMode, showBorders, isColor]
  );

  useEffect(() => {
    if (open && previewRef.current) {
      void drawGrid(previewRef.current, 420, 594);
    }
  }, [open, drawGrid]);

  if (!open) return null;

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const added = files.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      url: URL.createObjectURL(file),
      rotation: 0,
    }));
    setGridImages((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const rotateItem = (id: string) =>
    setGridImages((prev) => prev.map((img) => (img.id === id ? { ...img, rotation: (img.rotation + 90) % 360 } : img)));

  const removeItem = (id: string) =>
    setGridImages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });

  const clearAll = () => {
    gridImages.forEach((img) => URL.revokeObjectURL(img.url));
    setGridImages([]);
  };

  const handleSubmit = async () => {
    if (!gridImages.length) {
      alert('Please upload at least 1 image.');
      return;
    }
    setSubmitting(true);
    try {
      const hiCanvas = document.createElement('canvas');
      await drawGrid(hiCanvas, 1654, 2339);
      const jpegBlob: Blob = await new Promise((resolve, reject) =>
        hiCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), 'image/jpeg', 0.92)
      );
      const pdfBlob = await convertCanvasJpegToA4Pdf(jpegBlob, 1654, 2339);
      const orderNumber = `RTS-${Math.floor(100000 + Math.random() * 900000)}`;
      const fileName = `[Grid-${gridCount}-in-A4]_${isColor ? 'Color' : 'BW'}.pdf`;
      const storagePath = `${shop.id}/${Date.now()}_grid_${Math.random().toString(36).slice(2, 6)}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from('print-files')
        .upload(storagePath, pdfBlob, { contentType: 'application/pdf', upsert: false });
      if (uploadError) throw uploadError;

      const { error: orderError } = await supabase.from('print_orders').insert([
        {
          shop_id: shop.id,
          order_number: orderNumber,
          file_name: fileName,
          file_url: storagePath,
          page_count: 1,
          copies: Math.max(1, Math.min(20, copies)),
          is_color: isColor,
          is_double_sided: false,
          paper_size: 'A4',
          total_amount: 0,
          status: 'paid',
          payment_ref: 'counter_direct / paid_at_counter',
        },
      ]);
      if (orderError) throw orderError;

      clearAll();
      onClose();
      onJobQueued?.(orderNumber, gridImages.length);
    } catch (err: any) {
      alert('Failed to queue print: ' + (err?.message || String(err)));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full p-6 space-y-4 shadow-2xl border-2 border-emerald-300 my-auto max-h-[94vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Grid className="w-5 h-5 text-emerald-600" />
              <span>Multi-Photo A4 Grid — {shop.name}</span>
            </h3>
            <p className="text-[11px] text-slate-500">Auto-resize &amp; fit 2, 4, 6, 8, or custom images onto 1 A4 sheet.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl bg-slate-100 text-slate-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3">
            <div>
              <span className="font-bold text-slate-700 block mb-1.5">1. Photos per A4 Sheet</span>
              <div className="flex flex-wrap gap-1.5">
                {[2, 4, 6, 8].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setGridCount(n)}
                    className={`px-3 py-1.5 rounded-xl font-black border ${
                      gridCount === n ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {n} Photos
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={gridCount}
                  onChange={(e) => setGridCount(Math.max(1, Math.min(24, Number(e.target.value) || 1)))}
                  className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-300 font-mono font-bold text-center"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input ref={inputRef} type="file" multiple accept="image/*" onChange={handleFiles} className="hidden" />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex-1 py-2.5 px-3 bg-sky-600 hover:bg-sky-500 text-white font-black rounded-xl flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Upload Photos ({gridImages.length})</span>
              </button>
              {gridImages.length > 0 && (
                <button type="button" onClick={clearAll} className="py-2.5 px-3 bg-rose-50 text-rose-700 border border-rose-200 font-bold rounded-xl">
                  Clear
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              <label className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border cursor-pointer">
                <input type="checkbox" checked={repeatFirst} onChange={(e) => setRepeatFirst(e.target.checked)} className="accent-emerald-600" />
                <span>Repeat 1st photo in all slots</span>
              </label>
              <label className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-xl border cursor-pointer">
                <input type="checkbox" checked={showBorders} onChange={(e) => setShowBorders(e.target.checked)} className="accent-emerald-600" />
                <span>Cut borders</span>
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-2xl border">
              <div className="flex gap-1">
                <button type="button" onClick={() => setFitMode('contain')} className={`px-2.5 py-1 rounded-lg font-bold ${fitMode === 'contain' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>Fit</button>
                <button type="button" onClick={() => setFitMode('cover')} className={`px-2.5 py-1 rounded-lg font-bold ${fitMode === 'cover' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>Fill</button>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setIsColor(false)} className={`px-2.5 py-1 rounded-lg font-bold ${!isColor ? 'bg-slate-900 text-white' : 'bg-white border'}`}>⬛ B&amp;W</button>
                <button type="button" onClick={() => setIsColor(true)} className={`px-2.5 py-1 rounded-lg font-bold ${isColor ? 'bg-pink-600 text-white' : 'bg-white border'}`}>🌈 Color</button>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setCopies((c) => Math.max(1, c - 1))} className="p-1 bg-white border rounded-lg"><Minus className="w-3 h-3" /></button>
                <span className="font-mono font-black px-1.5">{copies}x</span>
                <button type="button" onClick={() => setCopies((c) => Math.min(20, c + 1))} className="p-1 bg-white border rounded-lg"><Plus className="w-3 h-3" /></button>
              </div>
            </div>

            {gridImages.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {gridImages.map((img, idx) => (
                  <div key={img.id} className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border text-[11px]">
                    <span className="truncate font-semibold">{idx + 1}. {img.file.name}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => rotateItem(img.id)} className="p-1 bg-white border rounded-lg" title="Rotate"><RotateCw className="w-3 h-3" /></button>
                      <button type="button" onClick={() => removeItem(img.id)} className="p-1 bg-rose-50 text-rose-600 rounded-lg" title="Remove"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={submitting || !gridImages.length}
              onClick={handleSubmit}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-black rounded-xl shadow-lg flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>{submitting ? '⏳ Building A4 PDF...' : `Submit ${gridCount}-in-1 A4 (${copies}x ${isColor ? 'Color' : 'B&W'})`}</span>
            </button>
          </div>

          <div className="bg-slate-100 rounded-2xl p-3 flex flex-col items-center justify-center border">
            <span className="text-[10px] font-black uppercase text-slate-600 mb-2">Live A4 Preview ({gridCount} slots)</span>
            <canvas ref={previewRef} className="w-56 aspect-[210/297] bg-white shadow-md rounded border border-slate-300" />
          </div>
        </div>
      </div>
    </div>
  );
};
