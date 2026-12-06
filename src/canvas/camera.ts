export interface CameraViewport {
  width: number;
  height: number;
}

export interface PanOffset {
  x: number;
  y: number;
}

export function getInitialZoomForWidth(viewportWidth: number): number {
  return viewportWidth > 0 && viewportWidth < 640 ? 1 : 2;
}

export function clampCameraPan(
  nextX: number,
  nextY: number,
  zoom: number,
  worldWidthPx: number,
  worldHeightPx: number,
  viewport: CameraViewport
): PanOffset {
  if (viewport.width <= 0 || viewport.height <= 0) {
    return { x: Math.round(nextX), y: Math.round(nextY) };
  }

  const worldW = worldWidthPx * zoom;
  const worldH = worldHeightPx * zoom;
  const margin = Math.min(80, viewport.width * 0.25, viewport.height * 0.25);

  const minX = margin - worldW;
  const maxX = viewport.width - margin;
  const minY = margin - worldH;
  const maxY = viewport.height - margin;

  return {
    x: Math.round(Math.max(minX, Math.min(maxX, nextX))),
    y: Math.round(Math.max(minY, Math.min(maxY, nextY))),
  };
}

export function centerCameraPan(
  zoom: number,
  worldWidthPx: number,
  worldHeightPx: number,
  viewport: CameraViewport
): PanOffset {
  if (viewport.width <= 0 || viewport.height <= 0) {
    return { x: 0, y: 0 };
  }
  const worldW = worldWidthPx * zoom;
  const worldH = worldHeightPx * zoom;
  return {
    x: Math.round((viewport.width - worldW) / 2),
    y: Math.round((viewport.height - worldH) / 2),
  };
}

export function zoomCenteredCameraPan(
  currentPan: PanOffset,
  oldZoom: number,
  newZoom: number,
  worldWidthPx: number,
  worldHeightPx: number,
  viewport: CameraViewport
): PanOffset {
  if (oldZoom <= 0 || newZoom <= 0 || viewport.width <= 0 || viewport.height <= 0) {
    return currentPan;
  }
  const cx = viewport.width / 2;
  const cy = viewport.height / 2;
  const worldCenterX = (cx - currentPan.x) / oldZoom;
  const worldCenterY = (cy - currentPan.y) / oldZoom;
  const nextX = cx - worldCenterX * newZoom;
  const nextY = cy - worldCenterY * newZoom;

  return clampCameraPan(nextX, nextY, newZoom, worldWidthPx, worldHeightPx, viewport);
}
