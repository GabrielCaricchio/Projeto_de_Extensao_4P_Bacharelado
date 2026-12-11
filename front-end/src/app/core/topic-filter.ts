import { TopicDetail } from './topics-data';

export type TopicCategoryId = 'all' | 'golpes' | 'cidadania' | 'ia' | 'defesa';
export type SiteSection = 'home' | 'materiais' | 'chatbot' | 'quiz' | 'faq' | 'ajuda';

export interface TopicCategoryOption {
  id: TopicCategoryId;
  label: string;
  shortLabel: string;
}

export interface SectionNavItem {
  id: SiteSection;
  label: string;
  shortLabel: string;
  description: string;
  ctaLabel: string;
}

export const TOPIC_CATEGORIES: readonly TopicCategoryOption[] = [
  { id: 'all', label: 'Todos os temas (15)', shortLabel: 'Todos (15)' },
  { id: 'golpes', label: 'Golpes e ameaças', shortLabel: 'Golpes' },
  { id: 'cidadania', label: 'Cidadania e redes', shortLabel: 'Redes e respeito' },
  { id: 'ia', label: 'IA e estudos', shortLabel: 'IA e estudos' },
  { id: 'defesa', label: 'Senhas e defesa', shortLabel: 'Senhas e defesa' }
];

export const SECTION_NAV_ITEMS: readonly SectionNavItem[] = [
  {
    id: 'home',
    label: 'Início',
    shortLabel: 'Início',
    description: 'Página inicial com acesso rápido para todas as áreas do site.',
    ctaLabel: 'Voltar ao Início'
  },
  {
    id: 'materiais',
    label: 'Materiais',
    shortLabel: 'Materiais',
    description: 'Leia os 15 guias educativos passo a passo sobre golpes, senhas, redes e IA.',
    ctaLabel: 'Abrir Materiais (15 guias)'
  },
  {
    id: 'chatbot',
    label: 'CyberBot',
    shortLabel: 'Chat',
    description: 'Tire suas dúvidas em linguagem simples com o assistente inteligente.',
    ctaLabel: 'Conversar com o CyberBot'
  },
  {
    id: 'quiz',
    label: 'Quiz',
    shortLabel: 'Quiz',
    description: 'Teste o que aprendeu em 10 situações rápidas do dia a dia.',
    ctaLabel: 'Começar Quiz Prático'
  },
  {
    id: 'faq',
    label: 'Dúvidas',
    shortLabel: 'Dúvidas',
    description: 'Respostas curtas e diretas para as perguntas mais comuns.',
    ctaLabel: 'Ver Perguntas Frequentes'
  },
  {
    id: 'ajuda',
    label: 'Ajuda',
    shortLabel: 'Ajuda',
    description: 'Canais oficiais gratuitos para pedir apoio e denunciar crimes digitais.',
    ctaLabel: 'Ver Canais de Ajuda'
  }
];

/** Normalizes text for accent- and case-insensitive search matching. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Filters educational topics by category and search query across key fields. */
export function filterTopics(
  topics: readonly TopicDetail[],
  category: TopicCategoryId,
  query: string
): TopicDetail[] {
  const normalizedQuery = normalizeSearchText(query);

  return topics.filter((topic) => {
    if (category !== 'all' && topic.category !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = normalizeSearchText(
      [topic.number, topic.title, topic.badge, topic.shortDesc, ...topic.tags].join(' ')
    );
    return searchable.includes(normalizedQuery);
  });
}
