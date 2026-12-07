export const MAX_FOLDS = 5;

export const PAPER_COLORS = [
  { hex: '#FFFDF7', name: 'Krem' },
  { hex: '#FDA4AF', name: 'Mercan' },
  { hex: '#FEF08A', name: 'Sarı' },
  { hex: '#86EFAC', name: 'Nane' },
  { hex: '#DDD6FE', name: 'Lavanta' },
];

export const CUT_SHAPES = [
  { id: 'triangle', label: 'Üçgen' },
  { id: 'circle', label: 'Daire' },
  { id: 'square', label: 'Kare' },
  { id: 'diamond', label: 'Baklava' },
];

export const CUT_SIZES = [
  { id: 'small', label: 'Küçük', radius: 0.12 },
  { id: 'medium', label: 'Orta', radius: 0.2 },
  { id: 'large', label: 'Büyük', radius: 0.3 },
];

export const BASE_SQUARE = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const EPS = 1e-9;
const layerCache = new WeakMap();

export function computePolygonArea(poly) {
  if (!poly || poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) * 0.5;
}

export function foldSignedDist(pt, fold) {
  return fold.nx * pt[0] + fold.ny * pt[1] - fold.d;
}

export function reflectPointAcrossFold(pt, fold) {
  const s = foldSignedDist(pt, fold);
  return [pt[0] - 2 * s * fold.nx, pt[1] - 2 * s * fold.ny];
}

export function clipPolygonByFold(poly, fold) {
  if (!fold || !poly || poly.length === 0) return [];

  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dA = foldSignedDist(a, fold);
    const dB = foldSignedDist(b, fold);
    const inA = dA <= EPS;
    const inB = dB <= EPS;

    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = dA / (dA - dB);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    } else if (!inA && inB) {
      const t = dA / (dA - dB);
      out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
      out.push(b);
    }
  }

  const deduped = [];
  for (const pt of out) {
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 1e-7) {
      deduped.push(pt);
    }
  }
  if (deduped.length > 1) {
    const first = deduped[0];
    const last = deduped[deduped.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-7) {
      deduped.pop();
    }
  }
  return deduped;
}

export function getFoldedRegion(folds) {
  let region = BASE_SQUARE.map((p) => [...p]);
  for (const fold of folds) {
    region = clipPolygonByFold(region, fold);
  }
  return region;
}

export function validateFold(region, fold) {
  if (!fold || !region || region.length < 3) return false;
  const kept = clipPolygonByFold(region, fold);
  const oppositeFold = { ...fold, nx: -fold.nx, ny: -fold.ny, d: -fold.d };
  const away = clipPolygonByFold(region, oppositeFold);
  return computePolygonArea(kept) > 0.015 && computePolygonArea(away) > 0.015;
}

/**
 * Computes the oriented perpendicular bisector fold from dragging dragStart toward dragEnd.
 * Keeps the dragEnd half-plane and folds dragStart onto dragEnd.
 */
export function createBisectorFold(dragStart, dragEnd, label = 'Elle Katlama') {
  const dx = dragStart[0] - dragEnd[0];
  const dy = dragStart[1] - dragEnd[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.14) return null;

  const nx = dx / len;
  const ny = dy / len;
  const mx = (dragStart[0] + dragEnd[0]) * 0.5;
  const my = (dragStart[1] + dragEnd[1]) * 0.5;
  const d = nx * mx + ny * my;

  return {
    id: `custom_${Date.now()}`,
    label,
    nx,
    ny,
    d,
  };
}

/**
 * Creates a quick fold (vertical, horizontal, or diagonal) centered on the current region's bbox.
 */
