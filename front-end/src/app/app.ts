import { Component, inject } from '@angular/core';
import { CyberneticSiteComponent } from './cybernetic-site/cybernetic-site';
import { SimpleSiteComponent } from './simple-site/simple-site';
import { ModeSelectorComponent } from './mode-selector/mode-selector';
import { SiteModeService } from './services/site-mode.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CyberneticSiteComponent, SimpleSiteComponent, ModeSelectorComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  readonly siteMode = inject(SiteModeService);
}
