import { Injectable, signal } from '@angular/core';

export type SiteExperienceMode = 'cybernetic' | 'simple';

@Injectable({
  providedIn: 'root'
})
export class SiteModeService {
  readonly activeMode = signal<SiteExperienceMode>('cybernetic');
  readonly isLockOpen = signal<boolean>(true);
  readonly tutorialTriggerCount = signal<number>(0);

  selectMode(mode: SiteExperienceMode, options?: { openTutorial?: boolean }): void {
    this.activeMode.set(mode);
    this.isLockOpen.set(false);

    if (mode === 'simple' && options?.openTutorial !== false) {
      this.tutorialTriggerCount.update((v) => v + 1);
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  switchMode(mode: SiteExperienceMode): void {
    this.selectMode(mode, { openTutorial: mode === 'simple' });
  }

  openLockScreen(): void {
    this.isLockOpen.set(true);
  }
}
