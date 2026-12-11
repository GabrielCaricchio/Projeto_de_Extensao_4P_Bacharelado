import { Component, DestroyRef, afterNextRender, computed, effect, inject, signal } from '@angular/core';
import { TacticalAudioService } from '../services/tactical-audio.service';
import { ThemeService } from '../services/theme.service';
import { CHAT_HISTORY_LIMIT, ChatHistoryMessage, ChatService } from '../services/chat.service';
import { FontSizeService } from '../services/font-size.service';
import { SiteModeService } from '../services/site-mode.service';
import {
  Loop,
  WorldScene,
  makeCanvas,
  animateCanvas,
  accent,
  rgba,
  clamp,
  rand,
  pick,
  pointer,
  env,
  isMotionDisabled,
  redrawManagedCanvases,
  HUBS
} from '../core/cyber-engine';
import { TOPICS_DATA, QUIZ_QUESTIONS } from '../core/topics-data';
import {
  SECTION_NAV_ITEMS,
  SiteSection,
  TopicCategoryId,
  filterTopics
} from '../core/topic-filter';

@Component({
  selector: 'app-cybernetic-site',
  standalone: true,
  templateUrl: './cybernetic-site.html',
  styleUrl: './cybernetic-site.css'
})
export class CyberneticSiteComponent {
  private readonly audio = inject(TacticalAudioService);
  private readonly theme = inject(ThemeService);
  private readonly chat = inject(ChatService);
  private readonly fontSize = inject(FontSizeService);
  private readonly siteMode = inject(SiteModeService);
  private readonly destroyRef = inject(DestroyRef);

  readonly activeSection = this.siteMode.activeSection;
  readonly hudOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<TopicCategoryId>('all');
  readonly totalTopicsCount = TOPICS_DATA.length;
  readonly navItems = SECTION_NAV_ITEMS;
  readonly homeShortcuts = SECTION_NAV_ITEMS.filter((item) => item.id !== 'home');
  readonly mobileDockItems = SECTION_NAV_ITEMS.filter((item) => item.id !== 'faq');
  readonly filteredCount = computed(
    () => filterTopics(TOPICS_DATA, this.selectedCategory(), this.searchQuery()).length
  );

  private refreshScrollCallback: (() => void) | null = null;
  private applyTopicFiltersCallback: (() => void) | null = null;

  constructor() {
    effect(() => {
      const unlocked = !this.siteMode.isLockOpen() && this.siteMode.activeMode() === 'cybernetic';
      this.theme.syncBodyState(unlocked);
    });

    afterNextRender(() => {
      this.boot();
    });
  }

  toggleHud(): void {
    this.closeMobileDrawer();
    this.hudOpen.update((open) => !open);
  }

