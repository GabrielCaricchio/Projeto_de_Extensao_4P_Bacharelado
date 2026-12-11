import { Component, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import { SiteModeService } from '../services/site-mode.service';

@Component({
  selector: 'app-mode-selector',
  standalone: true,
  templateUrl: './mode-selector.html',
  styleUrl: './mode-selector.css'
})
export class ModeSelectorComponent {
  private readonly siteMode = inject(SiteModeService);

  private readonly simpleBtn = viewChild<ElementRef<HTMLButtonElement>>('simpleModeBtn');
  private readonly cyberBtn = viewChild<ElementRef<HTMLButtonElement>>('cyberModeBtn');

  constructor() {
    afterNextRender(() => {
      this.simpleBtn()?.nativeElement?.focus();
    });
  }

  chooseSimple(): void {
    this.siteMode.selectMode('simple', { openTutorial: true });
  }

  chooseCybernetic(): void {
    this.siteMode.selectMode('cybernetic');
  }

  onCardKeydown(event: KeyboardEvent, current: 'simple' | 'cybernetic'): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (current === 'simple') {
        this.cyberBtn()?.nativeElement?.focus();
      } else {
        this.simpleBtn()?.nativeElement?.focus();
      }
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (current === 'cybernetic') {
        this.simpleBtn()?.nativeElement?.focus();
      } else {
        this.cyberBtn()?.nativeElement?.focus();
      }
    }
  }
}
