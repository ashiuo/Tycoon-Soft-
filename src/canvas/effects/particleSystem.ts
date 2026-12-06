import { GameState, VisualEffectIntensity, VisualSettings } from '../../types';
import { TILE_PX } from '../sprites/pixelSprites';

export type PixelParticleKind = 'dust' | 'confetti' | 'steam' | 'spark';

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: PixelParticleKind;
}

const MAX_PARTICLES = 120;

const CONFETTI_COLORS = ['#f59e0b', '#10b981', '#38bdf8', '#f472b6', '#fef08a'];

export class StudioParticleEngine {
  private particles: PixelParticle[] = [];
  private ambientAccum = 0;

  clear(): void {
    this.particles = [];
  }

  getCount(): number {
    return this.particles.length;
  }

  emitPlacementDust(tileX: number, tileY: number, settings: VisualSettings): void {
    if (!shouldEmitParticles(settings)) return;
    const count = settings.effectIntensity === 'high' ? 10 : settings.effectIntensity === 'medium' ? 6 : 3;
    const cx = tileX * TILE_PX + TILE_PX * 0.5;
    const cy = tileY * TILE_PX + TILE_PX * 0.65;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (i % 2) * 0.25;
      const speed = 8 + (i % 3) * 5;
      this.push({
        x: cx + Math.cos(angle) * 3,
        y: cy + Math.sin(angle) * 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.6 - 5,
        life: 0,
        maxLife: 0.45 + (i % 3) * 0.08,
        size: i % 2 === 0 ? 2 : 1,
        color: i % 2 === 0 ? '#e2e8f0' : '#cbd5e1',
        kind: 'dust',
      });
    }
  }

  emitCelebrationBurst(tileX: number, tileY: number, settings: VisualSettings): void {
    if (!shouldEmitParticles(settings)) return;
    const count = settings.effectIntensity === 'high' ? 22 : settings.effectIntensity === 'medium' ? 14 : 7;
    const cx = tileX * TILE_PX + TILE_PX * 0.5;
    const cy = tileY * TILE_PX + TILE_PX * 0.35;

    for (let i = 0; i < count; i += 1) {
      const angle = -Math.PI * 0.15 - (Math.PI * 0.7 * i) / Math.max(1, count - 1);
      const speed = 18 + (i % 4) * 7;
      this.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6,
        life: 0,
        maxLife: 0.9 + (i % 3) * 0.15,
        size: 2,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        kind: 'confetti',
      });
    }
  }

  step(dtSeconds: number, state: GameState, settings: VisualSettings): void {
    if (!shouldEmitParticles(settings)) {
      if (this.particles.length > 0) this.particles = [];
      return;
    }

    const dt = Math.min(0.08, Math.max(0.001, dtSeconds));
    const next: PixelParticle[] = [];

    for (const p of this.particles) {
      const life = p.life + dt;
      if (life >= p.maxLife) continue;
      const gravity = p.kind === 'confetti' ? 32 : p.kind === 'dust' ? 12 : 0;
      next.push({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy + gravity * dt,
        life,
      });
    }
    this.particles = next;

    // Periodic ambient coffee steam & active workstation code/art sparks
    this.ambientAccum += dt;
    const interval = intensityToAmbientInterval(settings.effectIntensity);
    if (interval > 0 && this.ambientAccum >= interval) {
      this.ambientAccum = 0;

      // Coffee steam wisps
      for (const furn of state.office.furniture) {
        if (furn.type === 'coffee_machine' || furn.type === 'espresso_bar') {
          this.push({
            x: furn.x * TILE_PX + 11 + ((furn.x + Math.floor(performance.now() / 100)) % 4),
            y: furn.y * TILE_PX + 4,
            vx: 1.5,
            vy: -9,
            life: 0,
            maxLife: 0.9,
            size: 1,
            color: '#e2e8f0',
            kind: 'steam',
          });
        }
      }

      // Subtle typing sparks on working employees (low density so readable)
      if (settings.effectIntensity !== 'low') {
        const working = state.employees.filter((e) => e.activity === 'working' && e.path.length === 0);
        if (working.length > 0) {
          const pick = working[Math.floor(performance.now() / 350) % working.length];
          const color =
            pick.profession === 'programmer'
              ? '#38bdf8'
              : pick.profession === 'artist' || pick.profession === 'animator'
              ? '#f472b6'
              : pick.profession === 'sound_engineer'
              ? '#a78bfa'
              : '#fbbf24';
          this.push({
            x: pick.x * TILE_PX + 10 + (pick.avatarSeed % 5),
            y: pick.y * TILE_PX + 4,
            vx: ((pick.avatarSeed % 3) - 1) * 4,
            vy: -11,
            life: 0,
            maxLife: 0.55,
            size: 1,
            color,
            kind: 'spark',
          });
        }
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, settings: VisualSettings): void {
    if (!shouldEmitParticles(settings) || this.particles.length === 0) return;

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = Number((alpha * 0.85).toFixed(2));
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private push(particle: PixelParticle): void {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(particle);
  }
}

export function drawAmbientLightingAndIndicators(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  settings: VisualSettings,
  nowMs: number
): void {
  if (settings.effectIntensity === 'off') return;
  const reduced = resolveEffectiveReducedMotion(settings);
  const pulse =
    settings.animationsEnabled && !reduced
      ? 0.82 + 0.18 * Math.sin(nowMs * 0.004)
      : 0.9;
  const scaleAlpha =
    settings.effectIntensity === 'high'
      ? 1.0
      : settings.effectIntensity === 'medium'
      ? 0.72
      : 0.42;

  for (const furn of state.office.furniture) {
    const pxX = furn.x * TILE_PX;
    const pxY = furn.y * TILE_PX;

    if (furn.type === 'floor_lamp') {
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.16 * pulse * scaleAlpha).toFixed(3)})`;
      ctx.fillRect(pxX - 6, pxY - 4, TILE_PX + 12, TILE_PX + 8);
      ctx.fillStyle = `rgba(253, 224, 71, ${(0.22 * pulse * scaleAlpha).toFixed(3)})`;
      ctx.fillRect(pxX + 2, pxY + 1, TILE_PX - 4, TILE_PX - 2);
    } else if (
      furn.type === 'server_rack' ||
      furn.type === 'server_cluster'
    ) {
      const blinkOn = !settings.animationsEnabled || reduced || Math.floor(nowMs / 480 + furn.x) % 2 === 0;
      ctx.fillStyle = `rgba(56, 189, 248, ${(0.12 * scaleAlpha).toFixed(3)})`;
      ctx.fillRect(pxX + 3, pxY + 2, (furn.type === 'server_cluster' ? 42 : 18), 20);
      if (blinkOn) {
        ctx.fillStyle = '#34d399';
        ctx.fillRect(pxX + 8, pxY + 5, 1, 1);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(pxX + 10, pxY + 8, 1, 1);
      }
    } else if (furn.type === 'arcade_cabinet' || furn.type === 'arcade_twin') {
      ctx.fillStyle = `rgba(34, 211, 238, ${(0.14 * pulse * scaleAlpha).toFixed(3)})`;
      ctx.fillRect(pxX + 4, pxY + 5, furn.type === 'arcade_twin' ? 40 : 16, 10);
    } else if (furn.assignedEmployeeId) {
      const worker = state.employees.find((e) => e.id === furn.assignedEmployeeId);
      if (worker && worker.activity === 'working') {
        ctx.fillStyle = `rgba(96, 165, 250, ${(0.11 * pulse * scaleAlpha).toFixed(3)})`;
        ctx.fillRect(pxX + 4, pxY + 1, TILE_PX - 8, 12);
      }
    }
  }
}

export function resolveEffectiveReducedMotion(settings: VisualSettings): boolean {
  if (settings.reducedMotion === 'on') return true;
  if (settings.reducedMotion === 'off') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

function shouldEmitParticles(settings: VisualSettings): boolean {
  if (!settings.particlesEnabled || settings.effectIntensity === 'off') return false;
  return !resolveEffectiveReducedMotion(settings);
}

function intensityToAmbientInterval(intensity: VisualEffectIntensity): number {
  switch (intensity) {
    case 'high':
      return 0.24;
    case 'medium':
      return 0.45;
    case 'low':
      return 0.85;
    default:
      return 0;
  }
}
