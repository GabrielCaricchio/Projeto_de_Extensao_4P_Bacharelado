import { TOPICS_DATA } from './topics-data';
import {
  SECTION_NAV_ITEMS,
  TOPIC_CATEGORIES,
  filterTopics,
  normalizeSearchText
} from './topic-filter';

describe('topic-filter (TDD)', () => {
  it('normalizes accents, uppercase, and whitespace for beginner-friendly search', () => {
    expect(normalizeSearchText('  Phishing & Páginas Falsas  ')).toBe('phishing & paginas falsas');
    expect(normalizeSearchText('Inteligência Artificial')).toBe('inteligencia artificial');
  });

  it('exposes the 5 expected categories and 6 navigation sections', () => {
    expect(TOPIC_CATEGORIES.map((c) => c.id)).toEqual(['all', 'golpes', 'cidadania', 'ia', 'defesa']);
    expect(SECTION_NAV_ITEMS.map((s) => s.id)).toEqual([
      'home',
      'materiais',
      'chatbot',
      'quiz',
      'faq',
      'ajuda'
    ]);
  });

  it('filters topics by category and search query across title, description, badge, and tags', () => {
    const all = filterTopics(TOPICS_DATA, 'all', '');
    expect(all.length).toBe(15);

    const golpesOnly = filterTopics(TOPICS_DATA, 'golpes', '');
    expect(golpesOnly.length).toBeGreaterThan(0);
    expect(golpesOnly.every((t) => t.category === 'golpes')).toBe(true);

    // Accent-insensitive search for "senhas" or "pix"
    const pixMatches = filterTopics(TOPICS_DATA, 'all', 'pix');
    expect(pixMatches.some((t) => t.id === 'golpes-digitais')).toBe(true);

    const cyberMatches = filterTopics(TOPICS_DATA, 'cidadania', 'assedio');
    expect(cyberMatches.some((t) => t.id === 'protecao-assedio')).toBe(true);

    const noMatches = filterTopics(TOPICS_DATA, 'ia', 'palavra-inexistente-xyz');
    expect(noMatches).toEqual([]);
  });
});