  navigateTo(section: SiteSection): void {
    this.hudOpen.set(false);
    this.closeMobileDrawer();
    this.siteMode.navigateTo(section);
    this.revealActiveSection(section);
    setTimeout(() => {
      this.refreshScrollCallback?.();
      redrawManagedCanvases();
    }, 20);
  }

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.applyTopicFiltersCallback?.();
  }

  resetMaterialsFilter(): void {
    this.selectedCategory.set('all');
    this.searchQuery.set('');
    if (typeof document !== 'undefined') {
      document.querySelectorAll('.topic-filter-btn').forEach((btn) => {
        btn.classList.toggle('active', (btn as HTMLElement).dataset['cat'] === 'all');
      });
    }
    this.applyTopicFiltersCallback?.();
  }

  private closeMobileDrawer(): void {
    if (typeof document === 'undefined') return;
    document.body.classList.remove('menu-open');
    const drawer = document.getElementById('mobileDrawer');
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    const toggle = document.getElementById('mobileToggle');
    toggle?.classList.remove('is-open', 'open');
    toggle?.setAttribute('aria-expanded', 'false');
  }

  private revealActiveSection(section: SiteSection): void {
    if (typeof document === 'undefined') return;
    const sectionIdMap: Record<SiteSection, string> = {
      home: 'hero',
      materiais: 'ameacas',
      chatbot: 'chatbot',
      quiz: 'quiz',
      faq: 'faq',
      ajuda: 'canaisAjuda'
    };
    const el = document.getElementById(sectionIdMap[section]);
    if (!el) return;
    const reveals = Array.from(el.querySelectorAll('[data-reveal]'));
    if (isMotionDisabled()) {
      reveals.forEach((node) => node.classList.add('in'));
      return;
    }
    reveals.forEach((node) => node.classList.remove('in'));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        reveals.forEach((node) => node.classList.add('in'));
      });
    });
  }

  backToLockScreen(): void {
    this.hudOpen.set(false);
    if (typeof document !== 'undefined') {
      document.body.classList.remove('modal-open', 'menu-open');
      this.closeMobileDrawer();
      const modal = document.getElementById('topicModal');
      modal?.classList.remove('open');
      modal?.setAttribute('aria-hidden', 'true');
    }
    this.theme.syncBodyState(false);
    this.siteMode.openLockScreen();
  }

  private boot(): void {
    if (typeof document === 'undefined') return;

    const audio = this.audio;
    const theme = this.theme;

    document.documentElement.classList.add('js');
    document.body.classList.remove('simple-mode-active');
    document.body.classList.add('cyber-mode-active', 'theme-cyan');
    theme.syncBodyState(!this.siteMode.isLockOpen() && this.siteMode.activeMode() === 'cybernetic');

    const intervals: number[] = [];
    const unsubscribers: Array<() => void> = [];
    const eventListeners: Array<{
      target: EventTarget;
      type: string;
      listener: EventListenerOrEventListenerObject;
      opts?: boolean | AddEventListenerOptions;
    }> = [];

    const listen = (
      target: EventTarget,
      type: string,
      listener: EventListenerOrEventListenerObject,
      opts?: boolean | AddEventListenerOptions
    ) => {
      target.addEventListener(type, listener, opts);
      eventListeners.push({ target, type, listener, opts });
    };

    const addInterval = (fn: () => void, ms: number): number => {
      const id = window.setInterval(fn, ms);
      intervals.push(id);
      return id;
    };

    const $ = (sel: string, root: ParentNode = document): HTMLElement | null => root.querySelector(sel);
    const $$ = (sel: string, root: ParentNode = document): HTMLElement[] => Array.from(root.querySelectorAll(sel));

    // -------------------------------------------------------------
    // 01. CURSOR RETICULAR & TEMA & HUD
    // -------------------------------------------------------------
    const initCyberCursor = () => {
      const cursor = $('#cyberCursor');
      if (!cursor) return;
      if (!env.fine || window.innerWidth <= 1024) {
        cursor.style.display = 'none';
        return;
      }

      listen(window, 'resize', () => {
        if (window.innerWidth <= 1024) {
          cursor.style.display = 'none';
          cursor.style.opacity = '0';
          cursor.classList.remove('hovering');
        } else if (env.fine) {
          cursor.style.display = '';
        }
      });

      let px = pointer.x;
      let py = pointer.y;
      listen(document, 'pointerleave', () => {
        cursor.style.opacity = '0';
      });

      const task = Loop.add((dt) => {
        if (isMotionDisabled()) {
          px = pointer.x;
          py = pointer.y;
          task.active = false;
        } else {
          const k = Math.min(1, dt * 14);
          px += (pointer.x - px) * k;
          py += (pointer.y - py) * k;
          if (Math.abs(pointer.x - px) < 0.3 && Math.abs(pointer.y - py) < 0.3) task.active = false;
        }
        cursor.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      });

      listen(
        window,
        'pointermove',
        () => {
          cursor.style.opacity = '1';
          if (isMotionDisabled()) {
            px = pointer.x;
            py = pointer.y;
            cursor.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
            return;
          }
          task.active = true;
          Loop.wake();
        },
        { passive: true }
      );

      const sel =
        'a, button, input, select, textarea, [role="button"], .faq-trigger, .threat-card, .importance-card, .article-card, .holo-pillar-card';
      listen(document, 'pointerover', (e: Event) => {
        const t = (e.target as Element).closest && (e.target as Element).closest(sel);
        if (t) {
          cursor.classList.add('hovering');
          audio.playTone(1100, 0.04, 'sine', 0.02);
        }
      });
      listen(document, 'pointerout', (e: Event) => {
        const t = (e.target as Element).closest && (e.target as Element).closest(sel);
        if (t) cursor.classList.remove('hovering');
      });
    };

    const initHudControls = () => {
      const appearanceBtn = $('#appearanceToggleBtn');
      const appearanceText = $('#appearanceStatusText');
      const syncAppearanceUi = () => {
        const isLight = theme.appearance() === 'light';
        if (appearanceBtn) {
          appearanceBtn.classList.toggle('is-light', isLight);
          appearanceBtn.setAttribute('aria-pressed', String(isLight));
          appearanceBtn.setAttribute(
            'aria-label',
            isLight
              ? 'Alternar para tema escuro (atual: tema claro)'
              : 'Alternar para tema claro (atual: tema escuro)'
          );
        }
        if (appearanceText) appearanceText.textContent = isLight ? 'CLARO' : 'ESCURO';
      };
      if (appearanceBtn) {
        listen(appearanceBtn, 'click', () => {
          theme.toggleAppearance();
          syncAppearanceUi();
        });
      }
      unsubscribers.push(theme.onAppearanceChange(() => syncAppearanceUi()));
      syncAppearanceUi();

      const staticBtn = $('#staticModeToggleBtn');
      const staticText = $('#staticStatusText');
      const syncStaticUi = () => {
        const isStatic = theme.staticMode();
        if (staticBtn) {
          staticBtn.classList.toggle('is-on', isStatic);
          staticBtn.setAttribute('aria-pressed', String(isStatic));
          staticBtn.setAttribute(
            'aria-label',
            isStatic
              ? 'Desativar modo estático e retomar animações (ligado)'
              : 'Ativar modo estático sem animações (desligado)'
          );
        }
        if (staticText) staticText.textContent = isStatic ? 'ON' : 'OFF';
      };
      if (staticBtn) {
        listen(staticBtn, 'click', () => {
          theme.toggleStaticMode();
          syncStaticUi();
        });
      }
      unsubscribers.push(theme.onStaticModeChange(() => syncStaticUi()));
      syncStaticUi();

      const audioBtn = $('#audioToggleBtn');
      const audioText = $('#audioStatusText');

      if (audioBtn) {
        listen(audioBtn, 'click', () => {
          const isEnabled = audio.toggleAudio();
          audioBtn.classList.toggle('is-on', isEnabled);
          audioBtn.setAttribute('aria-pressed', String(isEnabled));
          audioBtn.setAttribute(
            'aria-label',
            isEnabled ? 'Desativar efeitos sonoros (ligado)' : 'Ativar efeitos sonoros (desligado)'
          );
          if (audioText) audioText.textContent = isEnabled ? 'ON' : 'OFF';
        });
      }

      // Tamanho da fonte (A− / A+ / restaurar)
      const fontDec = $('#fontDecreaseBtn') as HTMLButtonElement | null;
      const fontInc = $('#fontIncreaseBtn') as HTMLButtonElement | null;
      const fontReset = $('#fontResetBtn') as HTMLButtonElement | null;
      const fontValue = $('#fontSizeValue');
      const fontSvc = this.fontSize;

      const syncFontUi = () => {
        const pct = fontSvc.percent();
        if (fontValue) fontValue.textContent = `${pct}%`;
        if (fontDec) fontDec.disabled = !fontSvc.canDecrease();
        if (fontInc) fontInc.disabled = !fontSvc.canIncrease();
        if (fontReset) fontReset.setAttribute('aria-label', `Restaurar tamanho padrão da fonte (atual: ${pct}%)`);
      };
      const changeFont = (action: () => void) => {
        action();
        syncFontUi();
        Scroll.refresh();
        audio.playTone(780, 0.04, 'sine', 0.03);
      };
      if (fontDec) listen(fontDec, 'click', () => changeFont(() => fontSvc.decrease()));
      if (fontInc) listen(fontInc, 'click', () => changeFont(() => fontSvc.increase()));
      if (fontReset) listen(fontReset, 'click', () => changeFont(() => fontSvc.reset()));
      syncFontUi();

      // Painel de Ajustes (fechar ao clicar fora ou pressionar Escape)
      const hudPanel = $('#tacticalHud');
      const hudToggleBtn = $('#cyberHudToggleBtn');
      listen(document, 'keydown', (e: Event) => {
        if ((e as KeyboardEvent).key === 'Escape' && this.hudOpen()) {
          this.hudOpen.set(false);
        }
      });
      listen(document, 'click', (e: Event) => {
        const target = e.target as Node;
        if (
          this.hudOpen() &&
          hudPanel &&
          !hudPanel.contains(target) &&
          (!hudToggleBtn || !hudToggleBtn.contains(target))
        ) {
          this.hudOpen.set(false);
        }
      });

      // Menu Móvel
      const toggle = $('#mobileToggle');
      const drawer = $('#mobileDrawer');
      if (toggle && drawer) {
        const setOpen = (open: boolean) => {
          drawer.classList.toggle('open', open);
          toggle.classList.toggle('is-open', open);
          toggle.setAttribute('aria-expanded', String(open));
          toggle.setAttribute('aria-label', open ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
          drawer.setAttribute('aria-hidden', String(!open));
          document.body.classList.toggle('menu-open', open);
        };
        listen(toggle, 'click', () => setOpen(!drawer.classList.contains('open')));
        $$('.mobile-link', drawer).forEach((l) => listen(l, 'click', () => setOpen(false)));
        $$('.mobile-drawer-btn', drawer).forEach((l) => listen(l, 'click', () => setOpen(false)));
        listen(document, 'keydown', (e: Event) => {
          if ((e as KeyboardEvent).key === 'Escape') setOpen(false);
        });
        listen(document, 'click', (e: Event) => {
          const target = e.target as Node;
          if (drawer.classList.contains('open') && !drawer.contains(target) && !toggle.contains(target)) {
            setOpen(false);
          }
        });
        listen(window, 'resize', () => {
          if (window.innerWidth > 1060) setOpen(false);
        });
      }
    };

    // -------------------------------------------------------------
    // 02. MOTOR DE ROLAGEM
    // -------------------------------------------------------------
    const Scroll = (() => {
      let scrubs: HTMLElement[] = [];
      let scenes: Array<{ el: HTMLElement; rgb: number[] }> = [];
      let ticking = false;
      let lastY = window.scrollY || 0;
      const listeners: Array<(scrollY: number, vh: number) => void> = [];
      const root = document.documentElement;
      const progressBar = $('#scrollProgress');
      const header = $('#mainHeader');

      function collect() {
        scrubs = $$('[data-scrub]');
        scenes = $$('[data-scene]').map((el) => ({
          el,
          rgb: (el.dataset['scene'] || '0,229,255').split(',').map(Number)
        }));
      }

      function update() {
        ticking = false;
        const vh = window.innerHeight;
        const y = window.scrollY || 0;
        const max = Math.max(1, document.documentElement.scrollHeight - vh);
        const p = clamp(y / max, 0, 1);
        if (progressBar) progressBar.style.width = (p * 100).toFixed(2) + '%';
        if (header) header.classList.toggle('scrolled', y > 40);

        Loop.scrollVel = (y - lastY) / Math.max(0.016, 0.05);
        lastY = y;

        for (let i = 0; i < scrubs.length; i++) {
          const el = scrubs[i];
          const r = el.getBoundingClientRect();
          const passage = clamp((vh - r.top) / (vh + r.height), 0, 1);
          const center = (r.top + r.height / 2 - vh / 2) / vh;
          const exit = clamp(-r.top / r.height, 0, 1);
          const enter = clamp((vh - r.top) / vh, 0, 1);
          el.style.setProperty('--p', passage.toFixed(4));
          el.style.setProperty('--c', center.toFixed(4));
          el.style.setProperty('--e', exit.toFixed(4));
          el.style.setProperty('--n', enter.toFixed(4));
        }

        // Iluminação da cena
        if (scenes.length) {
          let sumW = 0,
            sr = 0,
            sg = 0,
            sb = 0;
          for (let i = 0; i < scenes.length; i++) {
            const sc = scenes[i];
            const r = sc.el.getBoundingClientRect();
            const w = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
            if (w > 0) {
              sumW += w;
              sr += sc.rgb[0] * w;
              sg += sc.rgb[1] * w;
              sb += sc.rgb[2] * w;
            }
          }
          if (sumW > 0) {
            root.style.setProperty(
              '--scene-rgb',
              `${Math.round(sr / sumW)}, ${Math.round(sg / sumW)}, ${Math.round(sb / sumW)}`
            );
          }
        }

        listeners.forEach((fn) => fn(y, vh));
      }

      function onScroll() {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      }

      return {
        init() {
          collect();
          listen(window, 'scroll', onScroll, { passive: true });
          listen(window, 'resize', () => {
            collect();
            update();
          });
          update();
        },
        onUpdate(fn: (scrollY: number, vh: number) => void) {
          listeners.push(fn);
        },
        refresh() {
          collect();
          update();
        }
      };
    })();

    // -------------------------------------------------------------
    // 03. CANVAS DE FUNDO
    // -------------------------------------------------------------
    const initBackgroundCanvas = () => {
      const canvas = $('#bgCanvas') as HTMLCanvasElement | null;
      if (!canvas) return;
      const c = makeCanvas(canvas, 1.5);
      const count = env.mobile ? 14 : 34;
      const parts = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.random(),
        vx: rand(-0.012, 0.012),
        vy: rand(-0.012, 0.012),
        r: rand(0.6, 1.8),
        a: rand(0.2, 0.55)
      }));
      const LINK = 130;
      animateCanvas(
        c,
        (dt) => {
          const { ctx, w, h } = c;
          ctx.clearRect(0, 0, w, h);
          const col = accent(Loop.mix);
          for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if (p.x < 0) p.x = 1;
            if (p.x > 1) p.x = 0;
            if (p.y < 0) p.y = 1;
            if (p.y > 1) p.y = 0;
            const px = p.x * w,
              py = p.y * h;
            ctx.fillStyle = rgba(col, p.a * 0.45);
            ctx.fillRect(px, py, p.r, p.r);
            for (let j = i + 1; j < parts.length; j++) {
              const q = parts[j];
              const dx = px - q.x * w,
                dy = py - q.y * h;
              const d2 = dx * dx + dy * dy;
              if (d2 < LINK * LINK) {
                ctx.strokeStyle = rgba(col, (1 - Math.sqrt(d2) / LINK) * 0.09);
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(q.x * w, q.y * h);
                ctx.stroke();
              }
            }
          }
        },
        { alwaysAnimate: false }
      );
    };

    // -------------------------------------------------------------
    // 04. HERO CINEMATOGRÁFICO
    // -------------------------------------------------------------
    const initHero = () => {
      const canvas = $('#heroWorldCanvas') as HTMLCanvasElement | null;
      const hero = $('#hero');
      if (!canvas || !hero) return;

      const scene = new WorldScene(canvas, { mode: 'hero' });
      animateCanvas(scene.c, (dt, t, still) => scene.draw(dt, t, still));

      const timers: number[] = [];
      const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
      const reveal = (el: HTMLElement | null) => el && el.classList.add('revealed');
      const panels = $$('.hud-panel');
      const steps: Array<[number, () => void]> = [
        [900, () => panels.forEach((p, i) => window.setTimeout(() => p.classList.add('in'), i * 160))],
        [400, () => reveal($('#heroTitle'))],
        [750, () => reveal($('#heroDesc'))],
        [1050, () => reveal($('#heroCtas'))],
        [1350, () => $('#scrollDownIndicator')?.classList.add('in')]
      ];

      const finishNow = () => {
        timers.forEach(clearTimeout);
        steps.forEach((s) => s[1]());
        scene.skipIntro();
      };

      if (isMotionDisabled()) {
        finishNow();
      } else {
        steps.forEach((s) => at(s[0], s[1]));
        listen(
          window,
          'wheel',
          () => {
            if (performance.now() / 1000 - scene.start < 3.4) finishNow();
          },
          { once: true, passive: true }
        );
      }
      unsubscribers.push(
        theme.onStaticModeChange((enabled) => {
          if (enabled) finishNow();
        })
      );

      // Feed de eventos simulados
      const feed = $('#heroFeedList');
      const TYPES: Array<[string, string]> = [
        ['Phishing WhatsApp', 'phishing'],
        ['Fake News com IA', 'apt'],
        ['Golpe Pix Falso', 'ransom'],
        ['Malware em Game', 'ddos'],
        ['Perfil Clonado', 'phishing']
      ];
      let counter = 101;
      const clock = () => {
        const d = new Date();
        return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
      };

      function addFeed() {
        if (!feed) return;
        const red = Loop.mix > 0.5;
        const ty = pick(TYPES);
        const status = red && Math.random() < 0.5 ? 'em verificação' : pick(['bloqueado', 'alertado', 'mitigado']);
        const li = document.createElement('li');
        const mk = (cls: string, txt: string) => {
          const s = document.createElement('span');
          s.className = cls;
          s.textContent = txt;
          return s;
        };
        li.append(
          mk('f-time', clock()),
          mk('f-id', 'EDU-' + String(counter++).padStart(4, '0')),
          mk(`f-t t-${ty[1]}`, ty[0]),
          mk('f-h', pick(HUBS).name),
          mk(`f-s ${status === 'em verificação' ? 's-warn' : 's-ok'}`, status)
        );
        feed.prepend(li);
        while (feed.children.length > 5) feed.lastElementChild?.remove();
      }
      for (let i = 0; i < 5; i++) addFeed();

      // Barras de carga de sensores
      const barsBox = $('#heroBars');
      const bars: Array<{ el: HTMLElement; v: number }> = [];
      if (barsBox) {
        for (let i = 0; i < 18; i++) {
          const b = document.createElement('i');
          b.className = 'hp-bar';
          barsBox.appendChild(b);
          bars.push({ el: b, v: rand(0.25, 0.7) });
        }
      }

      function tickBars() {
        const red = Loop.mix > 0.5;
        bars.forEach((b) => {
          b.v = clamp(b.v + rand(-0.18, 0.18) + (red ? 0.03 : -0.01), 0.12, 1);
          b.el.style.setProperty('--h', b.v.toFixed(2));
          b.el.classList.toggle('hot', b.v > 0.82);
        });
      }
      tickBars();

      theme.onThemeChange(() => {
        addFeed();
        tickBars();
      });

      let heroVisible = true;
      if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((en) => {
          heroVisible = en[0].isIntersecting;
        }).observe(hero);
      }
      addInterval(() => {
        if (!isMotionDisabled() && heroVisible && !document.hidden) addFeed();
      }, 2400);
      addInterval(() => {
        if (!isMotionDisabled() && heroVisible && !document.hidden) tickBars();
      }, 950);
    };

    // -------------------------------------------------------------
    // 08. FAQ ACCORDION
    // -------------------------------------------------------------
    const initFaqAccordion = () => {
      const items = $$('.faq-item');
      items.forEach((item, idx) => {
        const trigger = $('.faq-trigger', item);
        const content = $('.faq-content', item);
        if (!trigger || !content) return;
        content.id = content.id || `faq-panel-${idx}`;
        trigger.setAttribute('aria-controls', content.id);
        listen(trigger, 'click', () => {
          const wasActive = item.classList.contains('active');
          items.forEach((o) => {
            o.classList.remove('active');
            const t = $('.faq-trigger', o),
              ch = $('.faq-chevron', o);
            if (t) t.setAttribute('aria-expanded', 'false');
            if (ch) ch.textContent = '+';
          });
          if (!wasActive) {
            item.classList.add('active');
            trigger.setAttribute('aria-expanded', 'true');
            const ch = $('.faq-chevron', item);
            if (ch) ch.textContent = '−';
            audio.playTone(820, 0.05, 'sine', 0.03);
          }
        });
      });
    };

    // -------------------------------------------------------------
    // 14. EFEITOS DE CARTÃO E BOTÕES
    // -------------------------------------------------------------
    const initCardFX = () => {
      $$('.threat-svg').forEach((svg) => {
        Array.from(svg.querySelectorAll('path, circle, rect')).forEach((p, i) => {
          if (p.hasAttribute('stroke-dasharray')) return;
          p.setAttribute('pathLength', '1');
          p.classList.add('draw');
          (p as HTMLElement).style.setProperty('--k', String(i));
        });
      });

      if (!env.fine) return;
      const sel = '.threat-card, .quiz-card, .help-channel-card';
      let raf = 0,
        last: HTMLElement | null = null;
      const reset = (el: HTMLElement) => {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      };

      unsubscribers.push(
        theme.onStaticModeChange((enabled) => {
          if (enabled) {
            $$(sel).forEach((el) => reset(el));
            last = null;
          }
        })
      );

      listen(
        document,
        'pointermove',
        (e: Event) => {
          if (isMotionDisabled()) {
            if (last) {
              reset(last);
              last = null;
            }
            return;
          }
          const target = e.target as Element;
          const el = (target.closest && target.closest(sel)) as HTMLElement | null;
          if (!el) {
            if (last) {
              reset(last);
              last = null;
            }
            return;
          }
          if (last && last !== el) reset(last);
          last = el;
          if (raf) return;
          raf = requestAnimationFrame(() => {
            raf = 0;
            if (isMotionDisabled()) return;
            const r = el.getBoundingClientRect();
            const x = pointer.x - r.left,
              y = pointer.y - r.top;
            el.style.setProperty('--mx', x + 'px');
            el.style.setProperty('--my', y + 'px');
            if (el.hasAttribute('data-tilt')) {
              el.style.setProperty('--rx', ((y / r.height - 0.5) * -7).toFixed(2) + 'deg');
              el.style.setProperty('--ry', ((x / r.width - 0.5) * 7).toFixed(2) + 'deg');
            }
          });
        },
        { passive: true }
      );
    };

    const initButtons = () => {
      listen(document, 'pointerdown', (e: Event) => {
        const me = e as MouseEvent;
        const b = (me.target as Element).closest && (me.target as Element).closest('.btn');
        if (!b || isMotionDisabled()) return;
        const r = b.getBoundingClientRect();
        const s = document.createElement('i');
        s.className = 'btn-ripple';
        s.style.left = me.clientX - r.left + 'px';
        s.style.top = me.clientY - r.top + 'px';
        b.appendChild(s);
        window.setTimeout(() => s.remove(), 650);
      });

      if (!env.fine) return;
      const magBtns = $$('.btn-magnetic');
      unsubscribers.push(
        theme.onStaticModeChange((enabled) => {
          if (enabled) magBtns.forEach((b) => { b.style.translate = ''; });
        })
      );
      magBtns.forEach((b) => {
        listen(b, 'pointermove', (e: Event) => {
          if (isMotionDisabled()) {
            b.style.translate = '';
            return;
          }
          const me = e as MouseEvent;
          const r = b.getBoundingClientRect();
          const dx = (me.clientX - (r.left + r.width / 2)) / r.width;
          const dy = (me.clientY - (r.top + r.height / 2)) / r.height;
          b.style.translate = `${(dx * 10).toFixed(1)}px ${(dy * 8).toFixed(1)}px`;
          b.style.setProperty('--sx', (((me.clientX - r.left) / r.width) * 100).toFixed(0) + '%');
        });
        listen(b, 'pointerleave', () => {
          b.style.translate = '';
        });
      });
    };

    // -------------------------------------------------------------
    // 16. MOTOR DE REVELAÇÕES
    // -------------------------------------------------------------
    const splitWords = (el: HTMLElement) => {
      if (!el || el.dataset['split']) return;
      const text = el.textContent?.trim() || '';
      el.setAttribute('aria-label', text);
      el.dataset['split'] = '1';
      el.textContent = '';
      text.split(/\s+/).forEach((word, i) => {
        const mask = document.createElement('span');
        mask.className = 'sw';
        mask.setAttribute('aria-hidden', 'true');
        const inner = document.createElement('span');
        inner.className = 'sw-i';
        inner.style.setProperty('--i', String(i));
        inner.textContent = word;
        mask.appendChild(inner);
        el.appendChild(mask);
        el.appendChild(document.createTextNode(' '));
      });
    };

    const prepareReveals = () => {
      $$('.section-title').forEach((el) => {
        splitWords(el);
        el.setAttribute('data-reveal', 'words');
      });

      const rules: Array<[string, string | ((el: HTMLElement, i: number) => string)]> = [
        ['.section-tag', 'tag'],
        ['.section-subtitle', 'up'],
        ['.demo-mode-badge', 'up'],
        ['.threat-card', (_el, i) => ['left', 'up', 'right'][i % 3]],
        ['.faq-item', 'line'],
        ['.quiz-card', 'frame'],
        ['.help-channel-card', 'up']
      ];

      rules.forEach(([sel, kind]) => {
        const groups = new Map<HTMLElement, number>();
        $$(sel).forEach((el) => {
          if (el.hasAttribute('data-reveal')) return;
          const parent = el.parentElement as HTMLElement;
          const idx = groups.get(parent) || 0;
          groups.set(parent, idx + 1);
          el.setAttribute('data-reveal', typeof kind === 'function' ? kind(el, idx) : kind);
          const row = sel === '.threat-card' ? Math.floor(idx / 3) : 0;
          el.style.setProperty(
            '--d',
            (sel === '.threat-card' ? (idx % 3) * 0.1 + row * 0.05 : idx * 0.09).toFixed(2) + 's'
          );
        });
      });

      $$('.hero-section').forEach((el) => el.setAttribute('data-scrub', ''));
    };

    const initRevealObserver = () => {
      let pending = $$('[data-reveal]');
      const revealAllPending = () => {
        pending.forEach((el) => el.classList.add('in'));
        pending = [];
      };
      if (isMotionDisabled()) {
        revealAllPending();
      }
      unsubscribers.push(
        theme.onStaticModeChange((enabled) => {
          if (enabled) revealAllPending();
        })
      );
      const check = (_y?: number, vh?: number) => {
        if (!pending.length) return;
        if (isMotionDisabled()) {
          revealAllPending();
          return;
        }
        const h = vh || window.innerHeight;
        const rects = pending.map((el) => ({
          hidden: Boolean(el.closest('[hidden]')),
          rect: el.getBoundingClientRect()
        }));
        const still: HTMLElement[] = [];
        pending.forEach((el, i) => {
          const { hidden, rect } = rects[i];
          if (!hidden && rect.top < h * 0.9) el.classList.add('in');
          else still.push(el);
        });
        pending = still;
      };
      Scroll.onUpdate(check);
      check();
    };

    // -------------------------------------------------------------
    // 17. EXPLORADOR DE TEMAS & GUIA DIDÁTICO MODAL
    // -------------------------------------------------------------
    const initTopicExplorer = () => {
      const filterBtns = $$('.topic-filter-btn');
      const cards = $$('.threat-card[data-cat]');
      const modal = $('#topicModal');
      const closeBtn = $('#closeTopicModalBtn');
      const dismissBtn = $('#btnDismissTopicModal');
      const goToQuizBtn = $('#btnGoToQuizFromModal');

      const applyTopicFilters = () => {
        const matches = filterTopics(TOPICS_DATA, this.selectedCategory(), this.searchQuery());
        const visibleIds = new Set(matches.map((t) => t.id));
        cards.forEach((c) => {
          const tid = c.dataset['topicId'] || '';
          c.classList.toggle('is-hidden', !visibleIds.has(tid));
        });
        Scroll.refresh();
      };
      this.applyTopicFiltersCallback = applyTopicFilters;

      filterBtns.forEach((btn) => {
        listen(btn, 'click', () => {
          filterBtns.forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const cat = (btn.dataset['cat'] || 'all') as TopicCategoryId;
          this.selectedCategory.set(cat);
          applyTopicFilters();
          audio.playTone(850, 0.05, 'sine', 0.03);
        });
      });

      if (!modal) return;

      const openModal = (topicId: string) => {
        const topic = TOPICS_DATA.find((t) => t.id === topicId);
        if (!topic) return;

        const badge = $('#topicModalBadge');
        if (badge) {
          badge.textContent = `TEMA ${topic.number} // ${topic.badge}`;
          badge.className = `threat-badge ${topic.badgeClass}`;
        }

        const title = $('#topicModalTitle');
        if (title) title.textContent = topic.title;

        const entendaTitle = $('#topicModalEntendaTitle');
        if (entendaTitle) entendaTitle.textContent = topic.entenda.title;

        const entendaText = $('#topicModalEntendaText');
        if (entendaText) entendaText.textContent = topic.entenda.text;

        const escapeHtml = (value: string): string =>
          value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

        const entendaConcept = $('#topicModalEntendaConcept');
        if (entendaConcept) {
          entendaConcept.innerHTML =
            `<span style="display:inline-flex;align-items:center;gap:6px;vertical-align:middle;">` +
            `<svg class="topic-concept-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
            `<path d="M10 2.5a5 5 0 0 0-3 9c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a5 5 0 0 0-3-9Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>` +
            `<path d="M8.3 15.8h3.4M8.8 17.6h2.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>` +
            `</svg>` +
            `<span><strong>DICA CHAVE:</strong> ${escapeHtml(topic.entenda.conceitoChave)}</span></span>`;
        }

        const exBox = $('#topicModalExemplos');
        if (exBox) {
          exBox.innerHTML = '';
          topic.reconheca.exemplos.forEach((ex) => {
            const d = document.createElement('div');
            d.className = 'topic-exemplo-item';
            d.innerHTML = `<strong class="topic-ex-title">• ${escapeHtml(ex.title)}:</strong> <span class="topic-ex-desc">${escapeHtml(ex.desc)}</span>`;
            exBox.appendChild(d);
          });
          if (topic.reconheca.sinaisAlerta.length) {
            const sa = document.createElement('div');
            sa.className = 'topic-sinais-alerta';
            sa.innerHTML =
              `<strong class="topic-sinais-heading">` +
              `<svg style="width:14px;height:14px;flex-shrink:0;" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
              `<path d="M10 3L2.4 16.5h15.2L10 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>` +
              `<path d="M10 8v4M10 14.3h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>` +
              `</svg><span>SINAIS DE ALERTA:</span></strong>`;
            const ul = document.createElement('ul');
            ul.className = 'topic-list-items';
            topic.reconheca.sinaisAlerta.forEach((s) => {
              const li = document.createElement('li');
              li.textContent = s;
              ul.appendChild(li);
            });
            sa.appendChild(ul);
            exBox.appendChild(sa);
          }
        }

        const prevList = $('#topicModalPrevinaseList');
        if (prevList) {
          prevList.innerHTML = '';
          topic.previnase.passos.forEach((p) => {
            const li = document.createElement('li');
            li.textContent = p;
            prevList.appendChild(li);
          });
        }

        const agirList = $('#topicModalSaibaAgirList');
        if (agirList) {
          agirList.innerHTML = '';
          topic.saibaAgir.orientacoes.forEach((o) => {
            const li = document.createElement('li');
            li.textContent = o;
            agirList.appendChild(li);
          });
        }
        const acolhimento = $('#topicModalAcolhimento');
        if (acolhimento) {
          acolhimento.innerHTML =
            `<span style="display:inline-flex;align-items:flex-start;gap:6px;">` +
            `<svg class="topic-acolhimento-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
            `<path d="M3 10.5l3.2-3.2a2.2 2.2 0 0 1 3.1 0l1 1a1.7 1.7 0 0 0 2.4 0l.8-.8a2.2 2.2 0 0 1 3.1 0L17.5 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
            `<path d="M3.5 11.2l4.1 4a1.6 1.6 0 0 0 2.2 0l.5-.5m0 0l2.1 1.4a1.5 1.5 0 0 0 2-.2l2.6-2.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>` +
            `</svg><span><strong>ACOLHIMENTO E APOIO:</strong> ${escapeHtml(topic.saibaAgir.acolhimento)}</span></span>`;
        }

        const chkList = $('#topicModalChecklist');
        if (chkList) {
          chkList.innerHTML = '';
          topic.revise.checklist.forEach((c) => {
            const li = document.createElement('li');
            li.textContent = c;
            chkList.appendChild(li);
          });
        }

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-open');
        audio.playTone(920, 0.08, 'sine', 0.04);
      };

      const closeModal = () => {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
        audio.playTone(540, 0.05, 'sine', 0.02);
      };

      $$('.btn-open-topic-guide').forEach((btn) => {
        listen(btn, 'click', (e: Event) => {
          e.stopPropagation();
          const card = (btn.closest && btn.closest('.threat-card')) as HTMLElement | null;
          const tid = card?.dataset['topicId'] || '';
          if (tid) openModal(tid);
        });
      });

      cards.forEach((card) => {
        listen(card, 'click', () => {
          const tid = card.dataset['topicId'] || '';
          if (tid) openModal(tid);
        });
      });

      if (closeBtn) listen(closeBtn, 'click', closeModal);
      if (dismissBtn) listen(dismissBtn, 'click', closeModal);
      if (goToQuizBtn) {
        listen(goToQuizBtn, 'click', (e: Event) => {
          e.preventDefault();
          closeModal();
          this.navigateTo('quiz');
        });
      }

      const askBotTopicBtn = $('#btnAskBotAboutTopic');
      if (askBotTopicBtn) {
        listen(askBotTopicBtn, 'click', () => {
          const titleEl = $('#topicModalTitle');
          const topicTitle = titleEl ? titleEl.textContent?.trim() : 'segurança digital';
          closeModal();
          this.navigateTo('chatbot');
          const chatInput = $('#chatInputText') as HTMLInputElement | null;
          if (chatInput) {
            chatInput.value = `Como me proteger no tema ${topicTitle}? Quais as principais orientações da CyberTech?`;
            chatInput.focus();
          }
        });
      }

      listen(modal, 'click', (e: Event) => {
        if (e.target === modal) closeModal();
      });

      listen(document, 'keydown', (e: Event) => {
        if ((e as KeyboardEvent).key === 'Escape' && modal.classList.contains('open')) {
          closeModal();
        }
      });
    };

    // -------------------------------------------------------------
    // 17.5. CHATBOT EDUCATIVO CYBERTECH
    // -------------------------------------------------------------
    const initChatbot = () => {
      const chatForm = $('#chatForm') as HTMLFormElement | null;
      const chatInput = $('#chatInputText') as HTMLInputElement | null;
      const chatSendBtn = $('#chatSendBtn') as HTMLButtonElement | null;
      const feed = $('#chatMessagesFeed');
      const typingIndicator = $('#chatTypingIndicator');
      const historyCountEl = $('#cyberChatHistoryCount');
      const clearHistoryBtn = $('#cyberClearChatBtn') as HTMLButtonElement | null;
      const welcomeRow = feed?.querySelector('.chat-bubble-row')?.cloneNode(true) as HTMLElement | null;

      let isSending = false;

      const escapeHtml = (value: string): string =>
        value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const formatBotText = (text: string): string => {
        let safe = escapeHtml(text);
        safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        const paras = safe.split(/\n\n+/);
        return paras
          .map((p) => {
            const lines = p
              .split(/\n/)
              .map((l) => {
                if (l.trim().startsWith('•') || l.trim().startsWith('-')) {
                  return `<span style="display: block; padding-left: 14px; text-indent: -14px;">${l.trim()}</span>`;
                }
                return l;
              })
              .join('<br>');
            return `<p style="margin: 0 0 8px;">${lines}</p>`;
          })
          .join('');
      };

      const createMessageRow = (entry: ChatHistoryMessage): HTMLElement => {
        const isUser = entry.sender === 'user';
        const row = document.createElement('div');
        row.className = `chat-bubble-row ${isUser ? 'user-row' : 'bot-row'}`;
        row.dataset['sender'] = entry.sender;

        const avatar = document.createElement('div');
        avatar.className = `chat-avatar ${isUser ? 'user-avatar' : 'bot-avatar'}`;
        avatar.setAttribute('aria-hidden', 'true');
        avatar.innerHTML = isUser
          ? '<svg class="chat-avatar-icon" width="21" height="21" style="width:21px;height:21px;display:block;flex-shrink:0;" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.5" r="3.5" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
          : '<svg class="chat-avatar-icon" width="21" height="21" style="width:21px;height:21px;display:block;flex-shrink:0;" viewBox="0 0 24 24" fill="none"><path d="M12 3v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="2.5" r="1.3" fill="currentColor"/><rect x="4" y="6" width="16" height="13" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M2 11v3M22 11v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9.2" cy="11.5" r="1.4" fill="currentColor"/><circle cx="14.8" cy="11.5" r="1.4" fill="currentColor"/><path d="M8.5 15.5h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

        const contentHtml = isUser
          ? `<p style="margin: 0;">${escapeHtml(entry.text)}</p>`
          : entry.isError
            ? `<p class="bot-unavailable-text" style="margin: 0;"><strong>${escapeHtml(entry.text)}</strong></p>`
            : formatBotText(entry.text);

        const bubble = document.createElement('div');
        bubble.className = `chat-bubble ${isUser ? 'user-bubble' : 'bot-bubble'}`;
        bubble.innerHTML =
          `<div class="chat-sender"><strong>${escapeHtml(entry.senderName)}</strong></div>` +
          `${contentHtml}` +
          `<span class="chat-time">${escapeHtml(entry.time)}</span>`;

        row.appendChild(avatar);
        row.appendChild(bubble);
        return row;
      };

      const renderChatHistory = () => {
        const saved = this.chat.history();
        if (historyCountEl) {
          historyCountEl.textContent = `Histórico: ${saved.length}/${CHAT_HISTORY_LIMIT}`;
        }
        if (clearHistoryBtn) {
          clearHistoryBtn.hidden = saved.length === 0;
          clearHistoryBtn.disabled = isSending;
        }
        if (!feed) return;
        feed.innerHTML = '';
        if (saved.length < CHAT_HISTORY_LIMIT && welcomeRow) {
          feed.appendChild(welcomeRow.cloneNode(true));
        }
        saved.forEach((entry) => {
          feed.appendChild(createMessageRow(entry));
        });
        feed.scrollTop = feed.scrollHeight;
      };

      const sendMessage = (text: string) => {
        const msg = text.trim();
        if (!msg || isSending) return;

        isSending = true;
        if (chatSendBtn) chatSendBtn.disabled = true;
        if (clearHistoryBtn) clearHistoryBtn.disabled = true;
        if (chatInput) chatInput.value = '';

        const request$ = this.chat.sendMessageAndSave(msg);
        renderChatHistory();

        if (typingIndicator) {
          typingIndicator.style.display = 'flex';
          if (feed) feed.scrollTop = feed.scrollHeight;
        }

        audio.playTone(950, 0.04, 'sine', 0.02);

        request$.subscribe({
          next: ({ isUnavailable }) => {
            isSending = false;
            if (chatSendBtn) chatSendBtn.disabled = false;
            if (typingIndicator) typingIndicator.style.display = 'none';

            renderChatHistory();
            if (isUnavailable) {
              audio.playAlertTone();
            } else {
              audio.playContainmentShield();
            }
            Scroll.refresh();
          },
          error: () => {
            isSending = false;
            if (chatSendBtn) chatSendBtn.disabled = false;
            if (typingIndicator) typingIndicator.style.display = 'none';

            renderChatHistory();
            audio.playAlertTone();
            Scroll.refresh();
          }
        });
      };

      if (clearHistoryBtn) {
        listen(clearHistoryBtn, 'click', () => {
          if (isSending) return;
          this.chat.clearHistory();
          renderChatHistory();
          Scroll.refresh();
        });
      }

      if (chatForm) {
        listen(chatForm, 'submit', (e: Event) => {
          e.preventDefault();
          if (chatInput) sendMessage(chatInput.value);
        });
      }

      $$('.suggestion-chip').forEach((chip) => {
        listen(chip, 'click', () => {
          const prompt = chip.getAttribute('data-prompt') || chip.textContent?.trim() || '';
          if (prompt) sendMessage(prompt);
        });
      });

      renderChatHistory();
    };

    // -------------------------------------------------------------
    // 18. QUIZ INTERATIVO DE CULTURA DIGITAL
    // -------------------------------------------------------------
    const initInteractiveQuiz = () => {
      const stepIndicator = $('#quizStepIndicator');
      const scoreBadge = $('#quizScoreText');
      const progressFill = $('#quizProgressFill');
      const scenarioText = $('#quizScenarioText');
      const questionTitle = $('#quizQuestionTitle');
      const optionsContainer = $('#quizOptionsContainer');
      const feedbackBox = $('#quizFeedbackBox');
      const feedbackTitle = $('#quizFeedbackTitle');
      const feedbackExplanation = $('#quizFeedbackExplanation');
      const nextBtn = $('#quizNextBtn');
      const cardBody = $('#quizCardBody');
      const completedBox = $('#quizCompletedBox');
      const finalScoreText = $('#quizFinalScoreText');
      const finalFeedbackText = $('#quizFinalFeedbackText');
      const restartBtn = $('#quizRestartBtn');

      if (!questionTitle || !optionsContainer || !nextBtn) return;

      let currentQ = 0;
      let score = 0;
      let answered = false;

      const renderQuestion = (idx: number) => {
        answered = false;
        const q = QUIZ_QUESTIONS[idx];
        if (!q) return;

        if (stepIndicator) stepIndicator.textContent = `PERGUNTA ${idx + 1} DE ${QUIZ_QUESTIONS.length}`;
        if (scoreBadge) scoreBadge.textContent = `PONTUAÇÃO: ${score} / ${QUIZ_QUESTIONS.length}`;
        if (progressFill) {
          progressFill.style.width = `${(((idx + 1) / QUIZ_QUESTIONS.length) * 100).toFixed(1)}%`;
        }
        if (scenarioText) scenarioText.textContent = q.scenario;
        if (questionTitle) questionTitle.textContent = q.question;

        if (feedbackBox) {
          feedbackBox.className = 'quiz-feedback-box';
          feedbackBox.style.display = 'none';
        }
        nextBtn.style.display = 'none';

        optionsContainer.innerHTML = '';
        q.options.forEach((opt) => {
          const btn = document.createElement('button');
          btn.className = 'quiz-opt-btn';
          btn.type = 'button';
          btn.innerHTML = `<span class="quiz-opt-letter">${opt.letter}</span> <span>${opt.text}</span>`;

          listen(btn, 'click', () => {
            if (answered) return;
            answered = true;

            const allBtns = Array.from(optionsContainer.querySelectorAll<HTMLButtonElement>('.quiz-opt-btn'));
            allBtns.forEach((b) => (b.disabled = true));

            if (opt.isSafe) {
              btn.classList.add('correct');
              score++;
              if (scoreBadge) scoreBadge.textContent = `PONTUAÇÃO: ${score} / ${QUIZ_QUESTIONS.length}`;
              audio.playContainmentShield();

              if (feedbackBox && feedbackTitle && feedbackExplanation) {
                feedbackBox.className = 'quiz-feedback-box is-safe show-feedback';
                feedbackBox.style.display = 'block';
                feedbackTitle.innerHTML =
                  `<span style="display:inline-flex;align-items:center;gap:6px;">` +
                  `<svg style="width:15px;height:15px;flex-shrink:0;" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
                  `<circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.7"/>` +
                  `<path d="M6.8 10.2l2.1 2.1 4.4-4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>` +
                  `</svg><span>Conduta Segura e Consciente!</span></span>`;
                feedbackExplanation.textContent = opt.explanation;
              }
            } else {
              btn.classList.add('incorrect');
              const safeIdx = q.options.findIndex((o) => o.isSafe);
              if (safeIdx >= 0 && allBtns[safeIdx]) {
                allBtns[safeIdx].classList.add('correct');
              }
              audio.playAlertTone();

              if (feedbackBox && feedbackTitle && feedbackExplanation) {
                feedbackBox.className = 'quiz-feedback-box is-risky show-feedback';
                feedbackBox.style.display = 'block';
                feedbackTitle.innerHTML =
                  `<span style="display:inline-flex;align-items:center;gap:6px;">` +
                  `<svg style="width:15px;height:15px;flex-shrink:0;" viewBox="0 0 20 20" fill="none" aria-hidden="true">` +
                  `<path d="M10 3L2.4 16.5h15.2L10 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>` +
                  `<path d="M10 8v4M10 14.3h.01" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>` +
                  `</svg><span>Atenção: Situação de Risco!</span></span>`;
                feedbackExplanation.textContent = opt.explanation;
              }
            }

            nextBtn.innerHTML =
              idx < QUIZ_QUESTIONS.length - 1
                ? `<span>Próxima Pergunta</span><svg class="arrow-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8H13M13 8L8.5 3.5M13 8L8.5 12.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
                : `<span>Ver Resultado Final</span><svg class="arrow-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M6 3.5h8v4a4 4 0 0 1-8 0v-4Z" stroke="currentColor" stroke-width="1.7"/><path d="M6 5H3.8a1.3 1.3 0 0 0-1.3 1.3v.7A2.5 2.5 0 0 0 5 9.5h1M14 5h2.2a1.3 1.3 0 0 1 1.3 1.3v.7A2.5 2.5 0 0 1 15 9.5h-1M10 11.5v3.8M7 16.5h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
            nextBtn.style.display = 'inline-flex';
            if (typeof nextBtn.scrollIntoView === 'function') {
              window.setTimeout(() => {
                nextBtn.scrollIntoView({ behavior: isMotionDisabled() ? 'auto' : 'smooth', block: 'end' });
              }, 30);
            }
          });

          optionsContainer.appendChild(btn);
        });
      };

      listen(nextBtn, 'click', () => {
        if (currentQ < QUIZ_QUESTIONS.length - 1) {
          currentQ++;
          renderQuestion(currentQ);
        } else {
          if (cardBody) cardBody.style.display = 'none';
          if (completedBox) {
            completedBox.style.display = 'block';
            if (finalScoreText) finalScoreText.textContent = `${score} de ${QUIZ_QUESTIONS.length} Acertos!`;
            if (finalFeedbackText) {
              if (score === QUIZ_QUESTIONS.length) {
                finalFeedbackText.textContent =
                  'Parabéns! Você demonstrou reflexos exemplares de defesa digital, empatia e cidadania. Está pronto para navegar com segurança e apoiar sua comunidade escolar!';
              } else if (score >= 3) {
                finalFeedbackText.textContent =
                  'Muito bom! Você já possui boa consciência sobre riscos e sabe tomar atitudes seguras na maioria dos casos. Revise os guias didáticos para ficar ainda mais protegido!';
              } else {
                finalFeedbackText.textContent =
                  'Bom esforço! Lembre-se de que no mundo digital a atenção e a cautela são suas melhores amigas. Explore os 11 temas no guia acima e tente novamente!';
              }
            }
          }
          audio.playContainmentShield();
        }
      });

      if (restartBtn) {
        listen(restartBtn, 'click', () => {
          currentQ = 0;
          score = 0;
          if (cardBody) cardBody.style.display = 'block';
          if (completedBox) completedBox.style.display = 'none';
          renderQuestion(0);
          audio.playTone(700, 0.06, 'sine', 0.03);
        });
      }

      renderQuestion(0);
    };

    // -------------------------------------------------------------
    // EXECUÇÃO DA ORQUESTRAÇÃO
    // -------------------------------------------------------------
    initCyberCursor();
    initHudControls();
    prepareReveals();
    initBackgroundCanvas();
    initHero();
    initTopicExplorer();
    initChatbot();
    initInteractiveQuiz();
    initFaqAccordion();
    initCardFX();
    initButtons();
    Scroll.init();
    this.refreshScrollCallback = () => Scroll.refresh();
    initRevealObserver();

    listen(window, 'load', () => Scroll.refresh());

    this.destroyRef.onDestroy(() => {
      Loop.stopAll();
      intervals.forEach(clearInterval);
      unsubscribers.forEach((u) => u());
      eventListeners.forEach(({ target, type, listener, opts }) => {
        target.removeEventListener(type, listener, opts);
      });
      this.theme.syncBodyState(false);
      document.body.classList.remove('cyber-mode-active', 'modal-open', 'menu-open');
    });
  }
}
