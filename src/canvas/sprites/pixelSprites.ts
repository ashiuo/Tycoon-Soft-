import {
  Direction,
  Employee,
  FloorType,
  FurnitureType,
  TileStructure,
  WallMaterialType,
} from '../../types';
import { EmployeeVisualState } from '../effects/employeeAnimator';

export const TILE_PX = 24;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

const floorCache = new Map<string, HTMLCanvasElement>();
const furnCache = new Map<string, HTMLCanvasElement>();

export function getFloorSprite(floor: FloorType, variant: number): HTMLCanvasElement {
  const key = `${floor}_${variant % 2}`;
  const cached = floorCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(TILE_PX, TILE_PX);

  if (floor === 'outside') {
    px(ctx, 0, 0, 24, 24, '#36593a');
    px(ctx, 0, 0, 24, 1, '#3d6341');
    if (variant % 2 === 0) {
      px(ctx, 4, 6, 1, 2, '#47734b');
      px(ctx, 6, 7, 1, 1, '#47734b');
      px(ctx, 16, 17, 1, 2, '#2d4b30');
    } else {
      px(ctx, 14, 5, 1, 2, '#47734b');
      px(ctx, 7, 18, 2, 1, '#2d4b30');
    }
  } else if (floor === 'wood') {
    px(ctx, 0, 0, 24, 24, '#8d6242');
    for (let y = 0; y < 24; y += 6) {
      px(ctx, 0, y, 24, 1, '#734e33');
      px(ctx, 0, y + 1, 24, 1, '#9d704d');
    }
    px(ctx, variant % 2 === 0 ? 11 : 6, 0, 1, 6, '#734e33');
    px(ctx, variant % 2 === 0 ? 4 : 16, 6, 1, 6, '#734e33');
    px(ctx, variant % 2 === 0 ? 18 : 9, 12, 1, 6, '#734e33');
    px(ctx, variant % 2 === 0 ? 8 : 20, 18, 1, 6, '#734e33');
  } else if (floor === 'carpet') {
    px(ctx, 0, 0, 24, 24, '#3a4659');
    px(ctx, 0, 0, 24, 1, '#414f64');
    px(ctx, 0, 0, 1, 24, '#414f64');
    px(ctx, 23, 0, 1, 24, '#313b4b');
    px(ctx, 0, 23, 24, 1, '#313b4b');
    if (variant % 2 === 0) {
      px(ctx, 6, 6, 1, 1, '#48576e');
      px(ctx, 17, 14, 1, 1, '#48576e');
    }
  } else if (floor === 'tile') {
    px(ctx, 0, 0, 12, 12, '#cbd5e1');
    px(ctx, 12, 12, 12, 12, '#cbd5e1');
    px(ctx, 12, 0, 12, 12, '#b6c2d2');
    px(ctx, 0, 12, 12, 12, '#b6c2d2');
    px(ctx, 0, 0, 24, 1, '#94a3b8');
    px(ctx, 0, 0, 1, 24, '#94a3b8');
  } else if (floor === 'linoleum') {
    px(ctx, 0, 0, 24, 24, '#b8b09c');
    px(ctx, 0, 0, 24, 1, '#a59d89');
    px(ctx, 0, 0, 1, 24, '#a59d89');
    px(ctx, 5, 5, 2, 1, '#d1cab8');
    px(ctx, 14, 10, 1, 2, '#968f7b');
    px(ctx, 8, 18, 2, 1, '#968f7b');
    if (variant % 2 === 1) {
      px(ctx, 18, 6, 1, 1, '#d1cab8');
    }
  } else if (floor === 'brick_tile') {
    px(ctx, 0, 0, 24, 24, '#9a4e36');
    for (let y = 0; y < 24; y += 8) {
      px(ctx, 0, y, 24, 1, '#753927');
      px(ctx, 0, y + 1, 24, 1, '#ad5b41');
    }
    px(ctx, variant % 2 === 0 ? 11 : 5, 0, 1, 8, '#753927');
    px(ctx, variant % 2 === 0 ? 4 : 17, 8, 1, 8, '#753927');
    px(ctx, variant % 2 === 0 ? 15 : 10, 16, 1, 8, '#753927');
  } else if (floor === 'terrazzo') {
    px(ctx, 0, 0, 24, 24, '#d8d4ca');
    px(ctx, 0, 23, 24, 1, '#bab4a6');
    px(ctx, 23, 0, 1, 24, '#bab4a6');
    px(ctx, 4, 5, 2, 2, '#64748b');
    px(ctx, 14, 7, 2, 1, '#b45309');
    px(ctx, 8, 16, 2, 2, '#475569');
    px(ctx, 18, 18, 2, 1, '#94a3b8');
    if (variant % 2 === 0) {
      px(ctx, 11, 12, 1, 1, '#d97706');
    }
  } else if (floor === 'acoustic_panel_floor') {
    px(ctx, 0, 0, 24, 24, '#2d3748');
    px(ctx, 0, 0, 24, 1, '#3b485e');
    px(ctx, 0, 23, 24, 1, '#1f2733');
    for (let x = 2; x < 22; x += 4) {
      px(ctx, x, 3, 2, 18, variant % 2 === 0 ? '#364256' : '#313c4f');
    }
  } else if (floor === 'premium_parquet') {
    px(ctx, 0, 0, 24, 24, '#a66b38');
    px(ctx, 0, 0, 12, 12, '#b57842');
    px(ctx, 12, 12, 12, 12, '#b57842');
    px(ctx, 0, 0, 24, 1, '#7a4b23');
    px(ctx, 12, 0, 1, 24, '#7a4b23');
    px(ctx, 0, 12, 24, 1, '#7a4b23');
    px(ctx, 4, 4, 4, 1, '#c98b52');
    px(ctx, 16, 16, 4, 1, '#c98b52');
  } else if (floor === 'glass_tile') {
    px(ctx, 0, 0, 24, 24, '#1e3a5f');
    px(ctx, 1, 1, 22, 22, '#284b7a');
    px(ctx, 0, 0, 24, 1, '#38bdf8');
    px(ctx, 0, 0, 1, 24, '#38bdf8');
    px(ctx, 4, 4, 6, 1, '#7dd3fc');
    px(ctx, 14, 16, 5, 1, '#7dd3fc');
  } else {
    px(ctx, 0, 0, 24, 24, '#646d7a');
    px(ctx, 0, 23, 24, 1, '#525a66');
    px(ctx, 23, 0, 1, 24, '#525a66');
    px(ctx, 5, 8, 2, 1, '#717b89');
    px(ctx, 15, 16, 1, 1, '#525a66');
  }

  floorCache.set(key, c);
  return c;
}

