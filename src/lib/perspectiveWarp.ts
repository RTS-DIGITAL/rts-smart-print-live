export type Point = { x: number; y: number }; // Normalized 0..1 relative to image width/height

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) {
        pivotRow = r;
      }
    }
    if (Math.abs(M[pivotRow][col]) < 1e-10) return null;
    [M[col], M[pivotRow]] = [M[pivotRow], M[col]];

    const div = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= div;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}

function computeInverseHomography(
  dstW: number,
  dstH: number,
  srcPts: [Point, Point, Point, Point]
): number[] | null {
  const dstPts = [
    { x: 0, y: 0 },
    { x: dstW, y: 0 },
    { x: dstW, y: dstH },
    { x: 0, y: dstH },
  ];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const u = dstPts[i].x;
    const v = dstPts[i].y;
    const x = srcPts[i].x;
    const y = srcPts[i].y;

    A.push([u, v, 1, 0, 0, 0, -x * u, -x * v]);
    b.push(x);
    A.push([0, 0, 0, u, v, 1, -y * u, -y * v]);
    b.push(y);
  }

  return solveLinearSystem(A, b);
}

export async function warpFourPointsToBlob(
  sourceFile: File | Blob,
  normPins: [Point, Point, Point, Point],
  outW: number,
  outH: number
): Promise<Blob> {
  const safeOutW = Math.max(100, Math.min(2480, Math.round(outW)));
  const safeOutH = Math.max(100, Math.min(3508, Math.round(outH)));

  const url = URL.createObjectURL(sourceFile);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = (e) => reject(e);
    el.src = url;
  });
  URL.revokeObjectURL(url);

  const maxDim = 2000;
  let srcW = img.naturalWidth || img.width;
  let srcH = img.naturalHeight || img.height;
  if (srcW > maxDim || srcH > maxDim) {
    const s = Math.min(maxDim / srcW, maxDim / srcH);
    srcW = Math.round(srcW * s);
    srcH = Math.round(srcH * s);
  }

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) throw new Error('Source canvas context failed');
  srcCtx.fillStyle = '#ffffff';
  srcCtx.fillRect(0, 0, srcW, srcH);
  srcCtx.drawImage(img, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const srcPtsPx: [Point, Point, Point, Point] = [
    { x: normPins[0].x * srcW, y: normPins[0].y * srcH },
    { x: normPins[1].x * srcW, y: normPins[1].y * srcH },
    { x: normPins[2].x * srcW, y: normPins[2].y * srcH },
    { x: normPins[3].x * srcW, y: normPins[3].y * srcH },
  ];

  const H = computeInverseHomography(safeOutW, safeOutH, srcPtsPx);
  if (!H) {
    srcCanvas.width = 0;
    srcCanvas.height = 0;
    throw new Error('Could not straighten those corners. Please keep pins in a valid 4-corner shape.');
  }

  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = safeOutW;
  dstCanvas.height = safeOutH;
  const dstCtx = dstCanvas.getContext('2d');
  if (!dstCtx) throw new Error('Destination canvas context failed');

  const dstImgData = dstCtx.createImageData(safeOutW, safeOutH);
  const dstData = dstImgData.data;

  const [h0, h1, h2, h3, h4, h5, h6, h7] = H;

  for (let v = 0; v < safeOutH; v++) {
    for (let u = 0; u < safeOutW; u++) {
      const denom = h6 * u + h7 * v + 1;
      const sx = (h0 * u + h1 * v + h2) / denom;
      const sy = (h3 * u + h4 * v + h5) / denom;

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const dstIdx = (v * safeOutW + u) * 4;

      if (x0 >= 0 && x0 < srcW - 1 && y0 >= 0 && y0 < srcH - 1) {
        const dx = sx - x0;
        const dy = sy - y0;
        const w00 = (1 - dx) * (1 - dy);
        const w10 = dx * (1 - dy);
        const w01 = (1 - dx) * dy;
        const w11 = dx * dy;

        const i00 = (y0 * srcW + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + srcW * 4;
        const i11 = i01 + 4;

        dstData[dstIdx] =
          srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        dstData[dstIdx + 1] =
          srcData[i00 + 1] * w00 +
          srcData[i10 + 1] * w10 +
          srcData[i01 + 1] * w01 +
          srcData[i11 + 1] * w11;
        dstData[dstIdx + 2] =
          srcData[i00 + 2] * w00 +
          srcData[i10 + 2] * w10 +
          srcData[i01 + 2] * w01 +
          srcData[i11 + 2] * w11;
        dstData[dstIdx + 3] = 255;
      } else {
        dstData[dstIdx] = 255;
        dstData[dstIdx + 1] = 255;
        dstData[dstIdx + 2] = 255;
        dstData[dstIdx + 3] = 255;
      }
    }
  }

  dstCtx.putImageData(dstImgData, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    dstCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Perspective export failed'))),
      'image/jpeg',
      0.94
    );
  });

  srcCanvas.width = 0;
  srcCanvas.height = 0;
  dstCanvas.width = 0;
  dstCanvas.height = 0;

  return blob;
}

export async function warpPerspective(
  sourceFile: File | Blob,
  normPins: [Point, Point, Point, Point],
  outW = 1600,
  outH = 1000
): Promise<Blob> {
  return warpFourPointsToBlob(sourceFile, normPins, outW, outH);
}
