import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FURNITURE_CATALOG, ROOM_TYPES_CLEAN } from '../data/furniture';
import {
  canExpandTile,
  canPlaceFurniture,
  canPlaceStructure,
  getCatalogItem,
  getFurnitureFootprint,
} from '../simulation/office/gridSystem';
import { getEraDeviceVisualTier } from '../simulation/history/eraSystem';
import { Direction, Employee, FloorType, FurnitureType, GameState, RoomType, TileStructure } from '../types';
import {
  centerCameraPan,
  clampCameraPan,
  getInitialZoomForWidth,
  zoomCenteredCameraPan,
} from './camera';
import {
  drawPixelEmployee,
  drawStructureTile,
  getFloorSprite,
  getFurnitureSprite,
  TILE_PX,
} from './sprites/pixelSprites';

export type BuildToolMode =
  | { kind: 'select' }
  | { kind: 'floor'; floor: FloorType }
  | { kind: 'structure'; structure: TileStructure }
  | { kind: 'room'; roomType: RoomType }
  | { kind: 'furniture'; furnitureType: FurnitureType }
  | { kind: 'expand' }
  | { kind: 'move_furniture'; furnitureId: string }
  | { kind: 'sell_furniture' };

interface OfficeCanvasProps {
  gameState: GameState;
  tool: BuildToolMode;
  rotation: Direction;
  showRoomOverlay: boolean;
  selectedEmployeeId: string | null;
  selectedFurnitureId: string | null;
  onTileAction: (x: number, y: number) => void;
  onSelectEmployee: (employeeId: string | null) => void;
  onSelectFurniture: (furnitureId: string | null) => void;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  resetTrigger?: number;
}