function getWallPalette(material: WallMaterialType): {
  cap: string;
  capTrim: string;
  face: string;
  faceHighlight: string;
  base: string;
  brickMortar?: boolean;
  glass?: boolean;
} {
  switch (material) {
    case 'brick':
      return {
        cap: '#45261e',
        capTrim: '#63372c',
        face: '#a14635',
        faceHighlight: '#bf5945',
        base: '#6e2e22',
        brickMortar: true,
      };
    case 'wood_panel':
      return {
        cap: '#3b2416',
        capTrim: '#573621',
        face: '#9c6644',
        faceHighlight: '#b57b55',
        base: '#5e3b24',
      };
    case 'metal':
      return {
        cap: '#1e293b',
        capTrim: '#475569',
        face: '#94a3b8',
        faceHighlight: '#cbd5e1',
        base: '#475569',
      };
    case 'glass_partition':
      return {
        cap: '#0f172a',
        capTrim: '#38bdf8',
        face: '#60a5fa',
        faceHighlight: '#bae6fd',
        base: '#334155',
        glass: true,
      };
    default:
      return {
        cap: '#293241',
        capTrim: '#3d4a5d',
        face: '#d8d2c7',
        faceHighlight: '#ece7de',
        base: '#b5ada0',
      };
  }
}

export function drawStructureTile(
  ctx: CanvasRenderingContext2D,
  xPx: number,
  yPx: number,
  structure: TileStructure,
  wallMaterial: WallMaterialType = 'drywall'
) {
  if (structure === 'none') return;
  const pal = getWallPalette(wallMaterial);

  if (structure === 'wall') {
    px(ctx, xPx, yPx + 24, 24, 3, 'rgba(0,0,0,0.24)');
    px(ctx, xPx, yPx, 24, 14, pal.cap);
    px(ctx, xPx, yPx, 24, 2, pal.capTrim);
    px(ctx, xPx, yPx + 14, 24, 10, pal.face);
    px(ctx, xPx, yPx + 22, 24, 2, pal.base);
    px(ctx, xPx, yPx + 14, 24, 1, pal.faceHighlight);

    if (pal.brickMortar) {
      px(ctx, xPx, yPx + 18, 24, 1, pal.base);
      px(ctx, xPx + 7, yPx + 15, 1, 3, pal.base);
      px(ctx, xPx + 17, yPx + 19, 1, 3, pal.base);
    } else if (pal.glass) {
      px(ctx, xPx + 2, yPx + 4, 20, 17, '#7dd3fc');
      px(ctx, xPx + 4, yPx + 6, 5, 12, '#e0f2fe');
      px(ctx, xPx + 11, yPx + 2, 2, 20, '#334155');
    } else if (wallMaterial === 'wood_panel') {
      for (let rx = 4; rx < 22; rx += 5) {
        px(ctx, xPx + rx, yPx + 15, 1, 7, pal.base);
      }
    } else if (wallMaterial === 'metal') {
      px(ctx, xPx + 2, yPx + 16, 20, 1, '#e2e8f0');
      px(ctx, xPx + 11, yPx + 15, 1, 7, '#64748b');
    }
  } else if (structure === 'window') {
    px(ctx, xPx, yPx + 24, 24, 3, 'rgba(0,0,0,0.18)');
    px(ctx, xPx, yPx, 24, 10, pal.cap);
    px(ctx, xPx, yPx + 10, 24, 14, pal.face);
    px(ctx, xPx + 3, yPx + 7, 18, 12, '#60a5fa');
    px(ctx, xPx + 4, yPx + 8, 16, 10, '#93c5fd');
    px(ctx, xPx + 11, yPx + 7, 2, 12, '#334155');
    px(ctx, xPx + 5, yPx + 9, 4, 2, '#e0f2fe');
    px(ctx, xPx + 14, yPx + 9, 3, 2, '#e0f2fe');
    px(ctx, xPx + 2, yPx + 19, 20, 2, '#94a3b8');
  } else if (structure === 'door') {
    px(ctx, xPx, yPx + 18, 24, 6, '#9c6b3f');
    px(ctx, xPx, yPx + 18, 24, 1, '#c48f5a');
    px(ctx, xPx, yPx + 2, 3, 22, '#5c3c22');
    px(ctx, xPx + 21, yPx + 2, 3, 22, '#5c3c22');
    px(ctx, xPx + 3, yPx + 4, 4, 16, '#7c4f2b');
    px(ctx, xPx + 4, yPx + 5, 2, 14, '#946239');
    px(ctx, xPx + 6, yPx + 12, 1, 2, '#fbbf24');
  }
}

