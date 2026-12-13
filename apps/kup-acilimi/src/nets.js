export const FACES = {
  bottom: { id: 'bottom', label: 'ALT', number: '1', dice: 1, color: '#06B6D4', oppositeId: 'top' },
  front: { id: 'front', label: 'ÖN', number: '2', dice: 2, color: '#FF3B5C', oppositeId: 'back' },
  right: { id: 'right', label: 'SAĞ', number: '3', dice: 3, color: '#22C55E', oppositeId: 'left' },
  back: { id: 'back', label: 'ARKA', number: '4', dice: 5, color: '#8B5CF6', oppositeId: 'front' },
  left: { id: 'left', label: 'SOL', number: '5', dice: 4, color: '#F59E0B', oppositeId: 'right' },
  top: { id: 'top', label: 'ÜST', number: '6', dice: 6, color: '#FACC15', oppositeId: 'bottom' },
};

export const EDGE_CONFIG = {
  S: { hinge: [0, 0, 0.5], offset: [0, 0, 0.5], axis: 'x', sign: -1 },
  N: { hinge: [0, 0, -0.5], offset: [0, 0, -0.5], axis: 'x', sign: 1 },
  E: { hinge: [0.5, 0, 0], offset: [0.5, 0, 0], axis: 'z', sign: 1 },
  W: { hinge: [-0.5, 0, 0], offset: [-0.5, 0, 0], axis: 'z', sign: -1 },
};

