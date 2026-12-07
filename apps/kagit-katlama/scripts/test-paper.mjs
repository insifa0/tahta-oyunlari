import assert from 'node:assert/strict';
import {
  BASE_SQUARE,
  clipPolygonByFold,
  computeUnfoldedCuts,
  createAdaptiveQuickFold,
  createBisectorFold,
  getFoldedRegion,
  makeCutShape,
  validateFold,
} from '../src/paperEngine.js';

// 1) Adaptive vertical + horizontal folds clip [-1,1]^2 into [-1,0] x [-1,0]
const vFold = createAdaptiveQuickFold(BASE_SQUARE, 'vertical');
const regionV = getFoldedRegion([vFold]);
assert.equal(validateFold(regionV, createAdaptiveQuickFold(regionV, 'vertical')), true); // now folds at x=-0.5!

const hFold = createAdaptiveQuickFold(regionV, 'horizontal');
const regionVH = getFoldedRegion([vFold, hFold]);
assert.equal(regionVH.length, 4);
for (const [x, y] of regionVH) {
  assert.ok(x <= 1e-9 && x >= -1 - 1e-9);
  assert.ok(y <= 1e-9 && y >= -1 - 1e-9);
}

// 2) Duplicate exact same fold fails validateFold
assert.equal(validateFold(regionV, vFold), false);

// 3) 3 sequential folds (vertical, horizontal, vertical-half) produce 8 symmetric cutouts
const vHalf = createAdaptiveQuickFold(regionVH, 'vertical');
assert.ok(validateFold(regionVH, vHalf));
const cut3 = makeCutShape('square', -0.75, -0.5, 0.08);
const unfolded8 = computeUnfoldedCuts([vFold, hFold, vHalf], [
  { foldDepth: 3, poly: cut3 },
]);
assert.equal(unfolded8.length, 8);

// 4) Dragging bottom-right corner [1,1] onto top-left [-1,-1] produces diag_tl_br fold
const bisector = createBisectorFold([1, 1], [-1, -1]);
assert.ok(bisector);
const diagRegion = getFoldedRegion([bisector]);
assert.equal(diagRegion.length, 3);

// 5) Clipping straddling square
const straddle = makeCutShape('square', 0, -0.5, 0.2);
const clipped = clipPolygonByFold(straddle, vFold);
assert.ok(clipped.length >= 4);
for (const [x] of clipped) {
  assert.ok(x <= 1e-9);
}

console.log('All drag-fold & multi-layer symmetry unit tests passed!');
