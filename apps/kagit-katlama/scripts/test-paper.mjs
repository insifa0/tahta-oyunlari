import assert from 'node:assert/strict';
import {
  clipPolygonByFold,
  computeUnfoldedCuts,
  getFoldedRegion,
  makeCutShape,
} from '../src/paperEngine.js';

// 1) Vertical + Horizontal folds clip [-1,1]^2 into top-left quadrant [-1,0] x [-1,0]
const regionVH = getFoldedRegion(['vertical', 'horizontal']);
assert.equal(regionVH.length, 4);
for (const [x, y] of regionVH) {
  assert.ok(x <= 1e-9 && x >= -1 - 1e-9, `Expected x in [-1,0], got ${x}`);
  assert.ok(y <= 1e-9 && y >= -1 - 1e-9, `Expected y in [-1,0], got ${y}`);
}

// 2) Single cut inside [-1,0] x [-1,0] produces 4 symmetric cutouts when unfolded
const cutSquare = makeCutShape('square', -0.5, -0.5, 0.15);
const unfolded4 = computeUnfoldedCuts(['vertical', 'horizontal'], [
  { foldDepth: 2, poly: cutSquare },
]);
assert.equal(unfolded4.length, 4);

// Check centers of the 4 unfolded squares lie in all 4 quadrants
const centers = unfolded4.map((poly) => {
  const sx = poly.reduce((acc, p) => acc + p[0], 0) / poly.length;
  const sy = poly.reduce((acc, p) => acc + p[1], 0) / poly.length;
  return `${sx > 0 ? '+' : '-'}${sy > 0 ? '+' : '-'}`;
});
assert.deepEqual(new Set(centers), new Set(['--', '-+', '+-', '++']));

// 3) Diagonal fold clips square into triangle (3 vertices)
const diagRegion = getFoldedRegion(['diag_tl_br']);
assert.equal(diagRegion.length, 3);

// 4) Clipping a square straddling x=0 keeps only x <= 0
const straddle = makeCutShape('square', 0, -0.5, 0.2);
const clipped = clipPolygonByFold(straddle, 'vertical');
assert.ok(clipped.length >= 4);
for (const [x] of clipped) {
  assert.ok(x <= 1e-9, `Clipped vertex x should be <= 0, got ${x}`);
}

console.log('All paper folding & symmetry unit tests passed!');