export const OfficeCanvas: React.FC<OfficeCanvasProps> = ({
  gameState,
  tool,
  rotation,
  showRoomOverlay,
  selectedEmployeeId,
  selectedFurnitureId,
  onTileAction,
  onSelectEmployee,
  onSelectFurniture,
  zoom,
  onZoomChange,
  resetTrigger = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);

  const prevZoomRef = useRef(zoom);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const clampPan = useCallback(
    (nextX: number, nextY: number, z: number): { x: number; y: number } => {
      const el = containerRef.current;
      if (!el) return { x: nextX, y: nextY };
      const rect = el.getBoundingClientRect();
      return clampCameraPan(
        nextX,
        nextY,
        z,
        stateRef.current.office.width * TILE_PX,
        stateRef.current.office.height * TILE_PX,
        { width: rect.width, height: rect.height }
      );
    },
    []
  );

  const centerCamera = useCallback(
    (targetZoom?: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const z = targetZoom ?? prevZoomRef.current;
      setPan(
        centerCameraPan(
          z,
          stateRef.current.office.width * TILE_PX,
          stateRef.current.office.height * TILE_PX,
          { width: rect.width, height: rect.height }
        )
      );
    },
    []
  );

  // Initial mount centering & responsive auto-zoom on narrow screens
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const initialZoom = getInitialZoomForWidth(rect.width);
    if (initialZoom !== zoom) {
      prevZoomRef.current = initialZoom;
      onZoomChange(initialZoom);
      centerCamera(initialZoom);
    } else {
      centerCamera(zoom);
    }
    // Only on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-center on explicit resetTrigger
  useEffect(() => {
    if (resetTrigger > 0) {
      const el = containerRef.current;
      const rect = el?.getBoundingClientRect();
      const idealZoom = getInitialZoomForWidth(rect?.width ?? 1024);
      prevZoomRef.current = idealZoom;
      onZoomChange(idealZoom);
      centerCamera(idealZoom);
    }
  }, [resetTrigger, centerCamera, onZoomChange]);

  // Keep zoom centered around viewport midpoint whenever zoom prop changes
  useEffect(() => {
    const oldZoom = prevZoomRef.current;
    if (oldZoom === zoom) return;
    prevZoomRef.current = zoom;

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    setPan((curr) =>
      zoomCenteredCameraPan(
        curr,
        oldZoom,
        zoom,
        stateRef.current.office.width * TILE_PX,
        stateRef.current.office.height * TILE_PX,
        { width: rect.width, height: rect.height }
      )
    );
  }, [zoom]);

  // Clamp pan on container resize (orientation change, mobile keyboard, drawer toggle)
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      setPan((curr) => clampPan(curr.x, curr.y, prevZoomRef.current));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [clampPan]);

  // Keyboard panning (Arrow keys / WASD) for desktop accessibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const step = 36;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dx = step;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dx = -step;
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dy = step;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dy = -step;
      if (dx !== 0 || dy !== 0) {
        setPan((curr) => clampPan(curr.x + dx, curr.y + dy, prevZoomRef.current));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clampPan]);

  const propsRef = useRef({
    tool,
    rotation,
    showRoomOverlay,
    selectedEmployeeId,
    selectedFurnitureId,
    hoverTile,
    zoom,
    pan,
  });
  propsRef.current = {
    tool,
    rotation,
    showRoomOverlay,
    selectedEmployeeId,
    selectedFurnitureId,
    hoverTile,
    zoom,
    pan,
  };

  // Main Canvas 2D render loop
  useEffect(() => {
    let rafId = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        const w = Math.max(240, Math.floor(rect.width));
        const h = Math.max(200, Math.floor(rect.height));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.fillStyle = '#0f141c';
          ctx.fillRect(0, 0, w, h);

          const gs = stateRef.current;
          const p = propsRef.current;
          const eraTier = getEraDeviceVisualTier(gs.date.year);
          const roomColorMap = new Map(ROOM_TYPES_CLEAN.map((r) => [r.type, r.accentColor]));

          ctx.save();
          ctx.translate(Math.round(p.pan.x), Math.round(p.pan.y));
          ctx.scale(p.zoom, p.zoom);

          // 1. Floor tiles
          for (let y = 0; y < gs.office.height; y += 1) {
            for (let x = 0; x < gs.office.width; x += 1) {
              const tile = gs.office.tiles[y][x];
              const sprite = getFloorSprite(tile.floor, x + y);
              ctx.drawImage(sprite, x * TILE_PX, y * TILE_PX);

              if (tile.isOwned) {
                ctx.fillStyle = 'rgba(0,0,0,0.06)';
                ctx.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, 1);
                ctx.fillRect(x * TILE_PX, y * TILE_PX, 1, TILE_PX);
              }

              if (
                (p.showRoomOverlay || p.tool.kind === 'room') &&
                tile.isOwned &&
                tile.structure !== 'wall' &&
                tile.roomType !== 'unassigned'
              ) {
                const accent = roomColorMap.get(tile.roomType) ?? '#64748b';
                ctx.fillStyle = `${accent}38`;
                ctx.fillRect(x * TILE_PX, y * TILE_PX, TILE_PX, TILE_PX);
              }

              if (p.tool.kind === 'expand' && canExpandTile(gs.office, x, y)) {
                ctx.strokeStyle = 'rgba(224, 122, 56, 0.7)';
                ctx.lineWidth = 1;
                ctx.strokeRect(x * TILE_PX + 1.5, y * TILE_PX + 1.5, TILE_PX - 3, TILE_PX - 3);
              }
            }
          }

          // 2. Depth-sorted pass: walls/structures, furniture, and employees by Y
          for (let y = 0; y < gs.office.height; y += 1) {
            for (let x = 0; x < gs.office.width; x += 1) {
              const tile = gs.office.tiles[y][x];
              drawStructureTile(ctx, x * TILE_PX, y * TILE_PX, tile.structure);
            }

            for (const furn of gs.office.furniture) {
              if (furn.y !== y) continue;
              const def = getCatalogItem(furn.type);
              const sprite = getFurnitureSprite(
                furn.type,
                furn.direction,
                def.width,
                def.height,
                eraTier
              );
              ctx.drawImage(sprite, furn.x * TILE_PX, furn.y * TILE_PX);

              if (p.selectedFurnitureId === furn.id) {
                const rotated = furn.direction === 1 || furn.direction === 3;
                const fw = (rotated ? def.height : def.width) * TILE_PX;
                const fh = (rotated ? def.width : def.height) * TILE_PX;
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 1;
                ctx.strokeRect(furn.x * TILE_PX + 0.5, furn.y * TILE_PX + 0.5, fw - 1, fh - 1);
              }
            }

            const rowEmployees = gs.employees.filter((e) => Math.round(e.y) === y);
            for (const emp of rowEmployees) {
              drawPixelEmployee(ctx, emp, TILE_PX);
              if (p.selectedEmployeeId === emp.id) {
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1;
                ctx.strokeRect(
                  Math.round(emp.x * TILE_PX) + 2,
                  Math.round(emp.y * TILE_PX) + 1,
                  TILE_PX - 4,
                  TILE_PX - 2
                );
              }
            }
          }

          // 3. Hover & Placement Ghost Preview
          if (p.hoverTile) {
            const hx = p.hoverTile.x;
            const hy = p.hoverTile.y;

            if (p.tool.kind === 'furniture' || p.tool.kind === 'move_furniture') {
              const fType =
                p.tool.kind === 'furniture'
                  ? p.tool.furnitureType
                  : gs.office.furniture.find((f) => f.id === (p.tool as { furnitureId: string }).furnitureId)?.type;

              if (fType) {
                const def = getCatalogItem(fType);
                const ignoreId = p.tool.kind === 'move_furniture' ? p.tool.furnitureId : undefined;
                const check = canPlaceFurniture(gs.office, fType, hx, hy, p.rotation, ignoreId);
                const cells = getFurnitureFootprint(def, hx, hy, p.rotation);
                const sprite = getFurnitureSprite(fType, p.rotation, def.width, def.height, eraTier);
                ctx.globalAlpha = 0.72;
                ctx.drawImage(sprite, hx * TILE_PX, hy * TILE_PX);
                ctx.globalAlpha = 1;

                for (const c of cells) {
                  ctx.fillStyle = check.valid ? 'rgba(16, 185, 129, 0.28)' : 'rgba(220, 38, 38, 0.36)';
                  ctx.fillRect(c.x * TILE_PX, c.y * TILE_PX, TILE_PX, TILE_PX);
                  ctx.strokeStyle = check.valid ? '#10b981' : '#ef4444';
                  ctx.strokeRect(c.x * TILE_PX + 0.5, c.y * TILE_PX + 0.5, TILE_PX - 1, TILE_PX - 1);
                }
              }
            } else if (p.tool.kind === 'structure') {
              const check = canPlaceStructure(gs.office, hx, hy, p.tool.structure);
              ctx.fillStyle = check.valid ? 'rgba(16, 185, 129, 0.35)' : 'rgba(220, 38, 38, 0.35)';
              ctx.fillRect(hx * TILE_PX, hy * TILE_PX, TILE_PX, TILE_PX);
            } else if (p.tool.kind === 'expand') {
              const valid = canExpandTile(gs.office, hx, hy);
              ctx.fillStyle = valid ? 'rgba(224, 122, 56, 0.4)' : 'rgba(220, 38, 38, 0.3)';
              ctx.fillRect(hx * TILE_PX, hy * TILE_PX, TILE_PX, TILE_PX);
            } else {
              ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
              ctx.lineWidth = 1;
              ctx.strokeRect(hx * TILE_PX + 0.5, hy * TILE_PX + 0.5, TILE_PX - 1, TILE_PX - 1);
            }
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const screenToTile = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const worldX = (clientX - rect.left - pan.x) / zoom;
    const worldY = (clientY - rect.top - pan.y) / zoom;
    const tx = Math.floor(worldX / TILE_PX);
    const ty = Math.floor(worldY / TILE_PX);
    if (tx < 0 || ty < 0 || tx >= gameState.office.width || ty >= gameState.office.height) {
      return null;
    }
    return { x: tx, y: ty };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist, zoom };
      dragRef.current.active = false;
      dragRef.current.moved = true;
      return;
    }

    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch-to-zoom for 2 touch pointers
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStartRef.current.dist > 10) {
        const ratio = dist / pinchStartRef.current.dist;
        const targetZoom = Math.max(1, Math.min(4, Math.round(pinchStartRef.current.zoom * ratio)));
        if (targetZoom !== zoom) {
          onZoomChange(targetZoom);
        }
      }
      return;
    }

    const tile = screenToTile(e.clientX, e.clientY);
    setHoverTile(tile);

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        dragRef.current.moved = true;
        setPan(clampPan(dragRef.current.origPanX + dx, dragRef.current.origPanY + dy, zoom));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved || pointersRef.current.size > 0) return;

    const tile = screenToTile(e.clientX, e.clientY);
    if (!tile) return;

    if (tool.kind === 'select') {
      const clickedEmp = gameState.employees.find(
        (emp) => Math.abs(emp.x - tile.x) < 0.7 && Math.abs(emp.y - tile.y) < 0.7
      );
      if (clickedEmp) {
        onSelectEmployee(clickedEmp.id);
        onSelectFurniture(null);
        return;
      }

      const clickedFurn = gameState.office.furniture.find((f) => {
        const def = FURNITURE_CATALOG.find((c) => c.type === f.type);
        if (!def) return false;
        const cells = getFurnitureFootprint(def, f.x, f.y, f.direction);
        return cells.some((c) => c.x === tile.x && c.y === tile.y);
      });

      if (clickedFurn) {
        onSelectFurniture(clickedFurn.id);
        onSelectEmployee(null);
        return;
      }

      onSelectEmployee(null);
      onSelectFurniture(null);
      onTileAction(tile.x, tile.y);
    } else {
      onTileAction(tile.x, tile.y);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const next = e.deltaY < 0 ? Math.min(4, zoom + 1) : Math.max(1, zoom - 1);
    if (next !== zoom) {
      onZoomChange(next);
    }
  };

  let hoveredEmp: Employee | undefined;
  let hoveredRoomLabel = '';
  if (hoverTile) {
    hoveredEmp = gameState.employees.find(
      (e) => Math.abs(e.x - hoverTile.x) < 0.65 && Math.abs(e.y - hoverTile.y) < 0.65
    );
    const t = gameState.office.tiles[hoverTile.y]?.[hoverTile.x];
    if (t?.isOwned) {
      hoveredRoomLabel =
        ROOM_TYPES_CLEAN.find((r) => r.type === t.roomType)?.name ?? 'Studio Floor';
    }
  }

  return (
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-[#0f141c] touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(e) => {
          pointersRef.current.delete(e.pointerId);
          dragRef.current.active = false;
        }}
        onPointerLeave={() => {
          setHoverTile(null);
        }}
        onWheel={handleWheel}
        className="w-full h-full block pixel-canvas cursor-crosshair touch-none"
      />

      {hoverTile && (
        <div className="pointer-events-none hidden sm:flex absolute left-3 bottom-3 px-2.5 py-1 rounded bg-[#141a24]/90 border border-[#2a3447] text-xs text-slate-300 items-center gap-2">
          <span className="font-mono-tabular text-slate-400">
            {hoverTile.x},{hoverTile.y}
          </span>
          {hoveredRoomLabel && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{hoveredRoomLabel}</span>
            </>
          )}
          {hoveredEmp && (
            <>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-amber-300 font-medium">{hoveredEmp.name}</span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