export function createAdaptiveQuickFold(region, kind) {
  if (!region || region.length < 3) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of region) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  if (kind === 'vertical') {
    return { id: 'vertical', label: 'Dikey Katla', nx: 1, ny: 0, d: cx };
  }
  if (kind === 'horizontal') {
    return { id: 'horizontal', label: 'Yatay Katla', nx: 0, ny: 1, d: cy };
  }
  if (kind === 'diag_tl_br') {
    const nx = -Math.SQRT1_2;
    const ny = Math.SQRT1_2;
    return { id: 'diag_tl_br', label: 'Köşegen ↘', nx, ny, d: nx * cx + ny * cy };
  }
  if (kind === 'diag_tr_bl') {
    const nx = Math.SQRT1_2;
    const ny = Math.SQRT1_2;
    return { id: 'diag_tr_bl', label: 'Köşegen ↙', nx, ny, d: nx * cx + ny * cy };
  }
  return null;
}

export function makeCutShape(shapeType, cx, cy, size = 0.2) {
  if (shapeType === 'square') {
    return [
      [cx - size, cy - size],
      [cx + size, cy - size],
      [cx + size, cy + size],
      [cx - size, cy + size],
    ];
  }
  if (shapeType === 'diamond') {
    return [
      [cx, cy - size * 1.2],
      [cx + size * 1.1, cy],
      [cx, cy + size * 1.2],
      [cx - size * 1.1, cy],
    ];
  }
  if (shapeType === 'triangle') {
    return [
      [cx, cy - size * 1.15],
      [cx + size * 1.1, cy + size * 0.9],
      [cx - size * 1.1, cy + size * 0.9],
    ];
  }
  const pts = [];
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * size, cy + Math.sin(a) * size]);
  }
  return pts;
}

export function reflectPolygon(poly, fold) {
  if (!fold) return poly;
  return poly.map((p) => reflectPointAcrossFold(p, fold)).reverse();
}

export function computeHolesAtUnfoldCount(folds, cuts, unfoldCount) {
  const targetDepth = Math.max(0, folds.length - unfoldCount);
  let result = [];

  for (const cut of cuts) {
    // If cut was made deeper than current unfolded depth, reflect it back up to targetDepth
    let clipped = cut.poly;
    const activeAtCut = folds.slice(0, cut.foldDepth);
    for (const f of activeAtCut) {
      clipped = clipPolygonByFold(clipped, f);
    }
    if (clipped.length < 3) continue;

    let polys = [clipped];
    for (let i = activeAtCut.length - 1; i >= targetDepth; i--) {
      const f = activeAtCut[i];
      const nextPolys = [];
      for (const p of polys) {
        nextPolys.push(p);
        nextPolys.push(reflectPolygon(p, f));
      }
      polys = nextPolys;
    }

    // Clip to currently visible region if partially folded
    if (targetDepth > 0) {
      const targetFolds = folds.slice(0, targetDepth);
      polys = polys
        .map((p) => {
          let r = p;
          for (const f of targetFolds) r = clipPolygonByFold(r, f);
          return r;
        })
        .filter((p) => p.length >= 3);
    }

    result = result.concat(polys);
  }
  return result;
}

export function computeUnfoldedCuts(folds, cuts) {
  return computeHolesAtUnfoldCount(folds, cuts, folds.length);
}

export function pointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > pt[1] !== yj > pt[1] &&
      pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distanceToPolygon(pt, poly) {
  if (!poly || poly.length < 3) return Infinity;
  if (pointInPolygon(pt, poly)) return 0;
  let minDist = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i];
    const [bx, by] = poly[(i + 1) % poly.length];
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, ((pt[0] - ax) * dx + (pt[1] - ay) * dy) / lenSq)) : 0;
    const d = Math.hypot(pt[0] - (ax + t * dx), pt[1] - (ay + t * dy));
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * Returns grab handles (vertices + edge midpoints) of a polygon for drag-to-fold UX.
 */
export function getFoldHandles(poly) {
  if (!poly || poly.length < 3) return [];
  const handles = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    handles.push({ pt: [a[0], a[1]], kind: 'corner' });
    handles.push({ pt: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], kind: 'edge' });
  }
  return handles;
}

