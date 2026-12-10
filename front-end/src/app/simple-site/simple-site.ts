import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { ChatService } from '../services/chat.service';
import { FontSizeService } from '../services/font-size.service';
import { SiteModeService } from '../services/site-mode.service';
import { QUIZ_QUESTIONS, QuizQuestion, TOPICS_DATA, TopicDetail } from '../core/topics-data';
import { FAQ_ITEMS, HELP_CHANNELS } from '../core/shared-content';

export type SimpleTheme = 'light' | 'dark' | 'high-contrast';
export type SimplePalette = 'blue' | 'sage' | 'amber';
export type TopicCategory = 'all' | 'golpes' | 'cidadania' | 'ia' | 'defesa';

interface SimpleChatMessage {
  id: number;
  sender: 'user' | 'bot';
  paragraphs: string[];
  rawText: string;
  time: string;
  isError?: boolean;
}

interface TutorialStep {
  title: string;
  summary: string;
  tip: string;
}

interface SimplePrefs {
  theme: SimpleTheme;
  palette: SimplePalette;
  easyFont: boolean;
  wideSpacing: boolean;
  underlineLinks: boolean;
  readingGuide: boolean;
}

const PREFS_STORAGE_KEY = 'cybertech-simple-prefs';

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. Bem-vindo ao CyberTech Simples',
    summary:
      'Esta versão foi criada para ser calma, clara e fácil de usar. Não existem animações rápidas nem telas confusas. Você pode navegar clicando com o mouse, tocando na tela ou usando apenas o teclado (tecla Tab para avançar e Enter para confirmar).',
    tip: 'Você pode usar a tecla Tab para avançar entre os botões e a tecla Enter para abrir ou confirmar qualquer opção.'
  },
  {
    title: '2. Ajuste cores, tema e tamanho da letra',
    summary:
      'Logo abaixo do cabeçalho existe a Barra de Acessibilidade. Nela você pode escolher entre Modo Claro, Modo Escuro ou Alto Contraste, trocar a paleta de cores (Azul, Verde ou Âmbar), aumentar ou diminuir o tamanho das letras (A− e A+) e ativar a Fonte de Leitura Fácil.',
    tip: 'Você também pode ativar o Guia de Leitura (uma faixa que ajuda a acompanhar a linha) e Sublinhar Links.'
  },
  {
    title: '3. Leia os 15 guias educativos',
    summary:
      'Na seção de Temas de Segurança, use os botões de filtro para ver todos os 15 assuntos ou escolher uma categoria. Ao clicar em qualquer cartão, uma janela se abre com explicações simples, sinais de alerta e o que fazer se algo acontecer.',
    tip: 'Dentro do guia, você pode clicar em "Perguntar ao CyberBot" ou em "Praticar no Quiz".'
  },
  {
    title: '4. Tire dúvidas com o CyberBot',
    summary:
      'O CyberBot é o nosso assistente educativo ligado à mesma inteligência da plataforma CyberTech. Você pode clicar em uma das perguntas prontas ou digitar sua própria dúvida em linguagem simples e apertar Enter.',
    tip: 'Nunca digite senhas reais, documentos ou dados pessoais no bate-papo.'
  },
  {
    title: '5. Pratique no Quiz e acesse Canais de Ajuda',
    summary:
      'Mais abaixo você encontra um Quiz com 10 situações do dia a dia, respostas para Perguntas Frequentes e os links oficiais de ajuda gratuita no Brasil (SaferNet, Disque 100 e Cartilha CERT.br).',
    tip: 'Este tutorial pode ser aberto novamente a qualquer momento pelo botão "Tutorial de uso" na barra superior.'
  }
];

