import { Injectable, signal } from '@angular/core';
import { SiteSection } from '../core/topic-filter';

export type SiteExperienceMode = 'cybernetic' | 'simple';

export const SIMPLE_TUTORIAL_SEEN_KEY = 'cybertech-simple-tutorial-seen';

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
  readonly activeMode = signal<SiteExperienceMode>('cybernetic');
  readonly activeSection = signal<SiteSection>('home');
  readonly isLockOpen = signal<boolean>(true);
  readonly tutorialTriggerCount = signal<number>(0);

  selectMode(mode: SiteExperienceMode, options?: { openTutorial?: boolean }): void {
    this.activeMode.set(mode);
    this.activeSection.set('home');
    this.isLockOpen.set(false);

    if (mode === 'simple' && options?.openTutorial !== false && !hasSeenSimpleTutorial()) {
      markSimpleTutorialSeen();
      this.tutorialTriggerCount.update((v) => v + 1);
    }

    safeScrollTop();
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