function drawPolygonPath(ctx, poly, toPx) {
  if (!poly || poly.length < 3) return;
  ctx.beginPath();
  const p0 = toPx(poly[0]);
  ctx.moveTo(p0[0], p0[1]);
  for (let i = 1; i < poly.length; i++) {
    const p = toPx(poly[i]);
    ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
}

function getCreaseSegmentInSquare(fold) {
  // Intersect fold line nx*x + ny*y = d with [-1,1]^2
  const pts = [];
  if (Math.abs(fold.ny) > 1e-6) {
    for (const x of [-1, 1]) {
      const y = (fold.d - fold.nx * x) / fold.ny;
      if (y >= -1 - 1e-5 && y <= 1 + 1e-5) pts.push([x, Math.max(-1, Math.min(1, y))]);
    }
  }
  if (Math.abs(fold.nx) > 1e-6) {
    for (const y of [-1, 1]) {
      const x = (fold.d - fold.ny * y) / fold.nx;
      if (x >= -1 - 1e-5 && x <= 1 + 1e-5) pts.push([Math.max(-1, Math.min(1, x)), y]);
    }
  }
  // Deduplicate
  const unique = [];
  for (const p of pts) {
    if (!unique.some((u) => Math.hypot(u[0] - p[0], u[1] - p[1]) < 1e-4)) {
      unique.push(p);
    }
  }
  return unique.length >= 2 ? [unique[0], unique[1]] : null;
}

function getOffscreenLayer(targetCanvas, w, h) {
  let layer = layerCache.get(targetCanvas);
  if (!layer) {
    layer = document.createElement('canvas');
    layerCache.set(targetCanvas, layer);
  }
  if (layer.width !== w) layer.width = w;
  if (layer.height !== h) layer.height = h;
  return layer;
}

/**
 * Renders either folded, partially unfolded, or fully unfolded paper onto a 2D canvas.
 */
export function renderPaperToCanvas(canvas, state, options = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pad = options.padding ?? Math.round(w * 0.1);
  const size = Math.min(w, h) - pad * 2;
  const originX = (w - size) / 2;
  const originY = (h - size) / 2;

  const toPx = ([nx, ny]) => [
    originX + ((nx + 1) / 2) * size,
    originY + ((ny + 1) / 2) * size,
  ];

  ctx.clearRect(0, 0, w, h);

  // Warm craft desk mat
  ctx.fillStyle = '#F5E1C0';
  ctx.fillRect(0, 0, w, h);

  // Numbered 8x8 Squared-Paper Grid aligned with the base square [originX..originX+size]
  const gridCells = 8;
  const step = size / gridCells;
  ctx.strokeStyle = 'rgba(180, 100, 40, 0.22)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= gridCells; i++) {
    const gx = originX + i * step;
    const gy = originY + i * step;
    ctx.beginPath();
    ctx.moveTo(gx, originY - pad * 0.35);
    ctx.lineTo(gx, originY + size + pad * 0.35);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(originX - pad * 0.35, gy);
    ctx.lineTo(originX + size + pad * 0.35, gy);
    ctx.stroke();
  }

  // Coordinate numbers 1..8 along top & left edges (skip on tiny thumbnails if requested)
  if (!options.hideNumbers && w >= 220) {
    ctx.save();
    ctx.fillStyle = '#78350F';
    ctx.font = `900 ${Math.max(11, Math.round(w * 0.028))}px "Nunito", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < gridCells; i++) {
      const label = String(i + 1);
      ctx.fillText(label, originX + (i + 0.5) * step, originY - pad * 0.5);
      ctx.fillText(label, originX - pad * 0.5, originY + (i + 0.5) * step);
    }
    ctx.restore();
  }

  const unfoldCount = state.unfoldCount ?? 0;
  const targetDepth = Math.max(0, state.folds.length - unfoldCount);
  const activeFolds = state.folds.slice(0, targetDepth);
  const baseOutline = getFoldedRegion(activeFolds);
  const paperColor = state.paperColor || '#FFFDF7';

  // Ghost outline of original full square when folded
  if (targetDepth > 0) {
    ctx.save();
    drawPolygonPath(ctx, BASE_SQUARE, toPx);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(45, 27, 14, 0.28)';
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.stroke();
    ctx.restore();
  }

  // Cached offscreen layer for crisp cutout holes
  const layer = getOffscreenLayer(canvas, w, h);
  const lctx = layer.getContext('2d');
  lctx.clearRect(0, 0, w, h);

  lctx.save();
  drawPolygonPath(lctx, baseOutline, toPx);
  lctx.fillStyle = paperColor;
  lctx.fill();
  lctx.restore();

  const holes = computeHolesAtUnfoldCount(state.folds, state.cuts, unfoldCount);
  lctx.save();
  lctx.globalCompositeOperation = 'destination-out';
  for (const hole of holes) {
    drawPolygonPath(lctx, hole, toPx);
    lctx.fill();
  }
  lctx.restore();

  ctx.save();
  ctx.shadowColor = 'rgba(45, 27, 14, 0.25)';
  ctx.shadowBlur = Math.max(4, w * 0.024);
  ctx.shadowOffsetY = Math.max(2, w * 0.01);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  // Crisp paper & cutout borders
  ctx.save();
  drawPolygonPath(ctx, baseOutline, toPx);
  ctx.strokeStyle = '#2D1B0E';
  ctx.lineWidth = Math.max(2, w * 0.0065);
  ctx.stroke();

  ctx.strokeStyle = '#9F1239';
  ctx.lineWidth = Math.max(1.2, w * 0.004);
  for (const hole of holes) {
    drawPolygonPath(ctx, hole, toPx);
    ctx.stroke();
  }
  ctx.restore();

  // Draw crease lines for unfolded layers
  if (unfoldCount > 0) {
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.72)';
    ctx.lineWidth = Math.max(1.5, w * 0.0045);
    for (let i = state.folds.length - unfoldCount; i < state.folds.length; i++) {
      const seg = getCreaseSegmentInSquare(state.folds[i]);
      if (!seg) continue;
      const p1 = toPx(seg[0]);
      const p2 = toPx(seg[1]);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Live drag-to-fold preview
  if (options.dragPreview && options.dragPreview.fold) {
    const { fold, flapPoly, valid } = options.dragPreview;
    if (flapPoly && flapPoly.length >= 3) {
      ctx.save();
      drawPolygonPath(ctx, flapPoly, toPx);
      ctx.fillStyle = valid ? 'rgba(250, 204, 21, 0.55)' : 'rgba(255, 59, 92, 0.28)';
      ctx.fill();
      ctx.strokeStyle = valid ? '#2D1B0E' : '#BE123C';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    const seg = getCreaseSegmentInSquare(fold);
    if (seg) {
      const p1 = toPx(seg[0]);
      const p2 = toPx(seg[1]);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = valid ? '#15803D' : '#BE123C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw grab handles when in fold mode and not unfolded
  if (options.showHandles && unfoldCount === 0) {
    const handles = getFoldHandles(baseOutline);
    ctx.save();
    for (const hObj of handles) {
      const [px, py] = toPx(hObj.pt);
      ctx.beginPath();
      ctx.arc(px, py, hObj.kind === 'corner' ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = hObj.kind === 'corner' ? '#FACC15' : '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#2D1B0E';
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hover scissor cut preview
  if (unfoldCount === 0 && options.hoverPoly && options.hoverPoly.length >= 3) {
    ctx.save();
    drawPolygonPath(ctx, options.hoverPoly, toPx);
    ctx.fillStyle = 'rgba(255, 59, 92, 0.35)';
    ctx.fill();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#FF3B5C';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  return { originX, originY, size };
}