const QUICK_PROMPTS = [
  { label: 'O que é phishing?', prompt: 'O que é phishing e como reconhecer links falsos?' },
  { label: 'Golpe do Pix', prompt: 'Como saber se um pedido de Pix é golpe?' },
  { label: 'Criar senha forte', prompt: 'Dicas da CyberTech para criar senhas fortes e ativar MFA' },
  { label: 'Cyberbullying', prompt: 'O que fazer se eu ou alguém sofrer cyberbullying?' },
  { label: 'IA nos estudos', prompt: 'Como usar inteligência artificial nos estudos de forma ética sem colar?' },
  { label: 'Evitar vírus', prompt: 'Como identificar vírus e malwares em jogos e downloads?' }
];

@Component({
  selector: 'app-simple-site',
  standalone: true,
  templateUrl: './simple-site.html',
  styleUrl: './simple-site.css'
})
export class SimpleSiteComponent {
  private readonly chat = inject(ChatService);
  private readonly fontSize = inject(FontSizeService);
  private readonly siteMode = inject(SiteModeService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly chatFeedRef = viewChild<ElementRef<HTMLElement>>('simpleChatFeed');
  private readonly chatInputRef = viewChild<ElementRef<HTMLInputElement>>('simpleChatInput');

  readonly theme = signal<SimpleTheme>('light');
  readonly palette = signal<SimplePalette>('blue');
  readonly easyFont = signal<boolean>(false);
  readonly wideSpacing = signal<boolean>(false);
  readonly underlineLinks = signal<boolean>(false);
  readonly readingGuide = signal<boolean>(false);
  readonly readingGuideY = signal<number>(240);

  readonly mobileMenuOpen = signal<boolean>(false);
  readonly shortcutsModalOpen = signal<boolean>(false);

  // Tutorial interativo inicial
  readonly tutorialOpen = signal<boolean>(false);
  readonly tutorialStepIndex = signal<number>(0);
  readonly tutorialSteps = TUTORIAL_STEPS;
  readonly currentTutorialStep = computed(() => this.tutorialSteps[this.tutorialStepIndex()]);

  // Temas e filtro
  readonly selectedCategory = signal<TopicCategory>('all');
  readonly categories: Array<{ id: TopicCategory; label: string }> = [
    { id: 'all', label: 'Todos os temas (15)' },
    { id: 'golpes', label: 'Golpes e ameaças' },
    { id: 'cidadania', label: 'Cidadania e redes' },
    { id: 'ia', label: 'IA e estudos' },
    { id: 'defesa', label: 'Senhas e defesa' }
  ];

  readonly filteredTopics = computed<TopicDetail[]>(() => {
    const cat = this.selectedCategory();
    if (cat === 'all') return TOPICS_DATA;
    return TOPICS_DATA.filter((t) => t.category === cat);
  });

  readonly activeTopic = signal<TopicDetail | null>(null);

  // Chatbot conectado à API /api/chat
  readonly quickPrompts = QUICK_PROMPTS;
  readonly chatMessages = signal<SimpleChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      paragraphs: [
        'Olá! Eu sou o CyberBot, assistente educativo da CyberTech.',
        'Posso explicar como evitar golpes, proteger senhas, lidar com cyberbullying e usar inteligência artificial com responsabilidade. Escolha uma pergunta pronta abaixo ou escreva sua dúvida.'
      ],
      rawText:
        'Olá! Eu sou o CyberBot, assistente educativo da CyberTech. Posso explicar como evitar golpes, proteger senhas, lidar com cyberbullying e usar inteligência artificial com responsabilidade.',
      time: 'Agora'
    }
  ]);
  readonly chatInput = signal<string>('');
  readonly isSendingChat = signal<boolean>(false);
  private nextMessageId = 2;

  // Quiz interativo (10 perguntas)
  readonly quizQuestions = QUIZ_QUESTIONS;
  readonly quizIndex = signal<number>(0);
  readonly quizScore = signal<number>(0);
  readonly selectedOptionIndex = signal<number | null>(null);
  readonly quizCompleted = signal<boolean>(false);
  readonly currentQuizQuestion = computed<QuizQuestion>(() => this.quizQuestions[this.quizIndex()]);
  readonly selectedQuizOption = computed(() => {
    const idx = this.selectedOptionIndex();
    if (idx === null) return null;
    return this.currentQuizQuestion().options[idx] ?? null;
  });

  // FAQ e Canais de Ajuda compartilhados
  readonly faqItems = FAQ_ITEMS;
  readonly openFaqId = signal<string | null>(FAQ_ITEMS[0]?.id ?? null);
  readonly helpChannels = HELP_CHANNELS;

  // Escala de fonte
  readonly fontPercent = computed(() => this.fontSize.percent());
  readonly canDecreaseFont = computed(() => this.fontSize.canDecrease());
  readonly canIncreaseFont = computed(() => this.fontSize.canIncrease());

  private lastFocusedBeforeModal: HTMLElement | null = null;

  constructor() {
    this.loadPreferences();

    effect(() => {
      const trigger = this.siteMode.tutorialTriggerCount();
      if (trigger > 0) {
        this.openTutorial();
      }
    });

    effect(() => {
      if (typeof document === 'undefined') return;
      const body = document.body;
      body.classList.remove('cyber-mode-active');
      body.classList.add('simple-mode-active');
      body.dataset['simpleTheme'] = this.theme();
      body.dataset['simplePalette'] = this.palette();
    });

    afterNextRender(() => {
      if (typeof window === 'undefined') return;
      const onKeydown = (e: KeyboardEvent) => this.handleGlobalKeydown(e);
      const onPointerMove = (e: PointerEvent) => {
        if (this.readingGuide()) {
          this.readingGuideY.set(e.clientY);
        }
      };

      window.addEventListener('keydown', onKeydown);
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      this.destroyRef.onDestroy(() => {
        window.removeEventListener('keydown', onKeydown);
        window.removeEventListener('pointermove', onPointerMove);
        document.body.classList.remove('simple-mode-active', 'modal-open');
        delete document.body.dataset['simpleTheme'];
        delete document.body.dataset['simplePalette'];
      });
    });
  }

  private loadPreferences(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SimplePrefs>;
      if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'high-contrast') {
        this.theme.set(parsed.theme);
      }
      if (parsed.palette === 'blue' || parsed.palette === 'sage' || parsed.palette === 'amber') {
        this.palette.set(parsed.palette);
      }
      if (typeof parsed.easyFont === 'boolean') this.easyFont.set(parsed.easyFont);
      if (typeof parsed.wideSpacing === 'boolean') this.wideSpacing.set(parsed.wideSpacing);
      if (typeof parsed.underlineLinks === 'boolean') this.underlineLinks.set(parsed.underlineLinks);
      if (typeof parsed.readingGuide === 'boolean') this.readingGuide.set(parsed.readingGuide);
    } catch {
      // ignora armazenamento inválido
    }
  }

  private savePreferences(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const prefs: SimplePrefs = {
        theme: this.theme(),
        palette: this.palette(),
        easyFont: this.easyFont(),
        wideSpacing: this.wideSpacing(),
        underlineLinks: this.underlineLinks(),
        readingGuide: this.readingGuide()
      };
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignora falha de armazenamento
    }
  }

  setTheme(next: SimpleTheme): void {
    this.theme.set(next);
    this.savePreferences();
  }

  setPalette(next: SimplePalette): void {
    this.palette.set(next);
    this.savePreferences();
  }

  toggleEasyFont(): void {
    this.easyFont.update((v) => !v);
    this.savePreferences();
  }

  toggleWideSpacing(): void {
    this.wideSpacing.update((v) => !v);
    this.savePreferences();
  }

  toggleUnderlineLinks(): void {
    this.underlineLinks.update((v) => !v);
    this.savePreferences();
  }

  toggleReadingGuide(): void {
    this.readingGuide.update((v) => !v);
    this.savePreferences();
  }

  decreaseFont(): void {
    this.fontSize.decrease();
  }

  increaseFont(): void {
    this.fontSize.increase();
  }

  resetFont(): void {
    this.fontSize.reset();
  }

  // Tutorial controls
  openTutorial(): void {
    this.lastFocusedBeforeModal = document.activeElement as HTMLElement | null;
    this.tutorialStepIndex.set(0);
    this.tutorialOpen.set(true);
  }

  closeTutorial(): void {
    this.tutorialOpen.set(false);
    this.restoreFocus();
  }

  prevTutorialStep(): void {
    this.tutorialStepIndex.update((i) => Math.max(0, i - 1));
  }

  nextTutorialStep(): void {
    if (this.tutorialStepIndex() < this.tutorialSteps.length - 1) {
      this.tutorialStepIndex.update((i) => i + 1);
    } else {
      this.closeTutorial();
    }
  }

  // Shortcuts dialog
  toggleShortcutsModal(open?: boolean): void {
    const next = open ?? !this.shortcutsModalOpen();
    if (next) {
      this.lastFocusedBeforeModal = document.activeElement as HTMLElement | null;
    } else {
      this.restoreFocus();
    }
    this.shortcutsModalOpen.set(next);
  }

  // Topic category filter + keyboard navigation
  selectCategory(cat: TopicCategory): void {
    this.selectedCategory.set(cat);
  }

  onCategoryKeydown(event: KeyboardEvent, index: number): void {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIndex = (index + delta + this.categories.length) % this.categories.length;
    const nextCat = this.categories[nextIndex];
    this.selectCategory(nextCat.id);
    const btn = document.getElementById(`simple-cat-${nextCat.id}`);
    btn?.focus();
  }

  openTopicGuide(topic: TopicDetail): void {
    this.lastFocusedBeforeModal = document.activeElement as HTMLElement | null;
    this.activeTopic.set(topic);
  }

  closeTopicGuide(): void {
    this.activeTopic.set(null);
    this.restoreFocus();
  }

  askBotAboutTopic(topic: TopicDetail): void {
    this.closeTopicGuide();
    this.chatInput.set(`Como me proteger no tema ${topic.title}? Quais as principais orientações da CyberTech?`);
    setTimeout(() => {
      const chatSec = document.getElementById('simple-chatbot');
      chatSec?.scrollIntoView?.({ behavior: 'auto' });
      this.chatInputRef()?.nativeElement?.focus();
    }, 30);
  }

  goToQuizFromModal(): void {
    this.closeTopicGuide();
    setTimeout(() => {
      document.getElementById('simple-quiz')?.scrollIntoView?.({ behavior: 'auto' });
    }, 30);
  }

  // Chatbot (/api/chat)
  sendChatMessage(customText?: string): void {
    const raw = (customText ?? this.chatInput()).trim();
    if (!raw || this.isSendingChat()) return;

    this.isSendingChat.set(true);
    if (!customText) {
      this.chatInput.set('');
    }

    const now = this.formatTime();
    this.chatMessages.update((list) => [
      ...list,
      {
        id: this.nextMessageId++,
        sender: 'user',
        paragraphs: [raw],
        rawText: raw,
        time: now
      }
    ]);
    this.scrollChatToBottom();

    this.chat.enviarMensagem(raw).subscribe({
      next: (res) => {
        this.isSendingChat.set(false);
        const isUnavailable =
          res.apiAvailable === false ||
          (res.reply || '').trim().toLowerCase() === 'funcionamento indisponível';

        if (isUnavailable) {
          const unavailableText = 'Funcionamento indisponível';
          this.chatMessages.update((list) => [
            ...list,
            {
              id: this.nextMessageId++,
              sender: 'bot',
              paragraphs: [unavailableText],
              rawText: unavailableText,
              time: this.formatTime(),
              isError: true
            }
          ]);
          this.scrollChatToBottom();
          return;
        }

        const reply =
          res.reply || 'Recebi sua pergunta. Como mais posso ajudar você a navegar com segurança?';
        const cleanParagraphs = reply
          .split(/\n\n+/)
          .map((p) => p.replace(/\*\*(.*?)\*\*/g, '$1').trim())
          .filter(Boolean);

        this.chatMessages.update((list) => [
          ...list,
          {
            id: this.nextMessageId++,
            sender: 'bot',
            paragraphs: cleanParagraphs.length ? cleanParagraphs : [reply],
            rawText: reply.replace(/\*\*(.*?)\*\*/g, '$1'),
            time: this.formatTime()
          }
        ]);
        this.scrollChatToBottom();
      },
      error: () => {
        this.isSendingChat.set(false);
        const errorText = 'Funcionamento indisponível';
        this.chatMessages.update((list) => [
          ...list,
          {
            id: this.nextMessageId++,
            sender: 'bot',
            paragraphs: [errorText],
            rawText: errorText,
            time: this.formatTime(),
            isError: true
          }
        ]);
        this.scrollChatToBottom();
      }
    });
  }

  private scrollChatToBottom(): void {
    setTimeout(() => {
      const feed = this.chatFeedRef()?.nativeElement;
      if (feed) {
        feed.scrollTop = feed.scrollHeight;
      }
    }, 20);
  }

  private formatTime(): string {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  // Quiz
  selectQuizOption(index: number): void {
    if (this.selectedOptionIndex() !== null) return;
    this.selectedOptionIndex.set(index);
    const chosen = this.currentQuizQuestion().options[index];
    if (chosen?.isSafe) {
      this.quizScore.update((s) => s + 1);
    }
  }

  nextQuizQuestion(): void {
    if (this.quizIndex() < this.quizQuestions.length - 1) {
      this.quizIndex.update((i) => i + 1);
      this.selectedOptionIndex.set(null);
    } else {
      this.quizCompleted.set(true);
    }
  }

  restartQuiz(): void {
    this.quizIndex.set(0);
    this.quizScore.set(0);
    this.selectedOptionIndex.set(null);
    this.quizCompleted.set(false);
  }

  quizSummaryText(): string {
    const score = this.quizScore();
    const total = this.quizQuestions.length;
    if (score === total) {
      return 'Parabéns! Você acertou todas as situações e demonstrou ótimo preparo para navegar com segurança.';
    }
    if (score >= Math.ceil(total * 0.6)) {
      return 'Muito bem! Você acertou a maioria das situações. Vale revisar alguns guias educativos para ficar ainda mais seguro.';
    }
    return 'Bom começo! Recomendamos ler os guias educativos acima com calma e tentar o quiz novamente.';
  }

  // FAQ
  toggleFaq(id: string): void {
    this.openFaqId.update((curr) => (curr === id ? null : id));
  }

  private restoreFocus(): void {
    const prev = this.lastFocusedBeforeModal;
    this.lastFocusedBeforeModal = null;
    if (prev && typeof prev.focus === 'function') {
      setTimeout(() => prev.focus(), 10);
    }
  }

  private handleGlobalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.activeTopic()) {
        this.closeTopicGuide();
        return;
      }
      if (this.tutorialOpen()) {
        this.closeTutorial();
        return;
      }
      if (this.shortcutsModalOpen()) {
        this.toggleShortcutsModal(false);
        return;
      }
      if (this.mobileMenuOpen()) {
        this.mobileMenuOpen.set(false);
        return;
      }
    }

    if (this.tutorialOpen()) {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        this.nextTutorialStep();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        this.prevTutorialStep();
        return;
      }
    }

    if (event.altKey) {
      const targetMap: Record<string, string> = {
        '1': 'simple-hero',
        '2': 'simple-temas',
        '3': 'simple-chatbot',
        '4': 'simple-quiz',
        '5': 'simple-faq',
        '6': 'simple-ajuda'
      };
      const sectionId = targetMap[event.key];
      if (sectionId) {
        event.preventDefault();
        const el = document.getElementById(sectionId);
        el?.scrollIntoView?.({ behavior: 'auto' });
        el?.focus?.();
      } else if (event.key.toLowerCase() === 't') {
        event.preventDefault();
        this.openTutorial();
      }
    }
  }

  backToLockScreen(): void {
    this.mobileMenuOpen.set(false);
    this.activeTopic.set(null);
    this.tutorialOpen.set(false);
    this.shortcutsModalOpen.set(false);
    this.siteMode.openLockScreen();
  }
}
