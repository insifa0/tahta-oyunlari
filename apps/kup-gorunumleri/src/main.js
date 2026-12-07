import './styles.css';
import { PRESETS } from './presets.js';
import { computeAllProjections } from './projections.js';
import { CubeScene } from './scene.js';
import { CubeUI } from './ui.js';
import {
  playPlace,
  playRemove,
  playReveal,
  playViewSwitch,
  setMuted,
} from './sound.js';

function init() {
  const root = document.getElementById('app');
  if (!root) return;

  let scene = null;

  const ui = new CubeUI(root, {
    onSelectPreset(presetId) {
      const preset = PRESETS.find((p) => p.id === presetId);
      if (!preset || !scene) return;
      scene.loadCubes(preset.cubes, true);
      playViewSwitch();
    },
    onSelectView(viewId) {
      if (!scene) return;
      scene.setView(viewId);
      playViewSwitch();
    },
    onToggleOrtho() {
      if (!scene) return;
      scene.setOrthoLocked(!scene.orthoLocked);
      playViewSwitch();
    },
    onChangeMode(mode) {
      if (!scene) return;
      scene.setMode(mode);
      ui.updateState({ mode });
    },
    onChangeColor(hex) {
      if (!scene) return;
      scene.setColor(hex);
      if (scene.mode !== 'add') {
        scene.setMode('add');
      }
      ui.updateState({ color: hex, mode: 'add' });
    },
    onUndo() {
      if (!scene) return;
      if (scene.undo()) playRemove();
    },
    onRedo() {
      if (!scene) return;
      if (scene.redo()) playPlace();
    },
    onClear() {
      if (!scene) return;
      scene.clear();
      playRemove();
    },
    onToggleMute(muted) {
      setMuted(muted);
    },
    onRevealView() {
      playReveal();
    },
  });

  scene = new CubeScene(ui.getCanvasMount(), {
    onStateChange({ cubes, count, canUndo, canRedo }) {
      const projections = computeAllProjections(cubes);
      ui.updateState({ count, canUndo, canRedo, projections });
    },
    onViewChange(activeView, isOrtho) {
      ui.updateState({
        activeView,
        isOrtho,
        orthoLocked: scene ? scene.orthoLocked : false,
      });
    },
    onCubeAdded() {
      playPlace();
    },
    onCubeRemoved() {
      playRemove();
    },
  });

  const defaultPreset = PRESETS[0];
  scene.loadCubes(defaultPreset.cubes, true);
}

init();
