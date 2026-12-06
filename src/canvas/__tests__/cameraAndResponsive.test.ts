import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  centerCameraPan,
  clampCameraPan,
  getInitialZoomForWidth,
  zoomCenteredCameraPan,
} from '../camera';
import { TILE_PX } from '../sprites/pixelSprites';

const VIEWPORTS = [
  { name: 'Desktop 1920x1080', width: 1920, height: 1080 },
  { name: 'Laptop 1366x768', width: 1366, height: 768 },
  { name: 'Tablet Portrait 768x1024', width: 768, height: 1024 },
  { name: 'Mobile 390x844', width: 390, height: 844 },
  { name: 'Small Mobile 360x800', width: 360, height: 800 },
];

const OFFICE_TILES_W = 24;
const OFFICE_TILES_H = 16;
const WORLD_W = OFFICE_TILES_W * TILE_PX; // 576px at 1x
const WORLD_H = OFFICE_TILES_H * TILE_PX; // 384px at 1x

describe('Objective A — Office Camera & Responsive Layout Guardrails', () => {
  it('picks responsive initial zoom and keeps office centered & clamped across all 5 viewports', () => {
    for (const vp of VIEWPORTS) {
      const initialZoom = getInitialZoomForWidth(vp.width);
      if (vp.width < 640) {
        expect(initialZoom).toBe(1);
      } else {
        expect(initialZoom).toBe(2);
      }

      const centered = centerCameraPan(initialZoom, WORLD_W, WORLD_H, vp);
      const clampedCentered = clampCameraPan(centered.x, centered.y, initialZoom, WORLD_W, WORLD_H, vp);
      expect(clampedCentered).toEqual(centered);

      // Extreme off-screen pan drags must remain clamped so office stays reachable
      const farLeft = clampCameraPan(-99999, -99999, initialZoom, WORLD_W, WORLD_H, vp);
      const farRight = clampCameraPan(99999, 99999, initialZoom, WORLD_W, WORLD_H, vp);
      const scaledW = WORLD_W * initialZoom;
      const scaledH = WORLD_H * initialZoom;
      const margin = Math.min(80, vp.width * 0.25, vp.height * 0.25);

      // Right edge of world stays >= margin from left of viewport
      expect(farLeft.x + scaledW).toBeGreaterThanOrEqual(Math.floor(margin));
      expect(farLeft.y + scaledH).toBeGreaterThanOrEqual(Math.floor(margin));
      // Left edge of world stays <= viewport - margin
      expect(farRight.x).toBeLessThanOrEqual(Math.ceil(vp.width - margin));
      expect(farRight.y).toBeLessThanOrEqual(Math.ceil(vp.height - margin));
    }
  });

  it('keeps viewport midpoint world coordinate anchored when zooming in and out', () => {
    const vp = { width: 390, height: 640 };
    const startPan = centerCameraPan(1, WORLD_W, WORLD_H, vp);
    const midWorldX = (vp.width / 2 - startPan.x) / 1;
    const midWorldY = (vp.height / 2 - startPan.y) / 1;

    const zoomedInPan = zoomCenteredCameraPan(startPan, 1, 2, WORLD_W, WORLD_H, vp);
    const afterWorldX = (vp.width / 2 - zoomedInPan.x) / 2;
    const afterWorldY = (vp.height / 2 - zoomedInPan.y) / 2;

    expect(Math.abs(afterWorldX - midWorldX)).toBeLessThan(1.5);
    expect(Math.abs(afterWorldY - midWorldY)).toBeLessThan(1.5);
  });

  it('prevents CSS/layout regressions that previously caused clipping and unreachable overflow', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).not.toMatch(/html,\s*body,\s*#root\s*\{[^}]*overflow:\s*hidden/s);
    expect(css).toContain('overflow-x: hidden');
    expect(css).toContain('scroll-margin-bottom');

    const title = readFileSync(resolve(process.cwd(), 'src/screens/TitleScreen.tsx'), 'utf8');
    expect(title).not.toContain('h-screen w-screen');
    expect(title).toContain('min-h-[100dvh]');
    expect(title).toContain('scrollIntoView');

    const workspace = readFileSync(resolve(process.cwd(), 'src/screens/GameWorkspace.tsx'), 'utf8');
    // Ensure bottom nav uses justify-start on mobile so left buttons cannot clip beyond scrollLeft=0
    expect(workspace).toContain('justify-start md:justify-center');
    expect(workspace).toContain('overflow-x-auto');

    const canvasSrc = readFileSync(resolve(process.cwd(), 'src/canvas/OfficeCanvas.tsx'), 'utf8');
    expect(canvasSrc).toContain('touch-none');
    expect(canvasSrc).toContain('ResizeObserver');
  });
});