function drawComputerMonitor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  eraTier: 'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual',
  accentColor = '#38bdf8'
) {
  if (eraTier === 'retro_crt') {
    px(ctx, x, y, 10, 8, '#e2dcc8');
    px(ctx, x + 1, y + 1, 8, 6, '#1e293b');
    px(ctx, x + 2, y + 2, 6, 4, '#166534');
    px(ctx, x + 3, y + 3, 4, 1, '#4ade80');
    px(ctx, x + 3, y + 8, 4, 1, '#94a3b8');
  } else if (eraTier === 'beige_tower') {
    px(ctx, x, y, 10, 8, '#cbd5e1');
    px(ctx, x + 1, y + 1, 8, 6, '#0f172a');
    px(ctx, x + 2, y + 2, 6, 4, '#0284c7');
    px(ctx, x + 2, y + 3, 3, 1, '#bae6fd');
  } else if (eraTier === 'flat_lcd') {
    px(ctx, x, y + 1, 11, 7, '#1e293b');
    px(ctx, x + 1, y + 2, 9, 5, accentColor);
    px(ctx, x + 2, y + 3, 5, 1, '#e0f2fe');
    px(ctx, x + 4, y + 8, 3, 1, '#475569');
  } else {
    px(ctx, x - 2, y + 1, 7, 6, '#0f172a');
    px(ctx, x - 1, y + 2, 5, 4, accentColor);
    px(ctx, x + 6, y + 1, 7, 6, '#0f172a');
    px(ctx, x + 7, y + 2, 5, 4, '#22d3ee');
    px(ctx, x + 4, y + 7, 3, 1, '#475569');
  }
}

function drawChairOffset(ctx: CanvasRenderingContext2D, direction: Direction, wPx: number, hPx: number, chairColor = '#334155') {
  if (direction === 0) {
    px(ctx, Math.floor(wPx / 2) - 4, hPx - 8, 8, 5, chairColor);
    px(ctx, Math.floor(wPx / 2) - 3, hPx - 9, 6, 3, '#475569');
  } else if (direction === 1) {
    px(ctx, 2, Math.floor(hPx / 2) - 4, 5, 8, chairColor);
    px(ctx, 3, Math.floor(hPx / 2) - 3, 3, 6, '#475569');
  } else if (direction === 2) {
    px(ctx, Math.floor(wPx / 2) - 4, 2, 8, 5, chairColor);
    px(ctx, Math.floor(wPx / 2) - 3, 2, 6, 3, '#475569');
  } else {
    px(ctx, wPx - 7, Math.floor(hPx / 2) - 4, 5, 8, chairColor);
    px(ctx, wPx - 6, Math.floor(hPx / 2) - 3, 3, 6, '#475569');
  }
}

