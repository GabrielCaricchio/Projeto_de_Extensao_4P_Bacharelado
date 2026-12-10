import { TestBed } from '@angular/core/testing';
import { SIMPLE_TUTORIAL_SEEN_KEY, SiteModeService } from './site-mode.service';

describe('SiteModeService (TDD)', () => {
  let service: SiteModeService;

  beforeEach(() => {
    localStorage.removeItem(SIMPLE_TUTORIAL_SEEN_KEY);
    TestBed.configureTestingModule({});
    service = TestBed.inject(SiteModeService);
  });

  it('starts locked with home as default section', () => {
    expect(service.isLockOpen()).toBe(true);
    expect(service.activeMode()).toBe('cybernetic');
    expect(service.activeSection()).toBe('home');
  });

  it('switches sections cleanly via navigateTo and resets to home on mode selection', () => {
    service.selectMode('cybernetic');
    expect(service.isLockOpen()).toBe(false);
    expect(service.activeSection()).toBe('home');

    service.navigateTo('materiais');
    expect(service.activeSection()).toBe('materiais');

    service.navigateTo('chatbot');
    expect(service.activeSection()).toBe('chatbot');

    service.selectMode('simple');
    expect(service.activeSection()).toBe('home');
  });

  it('auto-triggers tutorial only on the first visit to Simple Mode', () => {
    expect(service.tutorialTriggerCount()).toBe(0);
    expect(localStorage.getItem(SIMPLE_TUTORIAL_SEEN_KEY)).toBeNull();

    // First entry into Simple Mode triggers tutorial and marks seen
    service.selectMode('simple');
    expect(service.tutorialTriggerCount()).toBe(1);
    expect(localStorage.getItem(SIMPLE_TUTORIAL_SEEN_KEY)).toBe('true');

    // Second entry into Simple Mode does NOT re-trigger automatically
    service.openLockScreen();
    service.selectMode('simple');
    expect(service.tutorialTriggerCount()).toBe(1);
  });
});
