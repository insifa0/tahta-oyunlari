import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EDGE_CONFIG, FACES, NET_PRESETS, getStepProgress, rerootNetTree } from './nets.js';

const THREE_FACE_CAM_POS = new THREE.Vector3(3.6, 3.2, 4.0);
const THREE_FACE_TARGET = new THREE.Vector3(0, 0.45, 0);
const TOP_DOWN_CAM_POS = new THREE.Vector3(0, 7.6, 0.01);
const TOP_DOWN_TARGET = new THREE.Vector3(0, 0, 0);

const DICE_PIPS = {
  1: [[0.5, 0.5]],
  2: [[0.28, 0.28], [0.72, 0.72]],
  3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
  4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
  5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
  6: [[0.3, 0.24], [0.7, 0.24], [0.3, 0.5], [0.7, 0.5], [0.3, 0.76], [0.7, 0.76]],
};

function createFaceTexture(face, labelMode) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = face.color;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 22;
  ctx.strokeRect(22, 22, 468, 468);

  ctx.strokeStyle = '#2D1B0E';
  ctx.lineWidth = 10;
  ctx.strokeRect(6, 6, 500, 500);

  if (labelMode === 'dice') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.roundRect(76, 76, 360, 360, 48);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#2D1B0E';
    ctx.stroke();

    const pips = DICE_PIPS[face.dice] || DICE_PIPS[1];
    ctx.fillStyle = '#2D1B0E';
    for (const [nx, ny] of pips) {
      ctx.beginPath();
      ctx.arc(nx * 512, ny * 512, 29, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (labelMode === 'arrow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(256, 256, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#2D1B0E';
    ctx.stroke();

    ctx.fillStyle = '#2D1B0E';
    ctx.beginPath();
    ctx.moveTo(256, 148);
    ctx.lineTo(340, 246);
    ctx.lineTo(292, 246);
    ctx.lineTo(292, 356);
    ctx.lineTo(220, 356);
    ctx.lineTo(220, 246);
    ctx.lineTo(172, 246);
    ctx.closePath();
    ctx.fill();
  } else if (labelMode !== 'none') {
    const labelText = labelMode === 'number' ? face.number : face.label;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(256, 256, 100, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#2D1B0E';
    ctx.stroke();

    ctx.fillStyle = '#2D1B0E';
    ctx.font =
      labelMode === 'number'
        ? '900 108px "Nunito", "Segoe UI", system-ui, sans-serif'
        : '900 62px "Nunito", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 256, 260);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class CubeNetScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.netId = NET_PRESETS[0].id;
    this.baseFaceId = 'bottom';
    this.foldProgress = 1;
    this.sequential = false;
    this.labelMode = 'name'; // 'name' | 'number' | 'dice' | 'arrow' | 'none'
    this.transparentMode = false;
    this.selectedFaceId = null;
    this.highlightOpposite = false;

    this.hingeNodes = [];
    this.faceMeshes = new Map();
    this.textures = [];
    this.materials = [];
    this.cameraAnim = null;
    this.pointerDownPos = null;
    this.disposed = false;

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._initFloor();
    this._rebuildNet();
    this._bindEvents();
    this._onResize();
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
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
    this.netGroup = new THREE.Group();
    this.scene.add(this.netGroup);

    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    this.camera.position.copy(THREE_FACE_CAM_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(THREE_FACE_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.8;
    this.controls.maxDistance = 14;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraAnim = null;
      this.callbacks.onCameraManualOrbit?.();
    });

    this.tileGeo = new THREE.BoxGeometry(0.985, 0.044, 0.985);
    this.edgeGeo = new THREE.EdgesGeometry(this.tileGeo);
    this.edgeMat = new THREE.LineBasicMaterial({ color: 0x2d1b0e });
    this.anchorRingGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.01, 28);
    this.anchorRingMat = new THREE.MeshBasicMaterial({ color: 0x2d1b0e });
    this.anchorDotGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.014, 28);
    this.anchorDotMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
  }

  _initLights() {
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    this.scene.add(new THREE.HemisphereLight(0xfffbeb, 0xfde68a, 0.6));

    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(6, 10, 7);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xfef3c7, 0.45);
    fill.position.set(-6, 5, -5);
    this.scene.add(fill);
  }

  _initFloor() {
    const floorGeo = new THREE.PlaneGeometry(9, 9);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.025;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(9, 9, 0x92400e, 0xd97706);
    grid.position.y = -0.022;
    if (Array.isArray(grid.material)) {
      grid.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.35;
      });
    } else {
      grid.material.transparent = true;
      grid.material.opacity = 0.35;
    }
    this.scene.add(grid);
  }

  _disposeNetResources() {
    while (this.netGroup.children.length > 0) {
      this.netGroup.remove(this.netGroup.children[0]);
    }
    this.hingeNodes = [];
    this.faceMeshes.clear();
    for (const tex of this.textures) tex.dispose();
    for (const mat of this.materials) mat.dispose();
    this.textures = [];
    this.materials = [];
  }

  _createFaceMesh(faceId) {
    const face = FACES[faceId];
    const tex = createFaceTexture(face, this.labelMode);
    this.textures.push(tex);

    const opacity = this.transparentMode ? 0.48 : 1;
    const sideMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(face.color),
      roughness: 0.4,
      metalness: 0.05,
      transparent: this.transparentMode,
      opacity,
      depthWrite: !this.transparentMode,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.04,
      transparent: this.transparentMode,
      opacity,
      depthWrite: !this.transparentMode,
    });
    this.materials.push(sideMat, faceMat);

    // Both +Y (index 2, unfolded top) and -Y (index 3, closed cube exterior) show faceMat
    const mesh = new THREE.Mesh(this.tileGeo, [
      sideMat,
      sideMat,
      faceMat,
      faceMat,
      sideMat,
      sideMat,
    ]);
    mesh.userData.faceId = faceId;
    mesh.add(new THREE.LineSegments(this.edgeGeo, this.edgeMat));
    this.faceMeshes.set(faceId, mesh);
    return mesh;
  }

  _rebuildNet() {
    this._disposeNetResources();
    const preset = NET_PRESETS.find((p) => p.id === this.netId) || NET_PRESETS[0];
    const treeRoot = rerootNetTree(preset.root, this.baseFaceId);

    const buildNode = (nodeData, parentGroup) => {
      const faceMesh = this._createFaceMesh(nodeData.faceId);
      parentGroup.add(faceMesh);

      for (const child of nodeData.children || []) {
        const cfg = EDGE_CONFIG[child.edge];
        const hingeGroup = new THREE.Group();
        hingeGroup.position.set(cfg.hinge[0], cfg.hinge[1], cfg.hinge[2]);
        parentGroup.add(hingeGroup);

        const childBody = new THREE.Group();
        childBody.position.set(cfg.offset[0], cfg.offset[1], cfg.offset[2]);
        hingeGroup.add(childBody);

        this.hingeNodes.push({
          hingeGroup,
          axis: cfg.axis,
          sign: cfg.sign,
          stepOrder: child.stepOrder,
        });

        buildNode(child, childBody);
      }
    };

    buildNode(treeRoot, this.netGroup);

    const baseMesh = this.faceMeshes.get(this.baseFaceId);
    if (baseMesh) {
      for (const yOffset of [0.025, -0.025]) {
        const ring = new THREE.Mesh(this.anchorRingGeo, this.anchorRingMat);
        ring.position.y = yOffset;
        const dot = new THREE.Mesh(this.anchorDotGeo, this.anchorDotMat);
        dot.position.y = yOffset;
        baseMesh.add(ring);
        baseMesh.add(dot);
      }
    }

    this._applyFoldAngles();
    this._applySelectionHighlight();
  }

  _applyFoldAngles() {
    for (const node of this.hingeNodes) {
      const p = getStepProgress(this.foldProgress, node.stepOrder, this.sequential);
      const angle = node.sign * (Math.PI / 2) * p;
      node.hingeGroup.rotation.set(
        node.axis === 'x' ? angle : 0,
        0,
        node.axis === 'z' ? angle : 0
      );
    }
  }

  _applySelectionHighlight() {
    const oppId =
      this.selectedFaceId && this.highlightOpposite
        ? FACES[this.selectedFaceId].oppositeId
        : null;

    for (const [faceId, mesh] of this.faceMeshes.entries()) {
      const isSelected = faceId === this.selectedFaceId;
      const isOpposite = faceId === oppId;
      const mat = mesh.material[2];
      if (isSelected) {
        mat.emissive.set('#ffffff');
        mat.emissiveIntensity = 0.28;
      } else if (isOpposite) {
        mat.emissive.set('#FACC15');
        mat.emissiveIntensity = 0.42;
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
    }
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      if (!this.pointerDownPos) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      this.pointerDownPos = null;
      if (dist >= 7) return;

      const rect = dom.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      const hits = this.raycaster.intersectObjects(Array.from(this.faceMeshes.values()), false);
      if (hits.length > 0) {
        const faceId = hits[0].object.userData.faceId;
        this.selectFace(faceId);
      } else {
        this.selectFace(null);
      }
    };

    this._handleResize = () => this._onResize();
    dom.addEventListener('pointerdown', this._onPointerDown);
    dom.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('resize', this._handleResize);
  }

  _onResize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  selectFace(faceId) {
    this.selectedFaceId = faceId;
    this.highlightOpposite = false;
    this._applySelectionHighlight();
    this.callbacks.onFaceSelect?.(faceId, false);
  }

  setHighlightOpposite(show) {
    this.highlightOpposite = Boolean(show);
    this._applySelectionHighlight();
    this.callbacks.onFaceSelect?.(this.selectedFaceId, this.highlightOpposite);
  }

  setTransparent(enabled) {
    this.transparentMode = Boolean(enabled);
    for (const mat of this.materials) {
      mat.transparent = this.transparentMode;
      mat.opacity = this.transparentMode ? 0.48 : 1;
      mat.depthWrite = !this.transparentMode;
      mat.needsUpdate = true;
    }
  }

  setNet(netId) {
    this.netId = netId;
    this.baseFaceId = 'bottom';
    this._rebuildNet();
    this.callbacks.onBaseFaceChange?.(this.baseFaceId);
  }

  setBaseFace(faceId) {
    if (!faceId || !FACES[faceId]) return;
    this.baseFaceId = faceId;
    this._rebuildNet();
    this.callbacks.onBaseFaceChange?.(this.baseFaceId);
  }

  setLabelMode(mode) {
    this.labelMode = mode;
    this._rebuildNet();
  }

  setSequential(sequential) {
    this.sequential = Boolean(sequential);
    this._applyFoldAngles();
  }

  setFoldProgress(value) {
    this.foldProgress = Math.max(0, Math.min(1, value));
    this._applyFoldAngles();
  }

  setCameraPreset(preset) {
    const endPos = preset === 'top' ? TOP_DOWN_CAM_POS.clone() : THREE_FACE_CAM_POS.clone();
    const endTarget = preset === 'top' ? TOP_DOWN_TARGET.clone() : THREE_FACE_TARGET.clone();
    this.cameraAnim = {
      startTime: performance.now(),
      duration: 450,
      startPos: this.camera.position.clone(),
      endPos,
      startTarget: this.controls.target.clone(),
      endTarget,
    };
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());

    if (this.cameraAnim) {
      const t = Math.min(1, (performance.now() - this.cameraAnim.startTime) / this.cameraAnim.duration);
      const k = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.cameraAnim.startPos, this.cameraAnim.endPos, k);
      this.controls.target.lerpVectors(this.cameraAnim.startTarget, this.cameraAnim.endTarget, k);
      this.camera.lookAt(this.controls.target);
      if (t >= 1) {
        this.cameraAnim = null;
        this.controls.update();
      }
    } else {
      this.controls.update();
    }

    this.renderer.render(this.scene, this.camera);
  }
}
