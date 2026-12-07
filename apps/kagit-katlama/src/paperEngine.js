export const FOLD_DEFS = {
  vertical: {
    id: 'vertical',
    label: 'Dikey Katla',
    dist: ([x]) => x, // keep x <= 0
    reflect: ([x, y]) => [-x, y],
    crease: [[-0, -1], [0, 1]],
  },
  horizontal: {
    id: 'horizontal',
    label: 'Yatay Katla',
    dist: ([, y]) => y, // keep y <= 0
    reflect: ([x, y]) => [x, -y],
    crease: [[-1, 0], [1, 0]],
  },
  diag_tl_br: {
    id: 'diag_tl_br',
    label: 'Köşegen ↘',
    dist: ([x, y]) => y - x, // keep y <= x
    reflect: ([x, y]) => [y, x],
    crease: [[-1, -1], [1, 1]],
  },
  diag_tr_bl: {
    id: 'diag_tr_bl',
    label: 'Köşegen ↙',
    dist: ([x, y]) => x + y, // keep x + y <= 0
    reflect: ([x, y]) => [-y, -x],
    crease: [[-1, 1], [1, -1]],
  },
};

export const CUT_SHAPES = [
  { id: 'triangle', label: 'Üçgen' },
  { id: 'circle', label: 'Daire' },
  { id: 'square', label: 'Kare' },
  { id: 'diamond', label: 'Baklava' },
];

export const CUT_SIZES = [
  { id: 'small', label: 'Küçük', radius: 0.14 },
  { id: 'medium', label: 'Orta', radius: 0.23 },
  { id: 'large', label: 'Büyük', radius: 0.34 },
];

export const BASE_SQUARE = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const EPS = 1e-9;

export function clipPolygonByFold(poly, foldType) {
  const def = FOLD_DEFS[foldType];
  if (!def || poly.length === 0) return [];

  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dA = def.dist(a);
    const dB = def.dist(b);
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

  // Remove consecutive duplicate vertices (e.g. when a vertex lies directly on the fold line)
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
  for (const foldType of folds) {
    region = clipPolygonByFold(region, foldType);
  }
  return region;
}

export function makeCutShape(shapeType, cx, cy, size = 0.22) {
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
  // circle (24-gon)
  const pts = [];
  const steps = 24;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * size, cy + Math.sin(a) * size]);
  }
  return pts;
}

export function reflectPolygon(poly, foldType) {
  const def = FOLD_DEFS[foldType];
  if (!def) return poly;
  // Reverse winding on reflection to keep clean polygon orientation
  return poly.map((p) => def.reflect(p)).reverse();
}

export function computeUnfoldedCuts(folds, cuts) {
  let result = [];
  for (const cut of cuts) {
    // Clip cut polygon to the folded region active when the cut was made
    let clipped = cut.poly;
    const activeFolds = folds.slice(0, cut.foldDepth);
    for (const f of activeFolds) {
      clipped = clipPolygonByFold(clipped, f);
    }
    if (clipped.length < 3) continue;

    let polys = [clipped];
    for (let i = activeFolds.length - 1; i >= 0; i--) {
      const f = activeFolds[i];
      const nextPolys = [];
      for (const p of polys) {
        nextPolys.push(p);
        nextPolys.push(reflectPolygon(p, f));
      }
      polys = nextPolys;
    }
    result = result.concat(polys);
  }
  return result;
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

/**
 * Renders either the folded or unfolded paper (with cutouts and crease lines) to a 2D canvas.
 */
export function renderPaperToCanvas(canvas, state, options = {}) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pad = options.padding ?? Math.round(w * 0.08);
  const size = Math.min(w, h) - pad * 2;
  const originX = (w - size) / 2;
  const originY = (h - size) / 2;

  const toPx = ([nx, ny]) => [
    originX + ((nx + 1) / 2) * size,
    originY + ((ny + 1) / 2) * size,
  ];

  ctx.clearRect(0, 0, w, h);

  // Warm craft desk background behind paper
  ctx.fillStyle = '#F5E1C0';
  ctx.fillRect(0, 0, w, h);

  // Subtle desk grid
  ctx.strokeStyle = 'rgba(180, 110, 50, 0.16)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let gx = originX % step; gx < w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = originY % step; gy < h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const isUnfolded = Boolean(state.unfolded);
  const baseOutline = isUnfolded ? BASE_SQUARE : getFoldedRegion(state.folds);

  // When folded, draw faint dashed ghost outline of the original full square
  if (!isUnfolded && state.folds.length > 0) {
    ctx.save();
    drawPolygonPath(ctx, BASE_SQUARE, toPx);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(45, 27, 14, 0.28)';
    ctx.lineWidth = Math.max(1.5, w * 0.004);
    ctx.stroke();
    ctx.restore();
  }

  // Prepare offscreen layer to punch crisp cutout holes
  const layer = document.createElement('canvas');
  layer.width = w;
  layer.height = h;
  const lctx = layer.getContext('2d');

  // Drop shadow under paper
  lctx.save();
  drawPolygonPath(lctx, baseOutline, toPx);
  lctx.fillStyle = '#FFFDF7';
  lctx.fill();
  lctx.restore();

  // Compute holes
  let holes = [];
  if (isUnfolded) {
    holes = computeUnfoldedCuts(state.folds, state.cuts);
  } else {
    for (const cut of state.cuts) {
      const clipped = getFoldedRegion(state.folds).length >= 3
        ? clipPolygonByList(cut.poly, state.folds)
        : cut.poly;
      if (clipped.length >= 3) holes.push(clipped);
    }
  }

  // Punch holes with destination-out
  lctx.save();
  lctx.globalCompositeOperation = 'destination-out';
  for (const hole of holes) {
    drawPolygonPath(lctx, hole, toPx);
    lctx.fill();
  }
  lctx.restore();

  // Composite paper onto desk
  ctx.save();
  ctx.shadowColor = 'rgba(45, 27, 14, 0.24)';
  ctx.shadowBlur = Math.max(4, w * 0.025);
  ctx.shadowOffsetY = Math.max(2, w * 0.012);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();

  // Crisp outer border & hole borders
  ctx.save();
  drawPolygonPath(ctx, baseOutline, toPx);
  ctx.strokeStyle = '#2D1B0E';
  ctx.lineWidth = Math.max(2, w * 0.007);
  ctx.stroke();

  ctx.strokeStyle = '#9F1239';
  ctx.lineWidth = Math.max(1.2, w * 0.0045);
  for (const hole of holes) {
    drawPolygonPath(ctx, hole, toPx);
    ctx.stroke();
  }
  ctx.restore();

  // Draw crease lines when unfolded (or fold edge indicators)
  if (isUnfolded && state.folds.length > 0) {
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = 'rgba(234, 88, 12, 0.65)';
    ctx.lineWidth = Math.max(1.5, w * 0.005);
    for (const foldType of state.folds) {
      const def = FOLD_DEFS[foldType];
      if (!def) continue;
      const p1 = toPx(def.crease[0]);
      const p2 = toPx(def.crease[1]);
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Hover scissor cut preview
  if (!isUnfolded && options.hoverPoly && options.hoverPoly.length >= 3) {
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

function clipPolygonByList(poly, folds) {
  let res = poly;
  for (const f of folds) {
    res = clipPolygonByFold(res, f);
  }
  return res;
}