export function getFurnitureSprite(
  type: FurnitureType,
  direction: Direction,
  widthTiles: number,
  heightTiles: number,
  eraTier: 'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual'
): HTMLCanvasElement {
  const rotated = direction === 1 || direction === 3;
  const wTiles = rotated ? heightTiles : widthTiles;
  const hTiles = rotated ? widthTiles : heightTiles;
  const wPx = wTiles * TILE_PX;
  const hPx = hTiles * TILE_PX;
  const key = `${type}_${direction}_${eraTier}`;
  const cached = furnCache.get(key);
  if (cached) return cached;

  const [c, ctx] = makeCanvas(wPx, hPx);

  px(ctx, 2, hPx - 3, wPx - 4, 2, 'rgba(0,0,0,0.28)');

  switch (type) {
    case 'dev_desk':
    case 'design_desk':
    case 'art_station':
    case 'qa_rig':
    case 'research_terminal':
    case 'standing_desk':
    case 'drafting_table': {
      const deskTop =
        type === 'design_desk' || type === 'drafting_table'
          ? '#c08457'
          : type === 'art_station'
          ? '#d6d3d1'
          : type === 'research_terminal' || type === 'standing_desk'
          ? '#94a3b8'
          : '#b07b4f';
      const deskSide =
        type === 'art_station' || type === 'research_terminal' || type === 'standing_desk'
          ? '#475569'
          : '#7c5233';

      if (type !== 'standing_desk') {
        drawChairOffset(
          ctx,
          direction,
          wPx,
          hPx,
          type === 'qa_rig' ? '#1e3a8a' : '#334155'
        );
      } else {
        // Anti-fatigue mat instead of chair
        px(ctx, 6, 16, 12, 5, '#1e293b');
        px(ctx, 7, 17, 10, 3, '#334155');
      }

      if (direction === 1 || direction === 3) {
        const dx = direction === 1 ? 8 : 2;
        px(ctx, dx, 3, 14, 18, deskSide);
        px(ctx, dx, 2, 14, 16, deskTop);
        px(ctx, dx + 1, 3, 12, 1, 'rgba(255,255,255,0.22)');
      } else {
        const dy = direction === 2 ? 7 : 4;
        px(ctx, 2, dy + 1, 20, 11, deskSide);
        px(ctx, 2, dy, 20, 9, deskTop);
        px(ctx, 3, dy + 1, 18, 1, 'rgba(255,255,255,0.22)');
      }

      if (type === 'drafting_table') {
        // Slanted blueprint paper + ruler
        px(ctx, 5, 5, 14, 8, '#eff6ff');
        px(ctx, 6, 6, 12, 6, '#bfdbfe');
        px(ctx, 7, 8, 8, 1, '#2563eb');
        px(ctx, 7, 10, 5, 1, '#1d4ed8');
        px(ctx, 16, 6, 2, 5, '#f59e0b');
      } else {
        const screenAccent =
          type === 'art_station'
            ? '#f472b6'
            : type === 'design_desk'
            ? '#fbbf24'
            : type === 'qa_rig'
            ? '#34d399'
            : type === 'research_terminal'
            ? '#38bdf8'
            : type === 'standing_desk'
            ? '#22d3ee'
            : '#60a5fa';
        const monX = direction === 1 ? 10 : direction === 3 ? 4 : 7;
        const monY = direction === 2 ? 6 : 2;
        drawComputerMonitor(
          ctx,
          monX,
          monY,
          type === 'standing_desk' ? 'modern_dual' : eraTier,
          screenAccent
        );
        px(ctx, monX, monY + 9, 8, 2, '#cbd5e1');
        if (type === 'design_desk') {
          px(ctx, 16, monY + 6, 4, 4, '#fef3c7');
        } else if (type === 'art_station') {
          px(ctx, 16, monY + 6, 4, 4, '#f9a8d4');
        } else if (type === 'qa_rig') {
          px(ctx, 4, monY + 7, 3, 2, '#22c55e');
        }
      }
      break;
    }

    case 'sound_console': {
      px(ctx, 3, 14, wPx - 6, 7, '#334155');
      px(ctx, 2, 5, wPx - 4, 11, '#1e293b');
      px(ctx, 3, 4, wPx - 6, 9, '#3f3f46');
      px(ctx, 4, 3, 6, 6, '#09090b');
      px(ctx, 5, 4, 4, 4, '#71717a');
      if (wPx > 24) {
        px(ctx, wPx - 10, 3, 6, 6, '#09090b');
        px(ctx, wPx - 9, 4, 4, 4, '#71717a');
        for (let fx = 12; fx < wPx - 12; fx += 3) {
          px(ctx, fx, 7, 1, 5, '#a855f7');
          px(ctx, fx, 9, 2, 1, '#f8fafc');
        }
      }
      break;
    }

    case 'exec_desk': {
      drawChairOffset(ctx, direction, wPx, hPx, '#1e293b');
      px(ctx, 2, 5, wPx - 4, hPx - 9, '#582f1b');
      px(ctx, 2, 4, wPx - 4, Math.max(9, hPx - 11), '#7c4327');
      px(ctx, 4, 5, wPx - 8, 1, '#9a5837');
      drawComputerMonitor(ctx, Math.floor(wPx / 2) - 5, 2, eraTier, '#fbbf24');
      px(ctx, 5, 6, 3, 4, '#eab308');
      break;
    }

    case 'reception_desk': {
      px(ctx, 2, 6, wPx - 4, hPx - 9, '#0f766e');
      px(ctx, 2, 4, wPx - 4, Math.max(8, hPx - 13), '#14b8a6');
      px(ctx, 4, 5, wPx - 8, 2, '#5eead4');
      drawComputerMonitor(ctx, Math.floor(wPx / 2) - 4, 3, eraTier, '#99f6e4');
      px(ctx, 5, 8, 3, 2, '#fbbf24');
      break;
    }

    case 'coffee_machine': {
      px(ctx, 4, 6, 16, 15, '#475569');
      px(ctx, 4, 5, 16, 11, '#94a3b8');
      px(ctx, 6, 3, 12, 9, '#1e293b');
      px(ctx, 8, 5, 8, 5, '#0f172a');
      px(ctx, 10, 8, 4, 3, '#78350f');
      px(ctx, 15, 10, 3, 3, '#f8fafc');
      px(ctx, 7, 4, 2, 1, '#ef4444');
      break;
    }

    case 'water_cooler': {
      px(ctx, 7, 10, 10, 11, '#cbd5e1');
      px(ctx, 8, 11, 8, 9, '#f1f5f9');
      px(ctx, 8, 3, 8, 7, '#60a5fa');
      px(ctx, 9, 4, 6, 5, '#93c5fd');
      px(ctx, 10, 5, 2, 3, '#e0f2fe');
      px(ctx, 9, 13, 2, 2, '#3b82f6');
      px(ctx, 13, 13, 2, 2, '#ef4444');
      break;
    }

    case 'espresso_bar': {
      px(ctx, 2, 7, wPx - 4, hPx - 10, '#334155');
      px(ctx, 2, 5, wPx - 4, Math.max(10, hPx - 12), '#94a3b8');
      px(ctx, 4, 3, Math.max(12, wPx - 10), 8, '#1e293b');
      px(ctx, 6, 5, 5, 4, '#78350f');
      px(ctx, 13, 5, 5, 4, '#78350f');
      if (wPx > 24) {
        px(ctx, wPx - 14, 6, 4, 4, '#fef3c7');
        px(ctx, wPx - 8, 6, 4, 4, '#fb923c');
      }
      px(ctx, 7, 4, 2, 1, '#10b981');
      break;
    }

    case 'snack_vending': {
      px(ctx, 4, 2, 16, 19, '#1e3a8a');
      px(ctx, 5, 3, 14, 17, '#2563eb');
      px(ctx, 6, 4, 9, 10, '#bfdbfe');
      px(ctx, 7, 5, 2, 2, '#ef4444');
      px(ctx, 10, 5, 2, 2, '#eab308');
      px(ctx, 7, 9, 2, 2, '#22c55e');
      px(ctx, 10, 9, 2, 2, '#f97316');
      px(ctx, 16, 5, 2, 6, '#0f172a');
      px(ctx, 6, 15, 9, 3, '#0f172a');
      break;
    }

    case 'arcade_cabinet': {
      px(ctx, 5, 2, 14, 19, '#312e81');
      px(ctx, 6, 3, 12, 3, '#f59e0b');
      px(ctx, 6, 6, 12, 7, '#0f172a');
      px(ctx, 7, 7, 10, 5, '#22d3ee');
      px(ctx, 9, 9, 2, 2, '#f43f5e');
      px(ctx, 13, 8, 2, 2, '#a3e635');
      px(ctx, 5, 13, 14, 3, '#4338ca');
      px(ctx, 8, 12, 1, 2, '#ef4444');
      px(ctx, 13, 13, 1, 1, '#facc15');
      break;
    }

    case 'arcade_twin': {
      px(ctx, 3, 2, wPx - 6, hPx - 5, '#1e1b4b');
      px(ctx, 4, 3, wPx - 8, 3, '#ec4899');
      px(ctx, 5, 6, wPx - 10, 7, '#0f172a');
      px(ctx, 6, 7, wPx - 12, 5, '#38bdf8');
      px(ctx, 9, 8, 3, 3, '#facc15');
      if (wPx > 24) {
        px(ctx, wPx - 14, 8, 3, 3, '#f43f5e');
      }
      px(ctx, 3, 13, wPx - 6, 4, '#312e81');
      px(ctx, 7, 13, 2, 2, '#22c55e');
      if (wPx > 24) {
        px(ctx, wPx - 11, 13, 2, 2, '#3b82f6');
      }
      break;
    }

    case 'lounge_sofa': {
      px(ctx, 2, 5, wPx - 4, hPx - 8, '#9a3412');
      px(ctx, 3, 4, wPx - 6, hPx - 10, '#c2410c');
      px(ctx, 5, 8, Math.floor((wPx - 12) / 2), hPx - 15, '#ea580c');
      if (wPx > 24) {
        px(
          ctx,
          7 + Math.floor((wPx - 12) / 2),
          8,
          Math.floor((wPx - 12) / 2),
          hPx - 15,
          '#ea580c'
        );
      }
      px(ctx, 2, 6, 3, hPx - 10, '#7c2d12');
      px(ctx, wPx - 5, 6, 3, hPx - 10, '#7c2d12');
      break;
    }

    case 'meeting_table': {
      px(ctx, 10, 3, 8, 5, '#475569');
      px(ctx, 30, 3, 8, 5, '#475569');
      px(ctx, 10, 40, 8, 5, '#475569');
      px(ctx, 30, 40, 8, 5, '#475569');
      px(ctx, 5, 9, wPx - 10, hPx - 18, '#6b442a');
      px(ctx, 5, 8, wPx - 10, hPx - 20, '#9c6644');
      px(ctx, 7, 10, wPx - 14, hPx - 24, '#b07b55');
      px(ctx, 16, 18, 14, 10, '#e2e8f0');
      px(ctx, 18, 20, 10, 6, '#3b82f6');
      break;
    }

    case 'server_rack': {
      px(ctx, 5, 2, 14, 19, '#0f172a');
      px(ctx, 6, 3, 12, 17, '#1e293b');
      for (let ry = 5; ry < 18; ry += 3) {
        px(ctx, 7, ry, 10, 2, '#334155');
        px(ctx, 8, ry, 1, 1, ry % 2 === 0 ? '#10b981' : '#f59e0b');
        px(ctx, 10, ry, 1, 1, '#38bdf8');
      }
      break;
    }

    case 'server_cluster': {
      px(ctx, 3, 2, wPx - 6, hPx - 5, '#090d16');
      px(ctx, 4, 3, wPx - 8, hPx - 7, '#0f172a');
      for (let rx = 6; rx < wPx - 10; rx += 16) {
        px(ctx, rx, 4, 12, hPx - 9, '#1e293b');
        for (let ry = 6; ry < hPx - 7; ry += 3) {
          px(ctx, rx + 1, ry, 10, 2, '#334155');
          px(ctx, rx + 2, ry, 1, 1, '#38bdf8');
          px(ctx, rx + 4, ry, 1, 1, '#10b981');
        }
      }
      px(ctx, 4, 2, wPx - 8, 1, '#0ea5e9');
      break;
    }

    case 'sound_booth': {
      px(ctx, 3, 2, 18, 19, '#312e81');
      px(ctx, 4, 3, 16, 17, '#4c1d95');
      px(ctx, 5, 4, 14, 12, '#1e1b4b');
      px(ctx, 7, 6, 10, 7, '#38bdf8');
      px(ctx, 11, 8, 2, 5, '#e2e8f0');
      px(ctx, 10, 7, 4, 2, '#94a3b8');
      break;
    }

    case 'mocap_rig': {
      px(ctx, 3, 2, wPx - 6, 2, '#64748b');
      px(ctx, 3, 2, 2, hPx - 4, '#475569');
      px(ctx, wPx - 5, 2, 2, hPx - 4, '#475569');
      px(ctx, 6, 7, wPx - 12, hPx - 10, '#1e293b');
      px(ctx, 8, 9, wPx - 16, hPx - 14, '#0ea5e9');
      px(ctx, 6, 2, 2, 2, '#ef4444');
      px(ctx, Math.floor(wPx / 2), 2, 2, 2, '#22c55e');
      px(ctx, wPx - 8, 2, 2, 2, '#ef4444');
      break;
    }

    case 'filing_cabinet': {
      px(ctx, 5, 3, 14, 18, '#475569');
      px(ctx, 6, 4, 12, 16, '#64748b');
      for (let dy = 5; dy <= 15; dy += 5) {
        px(ctx, 7, dy, 10, 4, '#94a3b8');
        px(ctx, 10, dy + 1, 4, 1, '#1e293b');
      }
      break;
    }

    case 'bookshelf': {
      px(ctx, 3, 3, 18, 18, '#5c3a21');
      px(ctx, 4, 4, 16, 16, '#7c4f2b');
      const bookColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#f8fafc', '#a855f7'];
      for (let sy = 5; sy <= 14; sy += 5) {
        px(ctx, 4, sy + 3, 16, 1, '#4a2e19');
        for (let bx = 5; bx < 19; bx += 2) {
          px(ctx, bx, sy, 2, 3, bookColors[(bx + sy) % bookColors.length]);
        }
      }
      break;
    }

    case 'floor_lamp': {
      px(ctx, 9, 17, 6, 3, '#78350f');
      px(ctx, 11, 8, 2, 9, '#b45309');
      px(ctx, 7, 3, 10, 6, '#fef08a');
      px(ctx, 8, 4, 8, 4, '#fde047');
      px(ctx, 7, 8, 10, 1, '#eab308');
      break;
    }

    case 'game_poster': {
      px(ctx, 5, 3, 14, 17, '#1e293b');
      px(ctx, 6, 4, 12, 13, '#f8fafc');
      px(ctx, 7, 5, 10, 11, '#e11d48');
      px(ctx, 9, 7, 6, 5, '#facc15');
      px(ctx, 8, 13, 8, 2, '#1e293b');
      px(ctx, 10, 20, 4, 1, '#475569');
      break;
    }

    case 'trophy_case': {
      px(ctx, 4, 3, 16, 18, '#5c3a21');
      px(ctx, 5, 4, 14, 15, '#1e293b');
      px(ctx, 6, 5, 12, 13, '#0f172a');
      // Shelves
      px(ctx, 6, 11, 12, 1, '#7c4f2b');
      // Gold trophies
      px(ctx, 8, 7, 3, 3, '#facc15');
      px(ctx, 9, 10, 1, 1, '#ca8a04');
      px(ctx, 13, 6, 3, 4, '#fbbf24');
      px(ctx, 14, 10, 1, 1, '#ca8a04');
      // Collector box on bottom shelf
      px(ctx, 7, 13, 4, 4, '#38bdf8');
      px(ctx, 13, 14, 3, 3, '#a855f7');
      break;
    }

    case 'studio_banner': {
      px(ctx, 9, 19, 6, 2, '#334155');
      px(ctx, 11, 4, 2, 16, '#94a3b8');
      px(ctx, 5, 4, 14, 12, '#0f172a');
      px(ctx, 6, 5, 12, 10, '#e07a38');
      px(ctx, 8, 7, 8, 4, '#fef08a');
      px(ctx, 9, 12, 6, 2, '#1e293b');
      break;
    }

    case 'whiteboard_wall': {
      px(ctx, 3, 3, 18, 15, '#94a3b8');
      px(ctx, 4, 4, 16, 12, '#f8fafc');
      px(ctx, 6, 6, 5, 3, '#3b82f6');
      px(ctx, 13, 6, 5, 2, '#f59e0b');
      px(ctx, 6, 11, 10, 2, '#10b981');
      px(ctx, 7, 18, 2, 3, '#475569');
      px(ctx, 15, 18, 2, 3, '#475569');
      break;
    }

    case 'ergo_chair': {
      px(ctx, 7, 15, 10, 4, '#0f172a');
      px(ctx, 8, 10, 8, 6, '#1e293b');
      px(ctx, 7, 4, 10, 8, '#334155');
      px(ctx, 9, 5, 6, 6, '#38bdf8');
      px(ctx, 11, 18, 2, 2, '#64748b');
      break;
    }

    case 'potted_plant': {
      px(ctx, 8, 14, 8, 6, '#b45309');
      px(ctx, 7, 13, 10, 2, '#d97706');
      px(ctx, 6, 7, 12, 7, '#15803d');
      px(ctx, 8, 4, 8, 8, '#16a34a');
      px(ctx, 9, 5, 5, 4, '#22c55e');
      px(ctx, 12, 8, 4, 3, '#4ade80');
      break;
    }
  }

  furnCache.set(key, c);
  return c;
}