export const NET_PRESETS = [
  // 1-4-1 Nets (6)
  {
    id: 'cross',
    name: '1. Haç (+) (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'top', edge: 'S', stepOrder: 5, children: [] }] },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [] },
        { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
        { faceId: 'left', edge: 'W', stepOrder: 4, children: [] },
      ],
    },
  },
  {
    id: 't_shape',
    name: '2. T-Şekli (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'top', edge: 'S', stepOrder: 5, children: [] }] },
        {
          faceId: 'back',
          edge: 'N',
          stepOrder: 2,
          children: [
            { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
            { faceId: 'left', edge: 'W', stepOrder: 4, children: [] },
          ],
        },
      ],
    },
  },
  {
    id: 'net_141_c',
    name: '3. Kayık Haç (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'top', edge: 'S', stepOrder: 5, children: [] }] },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [{ faceId: 'left', edge: 'W', stepOrder: 4, children: [] }] },
        { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
      ],
    },
  },
  {
    id: 'net_141_d',
    name: '4. Uzun P (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        {
          faceId: 'front',
          edge: 'S',
          stepOrder: 1,
          children: [
            { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
            { faceId: 'top', edge: 'S', stepOrder: 5, children: [] },
          ],
        },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [{ faceId: 'left', edge: 'W', stepOrder: 4, children: [] }] },
      ],
    },
  },
  {
    id: 'net_141_e',
    name: '5. Uzun Z (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        {
          faceId: 'front',
          edge: 'S',
          stepOrder: 1,
          children: [
            { faceId: 'top', edge: 'S', stepOrder: 4, children: [{ faceId: 'right', edge: 'E', stepOrder: 5, children: [] }] },
          ],
        },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [{ faceId: 'left', edge: 'W', stepOrder: 3, children: [] }] },
      ],
    },
  },
  {
    id: 'net_141_f',
    name: '6. İleri T (1-4-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        {
          faceId: 'front',
          edge: 'S',
          stepOrder: 1,
          children: [
            { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
            { faceId: 'top', edge: 'S', stepOrder: 5, children: [] },
          ],
        },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [] },
        { faceId: 'left', edge: 'W', stepOrder: 4, children: [] },
      ],
    },
  },
  // 2-3-1 Nets (3)
  {
    id: 'net_231_a',
    name: '7. Basamaklı (2-3-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'left', edge: 'W', stepOrder: 3, children: [] }] },
        {
          faceId: 'back',
          edge: 'N',
          stepOrder: 2,
          children: [{ faceId: 'right', edge: 'E', stepOrder: 4, children: [{ faceId: 'top', edge: 'N', stepOrder: 5, children: [] }] }],
        },
      ],
    },
  },
  {
    id: 'net_231_b',
    name: '8. Köşeli (2-3-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [] },
        {
          faceId: 'back',
          edge: 'N',
          stepOrder: 2,
          children: [
            { faceId: 'left', edge: 'W', stepOrder: 3, children: [] },
            { faceId: 'right', edge: 'E', stepOrder: 4, children: [{ faceId: 'top', edge: 'N', stepOrder: 5, children: [] }] },
          ],
        },
      ],
    },
  },
  {
    id: 'net_231_c',
    name: '9. Çengel (2-3-1)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [] },
        { faceId: 'left', edge: 'W', stepOrder: 2, children: [] },
        {
          faceId: 'back',
          edge: 'N',
          stepOrder: 3,
          children: [{ faceId: 'right', edge: 'E', stepOrder: 4, children: [{ faceId: 'top', edge: 'N', stepOrder: 5, children: [] }] }],
        },
      ],
    },
  },
  // 2-2-2 Net (1)
  {
    id: 'stairs',
    name: '10. Merdiven (2-2-2)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'left', edge: 'W', stepOrder: 3, children: [] }] },
        {
          faceId: 'right',
          edge: 'E',
          stepOrder: 2,
          children: [{ faceId: 'back', edge: 'N', stepOrder: 4, children: [{ faceId: 'top', edge: 'E', stepOrder: 5, children: [] }] }],
        },
      ],
    },
  },
  // 3-3 Net (1)
  {
    id: 'net_33',
    name: '11. İkili Sıra (3-3)',
    valid: true,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'back', edge: 'N', stepOrder: 1, children: [] },
        {
          faceId: 'front',
          edge: 'S',
          stepOrder: 2,
          children: [
            {
              faceId: 'right',
              edge: 'E',
              stepOrder: 3,
              children: [
                {
                  faceId: 'top',
                  edge: 'S',
                  stepOrder: 4,
                  children: [{ faceId: 'left', edge: 'S', stepOrder: 5, children: [] }],
                },
              ],
            },
          ],
        },
      ],
    },
  },
  // 2 Invalid "Tuzak" Nets
  {
    id: 'invalid_u',
    name: 'Tuzak 1: U-Çakışma (Küp Olmaz)',
    valid: false,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [{ faceId: 'top', edge: 'E', stepOrder: 5, children: [] }] },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [] },
        { faceId: 'right', edge: 'E', stepOrder: 3, children: [] },
        { faceId: 'left', edge: 'W', stepOrder: 4, children: [] },
      ],
    },
  },
  {
    id: 'invalid_2x3',
    name: 'Tuzak 2: 2×3 Blok (Küp Olmaz)',
    valid: false,
    root: {
      faceId: 'bottom',
      children: [
        { faceId: 'front', edge: 'S', stepOrder: 1, children: [] },
        { faceId: 'back', edge: 'N', stepOrder: 2, children: [] },
        {
          faceId: 'right',
          edge: 'E',
          stepOrder: 3,
          children: [
            { faceId: 'top', edge: 'N', stepOrder: 4, children: [] },
            { faceId: 'left', edge: 'S', stepOrder: 5, children: [] },
          ],
        },
      ],
    },
  },
];

export function getStepProgress(foldProgress, stepOrder, sequential) {
  if (!sequential) return foldProgress;
  const totalSteps = 5;
  const start = (stepOrder - 1) / totalSteps;
  const span = 1 / totalSteps;
  return Math.max(0, Math.min(1, (foldProgress - start) / span));
}

function rotatePoint(p, axis, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const [x, y, z] = p;
  if (axis === 'x') {
    return [x, y * c - z * s, y * s + z * c];
  }
  return [x * c - y * s, x * s + y * c, z];
}

