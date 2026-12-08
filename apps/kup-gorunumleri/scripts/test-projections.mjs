import assert from 'node:assert/strict';
import { computeAllProjections, computeProjection, cubeKey } from '../src/projections.js';

function makeMap(items) {
  const map = new Map();
  for (const item of items) {
    map.set(cubeKey(item.x, item.y, item.z), { ...item });
  }
  return map;
}

// Asymmetric multi-layer test structure:
// 1) Front-left column at (-2, 0, 2) red, (-2, 1, 2) yellow
// 2) Occluded behind (-2, 0, 2): (-2, 0, -1) green (should be hidden from front, visible from back/left/top/bottom)
// 3) Floating overhang at (1, 2, 0) pink, with (1, 3, 0) blue right above it (so top sees blue, bottom sees pink!)
// 4) Ground cube at (2, 0, -2) orange
const cubes = makeMap([
  { x: -2, y: 0, z: 2, color: '#ff5c6c' },
  { x: -2, y: 1, z: 2, color: '#facc15' },
  { x: -2, y: 0, z: -1, color: '#4ade80' },
  { x: 1, y: 2, z: 0, color: '#f472b6' },
  { x: 1, y: 3, z: 0, color: '#00d4ff' },
  { x: 2, y: 0, z: -2, color: '#fb923c' },
]);

const all = computeAllProjections(cubes);

// Front (+Z): col = x + 3, row = 6 - y
// (-2,0,2) and (-2,0,-1) share col=1, row=6; (-2,0,2) is closer (depth 1 < 4), so color is red and count=2
assert.equal(all.front.cells[6][1].color, '#ff5c6c');
assert.equal(all.front.cells[6][1].count, 2);
// (-2,1,2) -> col=1, row=5 -> yellow
assert.equal(all.front.cells[5][1].color, '#facc15');
// (1,2,0) -> col=4, row=4 -> pink
assert.equal(all.front.cells[4][4].color, '#f472b6');
// (1,3,0) -> col=4, row=3 -> blue
assert.equal(all.front.cells[3][4].color, '#00d4ff');
// (2,0,-2) -> col=5, row=6 -> orange
assert.equal(all.front.cells[6][5].color, '#fb923c');
assert.equal(all.front.visibleCount, 5);

// Back (-Z): col = 3 - x, row = 6 - y
// (-2,0,-1) is closer to back than (-2,0,2), so col=5, row=6 is green with count=2
assert.equal(all.back.cells[6][5].color, '#4ade80');
assert.equal(all.back.cells[6][5].count, 2);
// (2,0,-2) -> col=1, row=6 -> orange
assert.equal(all.back.cells[6][1].color, '#fb923c');
assert.equal(all.back.visibleCount, 5);

// Right (+X): col = 3 - z, row = 6 - y
// (2,0,-2) -> col=5, row=6 -> orange (x=2 is closest to +X)
assert.equal(all.right.cells[6][5].color, '#fb923c');
// (1,2,0) -> col=3, row=4 -> pink; (1,3,0) -> col=3, row=3 -> blue
assert.equal(all.right.cells[4][3].color, '#f472b6');
assert.equal(all.right.cells[3][3].color, '#00d4ff');
// (-2,0,2) -> col=1, row=6 -> red
assert.equal(all.right.cells[6][1].color, '#ff5c6c');
assert.equal(all.right.visibleCount, 6);

// Left (-X): col = z + 3, row = 6 - y
// (-2,0,2) -> col=5, row=6 -> red; (-2,0,-1) -> col=2, row=6 -> green
assert.equal(all.left.cells[6][5].color, '#ff5c6c');
assert.equal(all.left.cells[6][2].color, '#4ade80');
assert.equal(all.left.visibleCount, 6);

// Top (+Y): col = x + 3, row = z + 3
// At (1,*,0): col=4, row=3 -> top sees blue (y=3), count=2
assert.equal(all.top.cells[3][4].color, '#00d4ff');
assert.equal(all.top.cells[3][4].count, 2);
// At (-2,*,2): col=1, row=5 -> top sees yellow (y=1), count=2
assert.equal(all.top.cells[5][1].color, '#facc15');
assert.equal(all.top.cells[5][1].count, 2);
assert.equal(all.top.visibleCount, 4);

// Bottom (-Y): col = x + 3, row = 3 - z
// At (1,*,0): col=4, row=3 -> bottom sees pink (y=2), count=2 (different from top!)
assert.equal(all.bottom.cells[3][4].color, '#f472b6');
assert.equal(all.bottom.cells[3][4].count, 2);
// At (-2,*,2): col=1, row=1 -> bottom sees red (y=0), count=2 (different from top!)
assert.equal(all.bottom.cells[1][1].color, '#ff5c6c');
assert.equal(all.bottom.cells[1][1].count, 2);
assert.equal(all.bottom.visibleCount, 4);

// Check empty map produces 0 visibleCount
const emptyProj = computeProjection(new Map(), 'front');
assert.equal(emptyProj.visibleCount, 0);

// Check 6-face dice cube projections show distinct face colors & pips per view
const diceMap = new Map([[cubeKey(0, 0, 0), { x: 0, y: 0, z: 0, color: 'dice' }]]);
const diceAll = computeAllProjections(diceMap);
assert.equal(diceAll.front.cells[6][3].pips, 1);
assert.equal(diceAll.back.cells[6][3].pips, 6);
assert.equal(diceAll.right.cells[6][3].pips, 3);
assert.equal(diceAll.left.cells[6][3].pips, 4);
assert.equal(diceAll.top.cells[3][3].pips, 2);
assert.equal(diceAll.bottom.cells[3][3].pips, 5);
assert.notEqual(diceAll.front.cells[6][3].color, diceAll.right.cells[6][3].color);

console.log('All 6-view projection unit tests passed!');
