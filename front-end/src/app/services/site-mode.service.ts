import { Injectable, signal } from '@angular/core';
import { SiteSection } from '../core/topic-filter';

export type SiteExperienceMode = 'cybernetic' | 'simple';

export const SIMPLE_TUTORIAL_SEEN_KEY = 'cybertech-simple-tutorial-seen';
export const PREFERRED_MODE_STORAGE_KEY = 'cybertech-preferred-mode';

function readStoredPreferredMode(): SiteExperienceMode | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(PREFERRED_MODE_STORAGE_KEY);
    return raw === 'simple' || raw === 'cybernetic' ? raw : null;
  } catch {
    return null;
  }
}

function storePreferredMode(mode: SiteExperienceMode): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PREFERRED_MODE_STORAGE_KEY, mode);
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

function hasSeenSimpleTutorial(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(SIMPLE_TUTORIAL_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function markSimpleTutorialSeen(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SIMPLE_TUTORIAL_SEEN_KEY, 'true');
    }
  } catch {
    // ignore storage errors in restricted environments
  }
}

function safeScrollTop(): void {
  if (typeof window === 'undefined' || typeof window.scrollTo !== 'function') return;
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) return;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

@Injectable({
  providedIn: 'root'
})
export class SiteModeService {
  private readonly initialMode = readStoredPreferredMode();

  readonly activeMode = signal<SiteExperienceMode>(this.initialMode ?? 'cybernetic');
  readonly activeSection = signal<SiteSection>('home');
  readonly isLockOpen = signal<boolean>(this.initialMode === null);
  readonly tutorialTriggerCount = signal<number>(0);
  private readonly pendingTutorial = signal<boolean>(false);

  selectMode(mode: SiteExperienceMode, options?: { openTutorial?: boolean }): void {
    this.activeMode.set(mode);
    this.activeSection.set('home');
    this.isLockOpen.set(false);
    storePreferredMode(mode);

    if (mode === 'simple' && options?.openTutorial !== false && !hasSeenSimpleTutorial()) {
      markSimpleTutorialSeen();
      this.pendingTutorial.set(true);
      this.tutorialTriggerCount.update((v) => v + 1);
    }

    safeScrollTop();
  }

  consumePendingTutorial(): boolean {
    if (!this.pendingTutorial()) return false;
    this.pendingTutorial.set(false);
    return true;
  }

  navigateTo(section: SiteSection): void {
    this.activeSection.set(section);
    safeScrollTop();
  }

  switchMode(mode: SiteExperienceMode): void {
    this.selectMode(mode, { openTutorial: mode === 'simple' });
  }

  openLockScreen(): void {
    this.isLockOpen.set(true);
  }
}