export function drawPixelEmployee(
  ctx: CanvasRenderingContext2D,
  emp: Employee,
  tileSize: number,
  visual?: EmployeeVisualState
) {
  const cx = Math.round(emp.x * tileSize + tileSize / 2);
  const cy = Math.round(emp.y * tileSize + tileSize / 2);
  const pose = visual?.pose ?? (emp.path.length > 0 ? 'walking' : emp.activity === 'resting' ? 'resting' : emp.activity === 'working' ? 'programming' : 'idle');
  const facing = visual?.facing ?? 'down';
  const phase = visual ? visual.phase : emp.animPhase;

  const isWalking = pose === 'walking';
  const isCelebrating = pose === 'celebrating';
  const isFatigued = pose === 'fatigued' || Boolean(visual?.isFatigued);
  const slump = isFatigued && !isWalking ? 1 : 0;
  const bob = isWalking
    ? Math.round(Math.sin(phase * 2) * 1.5)
    : isCelebrating
    ? -Math.abs(Math.round(Math.sin(phase * 3) * 2))
    : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(cx - 5, cy + 7, 10, 3);

  const leftLegY = isWalking && Math.sin(phase * 2) > 0 ? cy + 4 : cy + 5;
  const rightLegY = isWalking && Math.sin(phase * 2) < 0 ? cy + 4 : cy + 5;
  px(ctx, cx - 3, leftLegY, 2, 3, '#1e293b');
  px(ctx, cx + 1, rightLegY, 2, 3, '#1e293b');

  // Torso
  const shirt = emp.profession === 'researcher' ? '#f8fafc' : emp.shirtColor;
  px(ctx, cx - 4, cy - 2 + bob + slump, 8, 7, shirt);
  if (emp.profession === 'marketer') {
    px(ctx, cx, cy - 1 + bob + slump, 1, 4, '#ef4444');
  } else if (emp.profession === 'manager') {
    px(ctx, cx - 1, cy - 2 + bob + slump, 2, 5, '#e2e8f0');
  } else if (emp.profession === 'researcher') {
    px(ctx, cx - 1, cy - 2 + bob + slump, 2, 6, '#bae6fd');
  }

  // Activity-driven arms
  let leftArmY = cy - 1 + bob + slump;
  let rightArmY = cy - 1 + bob + slump;
  if (isCelebrating) {
    leftArmY = cy - 6 + bob;
    rightArmY = cy - 6 + bob;
  } else if (pose === 'programming') {
    const fast = Math.round(Math.sin(phase * 4.5));
    leftArmY += fast;
    rightArmY -= fast;
  } else if (pose === 'art' || pose === 'designing') {
    rightArmY += Math.round(Math.sin(phase * 2.5));
  } else if (pose === 'sound') {
    const beat = Math.round(Math.sin(phase * 3));
    leftArmY += beat;
    rightArmY += beat;
  } else if (pose === 'testing') {
    leftArmY -= 1;
    rightArmY -= 1;
  } else if (pose === 'meeting') {
    rightArmY += Math.round(Math.sin(phase * 2)) - 1;
  }

  px(ctx, cx - 5, leftArmY, 1, 4, emp.skinTone);
  px(ctx, cx + 4, rightArmY, 1, 4, emp.skinTone);

  // Resting coffee cup or QA gamepad prop
  if (pose === 'resting') {
    px(ctx, cx + 4, cy + bob, 2, 3, '#f8fafc');
    px(ctx, cx + 4, cy + bob, 2, 1, '#78350f');
  } else if (pose === 'testing') {
    px(ctx, cx - 2, cy + 1 + bob, 4, 2, '#0f172a');
    px(ctx, cx - 1, cy + 1 + bob, 1, 1, '#22c55e');
  } else if (pose === 'art') {
    px(ctx, cx + 5, cy + bob, 1, 3, '#f472b6');
  }

  // Head & facing
  px(ctx, cx - 3, cy - 8 + bob + slump, 6, 6, emp.skinTone);
  if (facing !== 'up') {
    const eyeShift = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
    px(ctx, cx - 2 + eyeShift, cy - 5 + bob + slump, 1, 1, '#0f172a');
    px(ctx, cx + 1 + eyeShift, cy - 5 + bob + slump, 1, 1, '#0f172a');
  }

  // Hair & profession headgear
  px(ctx, cx - 3, cy - 9 + bob + slump, 6, 2, emp.hairColor);
  px(ctx, cx - 4, cy - 8 + bob + slump, 1, 3, emp.hairColor);
  px(ctx, cx + 3, cy - 8 + bob + slump, 1, 3, emp.hairColor);

  if (emp.profession === 'programmer' && facing !== 'up') {
    px(ctx, cx - 3, cy - 5 + bob + slump, 2, 1, '#38bdf8');
    px(ctx, cx + 1, cy - 5 + bob + slump, 2, 1, '#38bdf8');
  } else if (emp.profession === 'sound_engineer') {
    px(ctx, cx - 4, cy - 7 + bob + slump, 1, 4, '#a855f7');
    px(ctx, cx + 3, cy - 7 + bob + slump, 1, 4, '#a855f7');
    px(ctx, cx - 3, cy - 10 + bob + slump, 6, 1, '#a855f7');
  } else if (emp.profession === 'designer' || emp.profession === 'artist') {
    px(
      ctx,
      cx - 3,
      cy - 10 + bob + slump,
      7,
      2,
      emp.profession === 'artist' ? '#ec4899' : '#f59e0b'
    );
  }

  // Subtle fatigue sweat drop
  if (isFatigued) {
    px(ctx, cx + 3, cy - 7 + bob + slump, 1, 2, '#38bdf8');
  }

  // Activity bubble
  if (emp.activityBubble && (emp.activity === 'working' || emp.activity === 'resting')) {
    const bx = cx - 5;
    const by = cy - 19 + bob;
    px(ctx, bx, by, 10, 7, 'rgba(15, 23, 42, 0.88)');
    px(ctx, bx + 1, by + 1, 8, 5, '#1e293b');
    const dotColor =
      emp.activityBubble === 'coffee'
        ? '#f97316'
        : emp.activityBubble === 'code'
        ? '#38bdf8'
        : emp.activityBubble === 'art'
        ? '#f472b6'
        : emp.activityBubble === 'sound'
        ? '#a78bfa'
        : emp.activityBubble === 'bug'
        ? '#34d399'
        : '#fbbf24';
    px(ctx, bx + 2, by + 2, 6, 1, dotColor);
    px(ctx, bx + 2, by + 4, 4, 1, dotColor);
  }
}

export function renderFurniturePreviewDataUrl(
  type: FurnitureType,
  direction: Direction,
  widthTiles: number,
  heightTiles: number,
  eraTier: 'retro_crt' | 'beige_tower' | 'flat_lcd' | 'modern_dual'
): string | null {
  if (typeof document === 'undefined') return null;
  const sprite = getFurnitureSprite(type, direction, widthTiles, heightTiles, eraTier);
  return sprite.toDataURL();
}

export function renderFloorPreviewDataUrl(floor: FloorType): string | null {
  if (typeof document === 'undefined') return null;
  return getFloorSprite(floor, 0).toDataURL();
}
