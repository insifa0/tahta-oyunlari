import {
  DICE_COLOR_ID,
  DICE_FACE_BY_VIEW,
  GRID_SIZE,
  GRID_MIN,
  GRID_MAX,
  Y_MIN,
  Y_MAX,
  VIEW_MAP,
  VIEWS,
} from './constants.js';

/**
 * Generates a canonical map key for integer cube coordinates.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {string}
 */
export function cubeKey(x, y, z) {
  return `${x},${y},${z}`;
}

/**
 * Parses a canonical cube key back into integer coordinates.
 * @param {string} key
 * @returns {{ x: number, y: number, z: number }}
 */
export function parseCubeKey(key) {
  const [x, y, z] = key.split(',').map(Number);
  return { x, y, z };
}

/**
 * Checks whether integer coordinates lie inside the 7x7x7 build volume.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {boolean}
 */
export function isWithinBounds(x, y, z) {
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    Number.isInteger(z) &&
    x >= GRID_MIN &&
    x <= GRID_MAX &&
    z >= GRID_MIN &&
    z <= GRID_MAX &&
    y >= Y_MIN &&
    y <= Y_MAX
  );
}

const VIEW_MAPPERS = {
  front: (x, y, z) => ({ col: x + 3, row: 6 - y, depth: 3 - z }),
  back: (x, y, z) => ({ col: 3 - x, row: 6 - y, depth: z + 3 }),
  right: (x, y, z) => ({ col: 3 - z, row: 6 - y, depth: 3 - x }),
  left: (x, y, z) => ({ col: z + 3, row: 6 - y, depth: x + 3 }),
  top: (x, y, z) => ({ col: x + 3, row: z + 3, depth: 6 - y }),
  bottom: (x, y, z) => ({ col: x + 3, row: 3 - z, depth: y }),
};

/**
 * Computes an orthographic 2D projection of the cube map for one of the 6 cardinal views.
 * Keeps the closest cube color per cell and tracks stacked cube counts along the sightline.
 * @param {Map<string, { x: number, y: number, z: number, color: string }>} cubesMap
 * @param {string} viewId
 */
export function computeProjection(cubesMap, viewId) {
  const view = VIEW_MAP[viewId];
  const mapCoords = VIEW_MAPPERS[viewId];
  if (!view || !mapCoords) {
    throw new Error(`Unknown viewId: ${viewId}`);
  }

  const cells = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null)
  );

  for (const cube of cubesMap.values()) {
    const { col, row, depth } = mapCoords(cube.x, cube.y, cube.z);
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
      continue;
    }
    const diceFace = cube.color === DICE_COLOR_ID ? DICE_FACE_BY_VIEW[viewId] : null;
    const cellColor = diceFace ? diceFace.color : cube.color;
    const cellPips = diceFace ? diceFace.pips : null;

    const existing = cells[row][col];
    if (!existing) {
      cells[row][col] = { color: cellColor, depth, count: 1, pips: cellPips };
    } else {
      existing.count += 1;
      if (depth < existing.depth) {
        existing.color = cellColor;
        existing.depth = depth;
        existing.pips = cellPips;
      }
    }
  }

  let visibleCount = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (cells[r][c]) visibleCount += 1;
    }
  }

  return {
    viewId,
    rows: GRID_SIZE,
    cols: GRID_SIZE,
    cells,
    visibleCount,
    axisLabels: view.axisLabels,
  };
}

/**
 * Computes projections for all 6 cardinal directions.
 * @param {Map<string, { x: number, y: number, z: number, color: string }>} cubesMap
 */
export function computeAllProjections(cubesMap) {
  const result = {};
  for (const view of VIEWS) {
    result[view.id] = computeProjection(cubesMap, view.id);
  }
  return result;
}
