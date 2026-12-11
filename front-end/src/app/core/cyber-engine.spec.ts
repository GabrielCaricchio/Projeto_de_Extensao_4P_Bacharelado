import { vi } from 'vitest';
import {
  AnimationLoop,
  CYAN,
  HUBS,
  HUB_BY_ID,
  LIGHT_BLUE,
  LIGHT_RED,
  ORIGINS,
  RED,
  WorldScene,
  accent,
  clamp,
  easeInOut,
  easeOut,
  env,
  isMotionDisabled,
  lerp,
  quad,
  rgba,
  setEngineStaticMode,
  smooth
} from './cyber-engine';

function createMockCanvasContext(): CanvasRenderingContext2D {
  const gradient = { addColorStop: vi.fn() };
  return {
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    rect: vi.fn(),
    arc: vi.fn(),
    quadraticCurveTo: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    setTransform: vi.fn(),
    setLineDash: vi.fn(),
    drawImage: vi.fn(),
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(720 * 284 * 4) })),
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: ''
  } as unknown as CanvasRenderingContext2D;
}

describe('cyber-engine helpers and WorldScene', () => {
  it('computes math, interpolation, and color utilities accurately', () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(4, 0, 10)).toBe(4);

    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(smooth(0)).toBe(0);
    expect(smooth(0.5)).toBe(0.5);
    expect(smooth(1)).toBe(1);

    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);

    expect(quad([0, 0], [5, 10], [10, 0], 0.5)).toEqual([5, 5]);
    expect(accent(0)).toEqual(CYAN);
    expect(accent(1)).toEqual(RED);
    expect(rgba([1, 2, 3], 0.5)).toBe('rgba(1,2,3,0.5)');
    expect(HUB_BY_ID['sp']?.name).toBe('São Paulo');
    expect(HUBS.length).toBeGreaterThan(0);
    expect(ORIGINS.length).toBeGreaterThan(0);
  });

  it('manages animation tasks in AnimationLoop', () => {
    const loop = new AnimationLoop();
    const fn = vi.fn();
    const task = loop.add(fn);
    expect(task.active).toBe(true);

    loop.remove(task);
    loop.stopAll();
    expect(fn).not.toHaveBeenCalled();
  });

  it('projects coordinates, filters origins, spawns arcs, and draws scenes without errors', () => {
    const mockCtx = createMockCanvasContext();
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    try {
      const canvas = document.createElement('canvas');
      Object.defineProperty(canvas, 'clientWidth', { value: 960, configurable: true });
      Object.defineProperty(canvas, 'clientHeight', { value: 540, configurable: true });

      const scene = new WorldScene(canvas, { mode: 'map' });
      const [px, py] = scene.project(0, 0);
      const unproj = scene.unproject(px, py);
      expect(unproj.inside).toBe(true);
      expect(Math.abs(unproj.lon)).toBeLessThan(1);
      expect(Math.abs(unproj.lat)).toBeLessThan(1);

      scene.setFilter('phishing');
      expect(scene.visibleOrigins().every((o) => o.cat === 'phishing')).toBe(true);

      scene.setFilter('all');
      scene.spike(3);
      expect(scene.arcs.length).toBeGreaterThanOrEqual(3);

      scene.pulse();
      expect(scene.ripples.length).toBe(HUBS.length);

      scene.hover = { x: px, y: py };
      scene.draw(0.016, 10, true);
      expect(scene.markerPos.length).toBe(ORIGINS.length);

      const hit = scene.markerAt(scene.markerPos[0].x, scene.markerPos[0].y);
      expect(hit).toEqual(scene.markerPos[0].o);
      expect(scene.markerAt(-9999, -9999)).toBeNull();
    } finally {
      HTMLCanvasElement.prototype.getContext = origGetContext;
    }
  });

  it('switches accent palette in light mode and controls motion state cleanly', () => {
    const mockCtx = createMockCanvasContext();
    const origGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn(() => mockCtx) as unknown as typeof HTMLCanvasElement.prototype.getContext;

    try {
      env.light = true;
      expect(accent(0)).toEqual(LIGHT_BLUE);
      expect(accent(1)).toEqual(LIGHT_RED);

      setEngineStaticMode(true);
      expect(env.staticMode).toBe(true);
      expect(isMotionDisabled()).toBe(true);

      const canvas = document.createElement('canvas');
      Object.defineProperty(canvas, 'clientWidth', { value: 960, configurable: true });
      Object.defineProperty(canvas, 'clientHeight', { value: 540, configurable: true });

      const scene = new WorldScene(canvas, { mode: 'hero' });
      scene.draw(0.016, 10, true);
      expect(scene.markerPos.length).toBe(ORIGINS.length);
    } finally {
      env.light = false;
      setEngineStaticMode(false);
      HTMLCanvasElement.prototype.getContext = origGetContext;
    }
  });
});