function composeTransform(parentOrigin, parentBasis, edge, angle) {
  const cfg = EDGE_CONFIG[edge];
  const worldHinge = [
    parentOrigin[0] + cfg.hinge[0] * parentBasis[0][0] + cfg.hinge[1] * parentBasis[1][0] + cfg.hinge[2] * parentBasis[2][0],
    parentOrigin[1] + cfg.hinge[0] * parentBasis[0][1] + cfg.hinge[1] * parentBasis[1][1] + cfg.hinge[2] * parentBasis[2][1],
    parentOrigin[2] + cfg.hinge[0] * parentBasis[0][2] + cfg.hinge[1] * parentBasis[1][2] + cfg.hinge[2] * parentBasis[2][2],
  ];

  const rotAngle = cfg.sign * angle;
  const localEx = rotatePoint([1, 0, 0], cfg.axis, rotAngle);
  const localEy = rotatePoint([0, 1, 0], cfg.axis, rotAngle);
  const localEz = rotatePoint([0, 0, 1], cfg.axis, rotAngle);

  const transformVec = (v) => [
    v[0] * parentBasis[0][0] + v[1] * parentBasis[1][0] + v[2] * parentBasis[2][0],
    v[0] * parentBasis[0][1] + v[1] * parentBasis[1][1] + v[2] * parentBasis[2][1],
    v[0] * parentBasis[0][2] + v[1] * parentBasis[1][2] + v[2] * parentBasis[2][2],
  ];

  const nextBasis = [transformVec(localEx), transformVec(localEy), transformVec(localEz)];
  const rotatedOffset = rotatePoint(cfg.offset, cfg.axis, rotAngle);
  const worldOffset = transformVec(rotatedOffset);

  const nextOrigin = [
    worldHinge[0] + worldOffset[0],
    worldHinge[1] + worldOffset[1],
    worldHinge[2] + worldOffset[2],
  ];

  return { origin: nextOrigin, basis: nextBasis };
}

export const OPPOSITE_EDGE = {
  N: 'S',
  S: 'N',
  E: 'W',
  W: 'E',
};

/**
 * Re-roots a net tree so that `baseFaceId` becomes the stationary ground root
 * and all other faces fold around it in BFS order (stepOrder 1..5).
 */
export function rerootNetTree(rootNode, baseFaceId = 'bottom') {
  if (!baseFaceId || rootNode.faceId === baseFaceId) {
    return rootNode;
  }

  const adj = new Map();
  function addEdge(from, to, edge) {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from).push({ faceId: to, edge });
  }

  function buildGraph(node) {
    if (!adj.has(node.faceId)) adj.set(node.faceId, []);
    for (const child of node.children || []) {
      addEdge(node.faceId, child.faceId, child.edge);
      addEdge(child.faceId, node.faceId, OPPOSITE_EDGE[child.edge]);
      buildGraph(child);
    }
  }
  buildGraph(rootNode);

  if (!adj.has(baseFaceId)) {
    return rootNode;
  }

  const newRoot = { faceId: baseFaceId, children: [] };
  const visited = new Set([baseFaceId]);
  const queue = [newRoot];
  let stepOrder = 1;

  while (queue.length > 0) {
    const curr = queue.shift();
    for (const nb of adj.get(curr.faceId) || []) {
      if (visited.has(nb.faceId)) continue;
      visited.add(nb.faceId);
      const childNode = {
        faceId: nb.faceId,
        edge: nb.edge,
        stepOrder: stepOrder++,
        children: [],
      };
      curr.children.push(childNode);
      queue.push(childNode);
    }
  }

  return newRoot;
}

export function computeFaceCenters(netId, foldProgress, sequential = false, baseFaceId = 'bottom') {
  const preset = NET_PRESETS.find((n) => n.id === netId);
  if (!preset) throw new Error(`Unknown netId: ${netId}`);

  const treeRoot = rerootNetTree(preset.root, baseFaceId);
  const result = {};
  const identityBasis = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  function visit(node, origin, basis) {
    result[node.faceId] = origin;
    for (const child of node.children || []) {
      const p = getStepProgress(foldProgress, child.stepOrder, sequential);
      const angle = (Math.PI / 2) * p;
      const next = composeTransform(origin, basis, child.edge, angle);
      visit(child, next.origin, next.basis);
    }
  }

  visit(treeRoot, [0, 0, 0], identityBasis);
  return result;
}
