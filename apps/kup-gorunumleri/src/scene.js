import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { COLORS, DICE_COLOR_ID, DICE_FACES, GRID_MAX, GRID_MIN, GRID_SIZE, Y_MAX, Y_MIN } from './constants.js';
import { cubeKey, isWithinBounds } from './projections.js';

const ISO_POS = new THREE.Vector3(8.5, 7.5, 10.5);
const ISO_TARGET = new THREE.Vector3(0, 1.4, 0);
const CARDINAL_TARGET = new THREE.Vector3(0, 2.5, 0);
const CARDINAL_DIST = 14.5;
const ORTHO_HALF_HEIGHT = 4.9;
const MAX_HISTORY = 60;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const PIP_COORDS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
  6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
};

function createDiceFaceTexture(colorHex, pips) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base face color
  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, size, size);

  // Crisp inner border for toybox look
  ctx.strokeStyle = 'rgba(45, 27, 14, 0.28)';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  // Subtle top highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(14, 14, size - 28, 22);

  // Dice pips
  const coords = PIP_COORDS[pips] || [];
  const radius = size * 0.095;
  for (const [nx, ny] of coords) {
    const cx = nx * size;
    const cy = ny * size;

    ctx.beginPath();
    ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = '#2D1B0E';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createBadgeTexture(text, bgColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = h / 2;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle outer glow/shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;

  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.arc(pad + w - r, pad + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(pad + r, pad + h);
  ctx.arc(pad + r, pad + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.restore();

  // Crisp dark-cocoa Toybox border
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#2D1B0E';
  ctx.stroke();

  // Label text
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 72px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 3);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export class CubeScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.cubes = new Map();
    this.meshes = new Map();
    this.popAnimations = new Map();

    this.history = [];
    this.historyIndex = -1;

    this.mode = 'add'; // 'add' | 'delete'
    this.activeColor = COLORS[0].hex;
    this.activeView = 'iso';
    this.orthoLocked = false;
    this.isOrtho = false;

    this.cameraAnim = null;
    this.pointerDownPos = null;
    this.pointerDownButton = 0;
    this.disposed = false;

    this._initRenderer();
    this._initScene();
    this._initCamerasAndControls();
    this._initLights();
    this._initFloorAndBadges();
    this._initHoverHelpers();
    this._bindEvents();

    this._onResize();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.cubeGroup = new THREE.Group();
    this.scene.add(this.cubeGroup);

    this.sharedBoxGeo = new THREE.BoxGeometry(0.996, 0.996, 0.996);
    this.sharedEdgeGeo = new THREE.EdgesGeometry(this.sharedBoxGeo);
    this.sharedEdgeMat = new THREE.LineBasicMaterial({
      color: 0x2d1b0e,
      transparent: true,
      opacity: 0.68,
    });
    this.materialCache = new Map();
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
  }

  _initCamerasAndControls() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;

    this.perspCamera = new THREE.PerspectiveCamera(38, aspect, 0.1, 120);
    this.perspCamera.position.copy(ISO_POS);
    this.perspCamera.up.set(0, 1, 0);

    this.orthoCamera = new THREE.OrthographicCamera(
      -ORTHO_HALF_HEIGHT * aspect,
      ORTHO_HALF_HEIGHT * aspect,
      ORTHO_HALF_HEIGHT,
      -ORTHO_HALF_HEIGHT,
      0.1,
      120
    );
    this.orthoCamera.position.copy(ISO_POS);
    this.orthoCamera.up.set(0, 1, 0);

    this.activeCamera = this.perspCamera;

    this.controls = new OrbitControls(this.activeCamera, this.renderer.domElement);
    this.controls.target.copy(ISO_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 28;
    this.controls.minPolarAngle = 0.001;
    this.controls.maxPolarAngle = Math.PI - 0.001;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel any ongoing camera animation on user drag
      this.cameraAnim = null;

      // If user starts orbiting from a cardinal view and ortho isn't locked, switch back to perspective seamlessly
      if (this.isOrtho && !this.orthoLocked) {
        this.perspCamera.position.copy(this.orthoCamera.position);
        this.perspCamera.quaternion.copy(this.orthoCamera.quaternion);
        this._switchCamera(false);
      }

      if (this.activeView !== 'iso') {
        this.activeView = 'iso';
        this.callbacks.onViewChange?.('iso', this.isOrtho);
      }
    });
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xfffbeb, 0xfde68a, 0.65);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.92);
    keyLight.position.set(10, 16, 12);
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xfef3c7, 0.45);
    fillLight.position.set(-10, 8, -10);
    this.scene.add(fillLight);

    // Bottom upward fill light so cube undersides remain bright and legible in 'Alt' view
    const bottomLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
    bottomLight.position.set(3, -12, 4);
    this.scene.add(bottomLight);
  }

  _initFloorAndBadges() {
    // Warm frosted cream glass floor so cubes are clearly visible from underneath ('Alt' view)
    const floorGeo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.position.y = 0;
    this.scene.add(this.floorMesh);

    // Invisible raycast plane for floor cube placement
    const rayGeo = new THREE.PlaneGeometry(GRID_SIZE, GRID_SIZE);
    rayGeo.rotateX(-Math.PI / 2);
    this.floorRaycastMesh = new THREE.Mesh(
      rayGeo,
      new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
    );
    this.floorRaycastMesh.position.y = 0;
    this.scene.add(this.floorRaycastMesh);

    // 7x7 warm amber/cocoa grid lines
    const grid = new THREE.GridHelper(GRID_SIZE, GRID_SIZE, 0x92400e, 0xd97706);
    grid.position.y = 0.004;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.45;
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.45;
    }
    this.scene.add(grid);

    // Outer frame border
    const half = GRID_SIZE / 2;
    const borderPoints = [
      new THREE.Vector3(-half, 0.008, -half),
      new THREE.Vector3(half, 0.008, -half),
      new THREE.Vector3(half, 0.008, half),
      new THREE.Vector3(-half, 0.008, half),
    ];
    const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints);
    const borderMat = new THREE.LineBasicMaterial({ color: 0x78350f, transparent: true, opacity: 0.85 });
    this.scene.add(new THREE.LineLoop(borderGeo, borderMat));

    // 4 Directional Pill Badges on the floor (double-sided so visible from above and below)
    const badgeSpecs = [
      { text: 'ÖN', color: '#FF3B5C', pos: [0, 0.015, 4.35], rotY: 0 },
      { text: 'ARKA', color: '#8B5CF6', pos: [0, 0.015, -4.35], rotY: 0 },
      { text: 'SAĞ', color: '#10B981', pos: [4.35, 0.015, 0], rotY: Math.PI / 2 },
      { text: 'SOL', color: '#F59E0B', pos: [-4.35, 0.015, 0], rotY: -Math.PI / 2 },
    ];

    this.badgeTextures = [];
    for (const spec of badgeSpecs) {
      const tex = createBadgeTexture(spec.text, spec.color);
      this.badgeTextures.push(tex);
      const geo = new THREE.PlaneGeometry(2.1, 0.72);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = -Math.PI / 2;
      mesh.rotation.y = spec.rotY;
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      this.scene.add(mesh);
    }
  }

  _initHoverHelpers() {
    // Ghost cube preview for add mode
    const ghostMat = new THREE.MeshStandardMaterial({
      color: this.activeColor,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.ghostMesh = new THREE.Mesh(this.sharedBoxGeo, ghostMat);
    this.ghostMesh.visible = false;
    this.scene.add(this.ghostMesh);

    // Red highlight wireframe for delete mode
    const deleteBoxGeo = new THREE.BoxGeometry(1.03, 1.03, 1.03);
    const deleteEdges = new THREE.EdgesGeometry(deleteBoxGeo);
    deleteBoxGeo.dispose();
    this.deleteHighlight = new THREE.LineSegments(
      deleteEdges,
      new THREE.LineBasicMaterial({ color: 0xff3b5c })
    );
    this.deleteHighlight.visible = false;
    this.scene.add(this.deleteHighlight);
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      this._updateHover(e.clientX, e.clientY);
    };

    this._onPointerLeave = () => {
      this._hideHoverHelpers();
    };

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerDownButton = e.button;
    };

    this._onPointerUp = (e) => {
      if (!this.pointerDownPos) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      const dist = Math.hypot(dx, dy);
      const button = this.pointerDownButton;
      this.pointerDownPos = null;

      if (dist >= 7) return; // Dragged to orbit, ignore click

      if (button === 2) {
        // Right-click quick delete
        this._handleInteract(e.clientX, e.clientY, 'delete');
      } else if (button === 0) {
        this._handleInteract(e.clientX, e.clientY, this.mode);
      }

      if (e.pointerType === 'touch') {
        this._hideHoverHelpers();
      } else {
        this._updateHover(e.clientX, e.clientY);
      }
    };

    this._onContextMenu = (e) => {
      e.preventDefault();
    };

    this._handleResize = () => this._onResize();

    dom.addEventListener('pointermove', this._onPointerMove);
    dom.addEventListener('pointerleave', this._onPointerLeave);
    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
    dom.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('resize', this._handleResize);
  }

  _onResize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;

    this.perspCamera.aspect = aspect;
    this.perspCamera.updateProjectionMatrix();

    this.orthoCamera.left = -ORTHO_HALF_HEIGHT * aspect;
    this.orthoCamera.right = ORTHO_HALF_HEIGHT * aspect;
    this.orthoCamera.top = ORTHO_HALF_HEIGHT;
    this.orthoCamera.bottom = -ORTHO_HALF_HEIGHT;
    this.orthoCamera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);
  }

  _getMaterial(hex) {
    let mat = this.materialCache.get(hex);
    if (!mat) {
      if (hex === DICE_COLOR_ID) {
        mat = DICE_FACES.map((face) => {
          const map = createDiceFaceTexture(face.color, face.pips);
          return new THREE.MeshStandardMaterial({
            map,
            roughness: 0.35,
            metalness: 0.05,
          });
        });
      } else {
        mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(hex),
          roughness: 0.35,
          metalness: 0.05,
        });
      }
      this.materialCache.set(hex, mat);
    }
    return mat;
  }

  _updatePointerNDC(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  _raycastTarget(clientX, clientY) {
    this._updatePointerNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNDC, this.activeCamera);

    const cubeMeshes = Array.from(this.meshes.values());
    const cubeHits = this.raycaster.intersectObjects(cubeMeshes, false);

    if (cubeHits.length > 0) {
      const hit = cubeHits[0];
      const { x, y, z } = hit.object.userData;
      const normal = hit.face.normal.clone();
      const nx = Math.round(normal.x);
      const ny = Math.round(normal.y);
      const nz = Math.round(normal.z);
      return {
        type: 'cube',
        hitCoords: { x, y, z },
        placeCoords: { x: x + nx, y: y + ny, z: z + nz },
      };
    }

    const floorHits = this.raycaster.intersectObject(this.floorRaycastMesh, false);
    if (floorHits.length > 0) {
      const pt = floorHits[0].point;
      const gx = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(pt.x)));
      const gz = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(pt.z)));
      return {
        type: 'floor',
        hitCoords: null,
        placeCoords: { x: gx, y: Y_MIN, z: gz },
      };
    }

    return null;
  }

  _hideHoverHelpers() {
    this.ghostMesh.visible = false;
    this.deleteHighlight.visible = false;
    this.renderer.domElement.style.cursor = 'grab';
  }

  _updateHover(clientX, clientY) {
    const hit = this._raycastTarget(clientX, clientY);
    if (!hit) {
      this._hideHoverHelpers();
      return;
    }

    if (this.mode === 'add') {
      this.deleteHighlight.visible = false;
      const { x, y, z } = hit.placeCoords;
      if (isWithinBounds(x, y, z) && !this.cubes.has(cubeKey(x, y, z))) {
        this.ghostMesh.material.color.set(this.activeColor === DICE_COLOR_ID ? '#f59e0b' : this.activeColor);
        this.ghostMesh.position.set(x, y + 0.5, z);
        this.ghostMesh.visible = true;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.ghostMesh.visible = false;
        this.renderer.domElement.style.cursor = 'grab';
      }
    } else {
      this.ghostMesh.visible = false;
      if (hit.type === 'cube') {
        const { x, y, z } = hit.hitCoords;
        this.deleteHighlight.position.set(x, y + 0.5, z);
        this.deleteHighlight.visible = true;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.deleteHighlight.visible = false;
        this.renderer.domElement.style.cursor = 'grab';
      }
    }
  }

  _handleInteract(clientX, clientY, actionMode) {
    const hit = this._raycastTarget(clientX, clientY);
    if (!hit) return;

    if (actionMode === 'add') {
      const { x, y, z } = hit.placeCoords;
      if (!isWithinBounds(x, y, z)) return;
      const key = cubeKey(x, y, z);
      if (this.cubes.has(key)) return;

      this._addCubeInternal(x, y, z, this.activeColor, true);
      this._pushHistory();
      this.callbacks.onCubeAdded?.({ x, y, z, color: this.activeColor });
      this._notifyState();
    } else if (actionMode === 'delete') {
      if (hit.type !== 'cube') return;
      const { x, y, z } = hit.hitCoords;
      const key = cubeKey(x, y, z);
      if (!this.cubes.has(key)) return;

      this._removeCubeInternal(key);
      this._pushHistory();
      this.callbacks.onCubeRemoved?.({ x, y, z });
      this._notifyState();
    }
  }

  _addCubeInternal(x, y, z, color, animate = false) {
    const key = cubeKey(x, y, z);
    this.cubes.set(key, { x, y, z, color });

    const mesh = new THREE.Mesh(this.sharedBoxGeo, this._getMaterial(color));
    mesh.position.set(x, y + 0.5, z);
    mesh.userData = { x, y, z, key };

    const edges = new THREE.LineSegments(this.sharedEdgeGeo, this.sharedEdgeMat);
    mesh.add(edges);

    this.cubeGroup.add(mesh);
    this.meshes.set(key, mesh);

    if (animate) {
      mesh.scale.setScalar(0.15);
      this.popAnimations.set(key, { mesh, startTime: performance.now(), duration: 180 });
    }
  }

  _removeCubeInternal(key) {
    this.cubes.delete(key);
    this.popAnimations.delete(key);
    const mesh = this.meshes.get(key);
    if (mesh) {
      this.cubeGroup.remove(mesh);
      this.meshes.delete(key);
    }
  }

  _applySnapshot(snapshot) {
    for (const key of Array.from(this.meshes.keys())) {
      this._removeCubeInternal(key);
    }
    for (const item of snapshot) {
      if (isWithinBounds(item.x, item.y, item.z)) {
        this._addCubeInternal(item.x, item.y, item.z, item.color, false);
      }
    }
  }

  _serializeCubes() {
    return Array.from(this.cubes.values()).map((c) => ({
      x: c.x,
      y: c.y,
      z: c.z,
      color: c.color,
    }));
  }

  _pushHistory() {
    const snapshot = this._serializeCubes();
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snapshot);
    if (this.history.length > MAX_HISTORY) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
  }

  _notifyState() {
    this.callbacks.onStateChange?.({
      cubes: this.cubes,
      count: this.cubes.size,
      canUndo: this.historyIndex > 0,
      canRedo: this.historyIndex < this.history.length - 1,
    });
  }

  loadCubes(cubeList, resetHistory = true) {
    this._applySnapshot(cubeList);
    if (resetHistory) {
      this.history = [this._serializeCubes()];
      this.historyIndex = 0;
    } else {
      this._pushHistory();
    }
    this._hideHoverHelpers();
    this._notifyState();
  }

  clear() {
    if (this.cubes.size === 0) return;
    this._applySnapshot([]);
    this._pushHistory();
    this._hideHoverHelpers();
    this._notifyState();
  }

  undo() {
    if (this.historyIndex <= 0) return false;
    this.historyIndex -= 1;
    this._applySnapshot(this.history[this.historyIndex]);
    this._hideHoverHelpers();
    this._notifyState();
    return true;
  }

  redo() {
    if (this.historyIndex >= this.history.length - 1) return false;
    this.historyIndex += 1;
    this._applySnapshot(this.history[this.historyIndex]);
    this._hideHoverHelpers();
    this._notifyState();
    return true;
  }

  setMode(mode) {
    this.mode = mode === 'delete' ? 'delete' : 'add';
    this._hideHoverHelpers();
  }

  setColor(hex) {
    this.activeColor = hex;
    this.ghostMesh.material.color.set(hex === DICE_COLOR_ID ? '#f59e0b' : hex);
  }

  _switchCamera(useOrtho) {
    this.isOrtho = useOrtho;
    const nextCam = useOrtho ? this.orthoCamera : this.perspCamera;
    if (this.activeCamera !== nextCam) {
      nextCam.position.copy(this.activeCamera.position);
      nextCam.up.set(0, 1, 0);
      this.activeCamera = nextCam;
      this.controls.object = nextCam;
      this.controls.update();
    }
  }

  setOrthoLocked(locked) {
    this.orthoLocked = Boolean(locked);
    if (this.orthoLocked) {
      this._switchCamera(true);
    } else if (this.activeView === 'iso') {
      this._switchCamera(false);
    }
    this.callbacks.onViewChange?.(this.activeView, this.isOrtho);
  }

  setView(viewId) {
    let endPos;
    let endTarget;
    let useOrtho;

    if (viewId === 'iso') {
      endPos = ISO_POS.clone();
      endTarget = ISO_TARGET.clone();
      useOrtho = this.orthoLocked;
    } else {
      useOrtho = true;
      endTarget = CARDINAL_TARGET.clone();
      const cy = CARDINAL_TARGET.y;
      switch (viewId) {
        case 'front':
          endPos = new THREE.Vector3(0, cy, CARDINAL_DIST);
          break;
        case 'back':
          endPos = new THREE.Vector3(0, cy, -CARDINAL_DIST);
          break;
        case 'right':
          endPos = new THREE.Vector3(CARDINAL_DIST, cy, 0);
          break;
        case 'left':
          endPos = new THREE.Vector3(-CARDINAL_DIST, cy, 0);
          break;
        case 'top':
          endPos = new THREE.Vector3(0, cy + CARDINAL_DIST, 0.001);
          break;
        case 'bottom':
          endPos = new THREE.Vector3(0, cy - CARDINAL_DIST, 0.001);
          break;
        default:
          return;
      }
    }

    this._switchCamera(useOrtho);
    if (useOrtho) {
      this.orthoCamera.zoom = 1;
      this.orthoCamera.updateProjectionMatrix();
    }
    this.activeView = viewId;

    this.cameraAnim = {
      startTime: performance.now(),
      duration: 420,
      startPos: this.activeCamera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
    };

    this.callbacks.onViewChange?.(viewId, this.isOrtho);
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());

    const now = performance.now();

    // Update cube pop-in animations
    for (const [key, anim] of this.popAnimations.entries()) {
      const t = Math.min(1, (now - anim.startTime) / anim.duration);
      const scale = t >= 1 ? 1 : 0.15 + 0.85 * easeOutBack(t);
      anim.mesh.scale.setScalar(scale);
      if (t >= 1) {
        this.popAnimations.delete(key);
      }
    }

    // Update smooth camera transition
    if (this.cameraAnim) {
      const t = Math.min(1, (now - this.cameraAnim.startTime) / this.cameraAnim.duration);
      const k = easeOutCubic(t);

      this.activeCamera.position.lerpVectors(this.cameraAnim.startPos, this.cameraAnim.endPos, k);
      this.controls.target.lerpVectors(this.cameraAnim.startTarget, this.cameraAnim.endTarget, k);
      this.activeCamera.up.set(0, 1, 0);
      this.activeCamera.lookAt(this.controls.target);

      if (t >= 1) {
        this.cameraAnim = null;
        this.controls.update();
      }
    } else {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.activeCamera);
  }

  dispose() {
    this.disposed = true;
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this._onPointerMove);
    dom.removeEventListener('pointerleave', this._onPointerLeave);
    dom.removeEventListener('pointerdown', this._onPointerDown);
    dom.removeEventListener('pointerup', this._onPointerUp);
    dom.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('resize', this._handleResize);
    this.controls.dispose();
    this.sharedBoxGeo.dispose();
    this.sharedEdgeGeo.dispose();
    this.sharedEdgeMat.dispose();
    for (const mat of this.materialCache.values()) {
      mat.dispose();
    }
    for (const tex of this.badgeTextures) {
      tex.dispose();
    }
    this.renderer.dispose();
  }
}
