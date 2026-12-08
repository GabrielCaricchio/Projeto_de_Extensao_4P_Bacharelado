import { Injectable, computed, signal } from '@angular/core';

/** Níveis de escala aplicados sobre o tamanho de fonte base do navegador. */
export const FONT_SCALE_LEVELS: readonly number[] = [0.875, 1, 1.125, 1.25, 1.375, 1.5];
export const FONT_SCALE_DEFAULT_INDEX = 1;
export const FONT_SCALE_STORAGE_KEY = 'cybertech-font-scale';

@Injectable({ providedIn: 'root' })
export class FontSizeService {
  /** Índice atual em FONT_SCALE_LEVELS. */
  readonly level = signal<number>(FONT_SCALE_DEFAULT_INDEX);
  readonly scale = computed(() => FONT_SCALE_LEVELS[this.level()]);
  readonly percent = computed(() => Math.round(this.scale() * 100));
  readonly canIncrease = computed(() => this.level() < FONT_SCALE_LEVELS.length - 1);
  readonly canDecrease = computed(() => this.level() > 0);

  constructor() {
    this.level.set(this.readStored());
    this.apply();
  }

  increase(): void {
    this.setLevel(this.level() + 1);
  }

  decrease(): void {
    this.setLevel(this.level() - 1);
  }

  reset(): void {
    this.setLevel(FONT_SCALE_DEFAULT_INDEX);
  }

  setLevel(index: number): void {
    const next = Math.min(FONT_SCALE_LEVELS.length - 1, Math.max(0, Math.round(index)));
    if (next === this.level()) return;
    this.level.set(next);
    this.apply();
    this.store();
  }

  private apply(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.style.setProperty('--font-scale', String(this.scale()));
  }

  private readStored(): number {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(FONT_SCALE_STORAGE_KEY) : null;
      if (raw === null) return FONT_SCALE_DEFAULT_INDEX;
      const idx = Number(raw);
      return Number.isInteger(idx) && idx >= 0 && idx < FONT_SCALE_LEVELS.length ? idx : FONT_SCALE_DEFAULT_INDEX;
    } catch {
      return FONT_SCALE_DEFAULT_INDEX;
    }
  }

  private store(): void {
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(this.level()));
    } catch {
      // Armazenamento indisponível (modo privado etc.): a preferência vale só nesta sessão.
    }
  }
}
