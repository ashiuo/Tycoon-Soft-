import { Direction, Employee, FloorType, FurnitureType, TileStructure } from '../../types';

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
    // Subtle grass pixel tufts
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
    // Horizontal plank seams
    for (let y = 0; y < 24; y += 6) {
      px(ctx, 0, y, 24, 1, '#734e33');
      px(ctx, 0, y + 1, 24, 1, '#9d704d');
    }
    // Staggered vertical plank joints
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
  } else {
    // concrete
    px(ctx, 0, 0, 24, 24, '#646d7a');
    px(ctx, 0, 23, 24, 1, '#525a66');
    px(ctx, 23, 0, 1, 24, '#525a66');
    px(ctx, 5, 8, 2, 1, '#717b89');
    px(ctx, 15, 16, 1, 1, '#525a66');
  }

  floorCache.set(key, c);
  return c;
}

export function drawStructureTile(
  ctx: CanvasRenderingContext2D,
  xPx: number,
  yPx: number,
  structure: TileStructure
) {
  if (structure === 'none') return;

  if (structure === 'wall') {
    // Subtle floor shadow below
    px(ctx, xPx, yPx + 24, 24, 3, 'rgba(0,0,0,0.22)');
    // Top cap
    px(ctx, xPx, yPx, 24, 14, '#293241');
    px(ctx, xPx, yPx, 24, 2, '#3d4a5d');
    // Wall front face
    px(ctx, xPx, yPx + 14, 24, 10, '#d8d2c7');
    px(ctx, xPx, yPx + 22, 24, 2, '#b5ada0');
    px(ctx, xPx, yPx + 14, 24, 1, '#ece7de');
  } else if (structure === 'window') {
    px(ctx, xPx, yPx + 24, 24, 3, 'rgba(0,0,0,0.18)');
    px(ctx, xPx, yPx, 24, 10, '#293241');
    px(ctx, xPx, yPx + 10, 24, 14, '#c7c1b6');
    // Glass pane
    px(ctx, xPx + 3, yPx + 7, 18, 12, '#60a5fa');
    px(ctx, xPx + 4, yPx + 8, 16, 10, '#93c5fd');
    // Mullion & glare
    px(ctx, xPx + 11, yPx + 7, 2, 12, '#334155');
    px(ctx, xPx + 5, yPx + 9, 4, 2, '#e0f2fe');
    px(ctx, xPx + 14, yPx + 9, 3, 2, '#e0f2fe');
    // Sill
    px(ctx, xPx + 2, yPx + 19, 20, 2, '#94a3b8');
  } else if (structure === 'door') {
    // Wood threshold
    px(ctx, xPx, yPx + 18, 24, 6, '#9c6b3f');
    px(ctx, xPx, yPx + 18, 24, 1, '#c48f5a');
    // Door frame posts
    px(ctx, xPx, yPx + 2, 3, 22, '#5c3c22');
    px(ctx, xPx + 21, yPx + 2, 3, 22, '#5c3c22');
    // Open door leaf swung inside
    px(ctx, xPx + 3, yPx + 4, 4, 16, '#7c4f2b');
    px(ctx, xPx + 4, yPx + 5, 2, 14, '#946239');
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
    // Chunky cream CRT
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
    // Dual wide monitors
    px(ctx, x - 2, y + 1, 7, 6, '#0f172a');
    px(ctx, x - 1, y + 2, 5, 4, accentColor);
    px(ctx, x + 6, y + 1, 7, 6, '#0f172a');
    px(ctx, x + 7, y + 2, 5, 4, '#22d3ee');
    px(ctx, x + 4, y + 7, 3, 1, '#475569');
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

  // Soft shadow base
  px(ctx, 2, hPx - 3, wPx - 4, 2, 'rgba(0,0,0,0.28)');

  switch (type) {
    case 'dev_desk':
    case 'design_desk':
    case 'art_station':
    case 'qa_rig':
    case 'research_terminal': {
      const deskTop =
        type === 'design_desk'
          ? '#c08457'
          : type === 'art_station'
          ? '#d6d3d1'
          : type === 'research_terminal'
          ? '#94a3b8'
          : '#b07b4f';
      const deskSide =
        type === 'art_station' || type === 'research_terminal' ? '#64748b' : '#7c5233';
      // Chair behind/under desk
      px(ctx, 7, 15, 10, 6, '#334155');
      px(ctx, 8, 14, 8, 4, '#475569');
      // Desk surface
      px(ctx, 2, 5, 20, 11, deskSide);
      px(ctx, 2, 4, 20, 9, deskTop);
      px(ctx, 3, 5, 18, 1, 'rgba(255,255,255,0.2)');
      // Monitor & accessories
      const screenAccent =
        type === 'art_station'
          ? '#f472b6'
          : type === 'design_desk'
          ? '#fbbf24'
          : type === 'qa_rig'
          ? '#34d399'
          : type === 'research_terminal'
          ? '#38bdf8'
          : '#60a5fa';
      drawComputerMonitor(ctx, 7, 2, eraTier, screenAccent);
      // Keyboard
      px(ctx, 7, 11, 8, 2, '#cbd5e1');
      if (type === 'design_desk') {
        px(ctx, 16, 8, 4, 4, '#fef3c7'); // sketchpad
      } else if (type === 'art_station') {
        px(ctx, 16, 8, 4, 4, '#f9a8d4'); // tablet
      }
      break;
    }

    case 'sound_console': {
      // Wide 2x1 or 1x2 mixing studio desk
      px(ctx, 3, 14, wPx - 6, 7, '#334155');
      px(ctx, 2, 5, wPx - 4, 11, '#1e293b');
      px(ctx, 3, 4, wPx - 6, 9, '#3f3f46');
      // Studio speaker monitors
      px(ctx, 4, 3, 6, 6, '#09090b');
      px(ctx, 5, 4, 4, 4, '#71717a');
      if (wPx > 24) {
        px(ctx, wPx - 10, 3, 6, 6, '#09090b');
        px(ctx, wPx - 9, 4, 4, 4, '#71717a');
        // Mixing faders
        for (let fx = 12; fx < wPx - 12; fx += 3) {
          px(ctx, fx, 7, 1, 5, '#a855f7');
          px(ctx, fx, 9, 2, 1, '#f8fafc');
        }
      }
      break;
    }

    case 'exec_desk': {
      px(ctx, Math.floor(wPx / 2) - 5, 14, 10, 7, '#1e293b');
      px(ctx, 2, 5, wPx - 4, 11, '#582f1b');
      px(ctx, 2, 4, wPx - 4, 9, '#7c4327');
      px(ctx, 4, 5, wPx - 8, 1, '#9a5837');
      drawComputerMonitor(ctx, Math.floor(wPx / 2) - 5, 2, eraTier, '#fbbf24');
      // Brass lamp
      px(ctx, 5, 6, 3, 4, '#eab308');
      break;
    }

    case 'coffee_machine': {
      px(ctx, 4, 6, 16, 15, '#475569');
      px(ctx, 4, 5, 16, 11, '#94a3b8');
      px(ctx, 6, 3, 12, 9, '#1e293b');
      px(ctx, 8, 5, 8, 5, '#0f172a');
      // Coffee pot + cup
      px(ctx, 10, 8, 4, 3, '#78350f');
      px(ctx, 15, 10, 3, 3, '#f8fafc');
      px(ctx, 7, 4, 2, 1, '#ef4444'); // power LED
      break;
    }

    case 'lounge_sofa': {
      px(ctx, 2, 5, wPx - 4, hPx - 8, '#9a3412');
      px(ctx, 3, 4, wPx - 6, hPx - 10, '#c2410c');
      // Cushions
      px(ctx, 5, 8, Math.floor((wPx - 12) / 2), hPx - 15, '#ea580c');
      if (wPx > 24) {
        px(ctx, 7 + Math.floor((wPx - 12) / 2), 8, Math.floor((wPx - 12) / 2), hPx - 15, '#ea580c');
      }
      // Armrests
      px(ctx, 2, 6, 3, hPx - 10, '#7c2d12');
      px(ctx, wPx - 5, 6, 3, hPx - 10, '#7c2d12');
      break;
    }

    case 'meeting_table': {
      // Chairs around
      px(ctx, 10, 3, 8, 5, '#475569');
      px(ctx, 30, 3, 8, 5, '#475569');
      px(ctx, 10, 40, 8, 5, '#475569');
      px(ctx, 30, 40, 8, 5, '#475569');
      // Table
      px(ctx, 5, 9, wPx - 10, hPx - 18, '#6b442a');
      px(ctx, 5, 8, wPx - 10, hPx - 20, '#9c6644');
      px(ctx, 7, 10, wPx - 14, hPx - 24, '#b07b55');
      // Blueprint paper on table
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

    case 'bookshelf': {
      px(ctx, 3, 3, 18, 18, '#5c3a21');
      px(ctx, 4, 4, 16, 16, '#7c4f2b');
      // Shelves with colored books
      const bookColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#f8fafc', '#a855f7'];
      for (let sy = 5; sy <= 14; sy += 5) {
        px(ctx, 4, sy + 3, 16, 1, '#4a2e19');
        for (let bx = 5; bx < 19; bx += 2) {
          px(ctx, bx, sy, 2, 3, bookColors[(bx + sy) % bookColors.length]);
        }
      }
      break;
    }

    case 'potted_plant': {
      // Pot
      px(ctx, 8, 14, 8, 6, '#b45309');
      px(ctx, 7, 13, 10, 2, '#d97706');
      // Lush pixel foliage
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
  tileSize: number
) {
  const cx = Math.round(emp.x * tileSize + tileSize / 2);
  const cy = Math.round(emp.y * tileSize + tileSize / 2);
  const isWalking = emp.path.length > 0;
  const bob = isWalking ? Math.round(Math.sin(emp.animPhase * 2) * 1.5) : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(cx - 5, cy + 7, 10, 3);

  // Legs (animated step)
  const leftLegY = isWalking && Math.sin(emp.animPhase * 2) > 0 ? cy + 4 : cy + 5;
  const rightLegY = isWalking && Math.sin(emp.animPhase * 2) < 0 ? cy + 4 : cy + 5;
  px(ctx, cx - 3, leftLegY, 2, 3, '#1e293b');
  px(ctx, cx + 1, rightLegY, 2, 3, '#1e293b');

  // Torso (profession outfit)
  const shirt = emp.profession === 'researcher' ? '#f8fafc' : emp.shirtColor;
  px(ctx, cx - 4, cy - 2 + bob, 8, 7, shirt);
  if (emp.profession === 'marketer') {
    px(ctx, cx, cy - 1 + bob, 1, 4, '#ef4444'); // tie
  } else if (emp.profession === 'manager') {
    px(ctx, cx - 1, cy - 2 + bob, 2, 5, '#e2e8f0'); // shirt collar
  }

  // Arms (typing wiggle when working)
  const armOffset = emp.activity === 'working' ? Math.round(Math.sin(emp.animPhase * 3)) : 0;
  px(ctx, cx - 5, cy - 1 + bob + armOffset, 1, 4, emp.skinTone);
  px(ctx, cx + 4, cy - 1 + bob - armOffset, 1, 4, emp.skinTone);

  // Head
  px(ctx, cx - 3, cy - 8 + bob, 6, 6, emp.skinTone);
  // Eyes
  px(ctx, cx - 2, cy - 5 + bob, 1, 1, '#0f172a');
  px(ctx, cx + 1, cy - 5 + bob, 1, 1, '#0f172a');

  // Hair / Hat / Accessories
  px(ctx, cx - 3, cy - 9 + bob, 6, 2, emp.hairColor);
  px(ctx, cx - 4, cy - 8 + bob, 1, 3, emp.hairColor);
  px(ctx, cx + 3, cy - 8 + bob, 1, 3, emp.hairColor);

  if (emp.profession === 'programmer') {
    // Glasses
    px(ctx, cx - 3, cy - 5 + bob, 2, 1, '#38bdf8');
    px(ctx, cx + 1, cy - 5 + bob, 2, 1, '#38bdf8');
  } else if (emp.profession === 'sound_engineer') {
    // Headphones
    px(ctx, cx - 4, cy - 7 + bob, 1, 4, '#a855f7');
    px(ctx, cx + 3, cy - 7 + bob, 1, 4, '#a855f7');
    px(ctx, cx - 3, cy - 10 + bob, 6, 1, '#a855f7');
  } else if (emp.profession === 'designer') {
    // Beret
    px(ctx, cx - 3, cy - 10 + bob, 7, 2, '#f59e0b');
  }

  // Activity bubble above head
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
