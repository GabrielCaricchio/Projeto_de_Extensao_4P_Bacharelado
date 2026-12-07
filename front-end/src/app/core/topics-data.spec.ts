import { QUIZ_QUESTIONS, TOPICS_DATA } from './topics-data';

describe('topics-data integrity', () => {
  it('contains 15 unique educational topics with complete didactic blocks', () => {
    expect(TOPICS_DATA.length).toBe(15);

    const ids = new Set(TOPICS_DATA.map((t) => t.id));
    expect(ids.size).toBe(TOPICS_DATA.length);

    for (const topic of TOPICS_DATA) {
      expect(topic.title.trim().length).toBeGreaterThan(0);
      expect(topic.shortDesc.trim().length).toBeGreaterThan(0);
      expect(['golpes', 'cidadania', 'ia', 'defesa']).toContain(topic.category);
      expect(['cyan-badge', 'red-badge', 'green-badge', 'purple-badge']).toContain(topic.badgeClass);
      expect(topic.entenda.text.trim().length).toBeGreaterThan(0);
      expect(topic.entenda.conceitoChave.trim().length).toBeGreaterThan(0);
      expect(topic.reconheca.exemplos.length).toBeGreaterThan(0);
      expect(topic.reconheca.sinaisAlerta.length).toBeGreaterThan(0);
      expect(topic.previnase.passos.length).toBeGreaterThan(0);
      expect(topic.saibaAgir.orientacoes.length).toBeGreaterThan(0);
      expect(topic.saibaAgir.acolhimento.trim().length).toBeGreaterThan(0);
      expect(topic.revise.checklist.length).toBeGreaterThan(0);
    }
  });

  it('contains valid quiz questions with exactly one safe option each', () => {
    expect(QUIZ_QUESTIONS.length).toBe(10);

    const ids = new Set(QUIZ_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(QUIZ_QUESTIONS.length);

    for (const q of QUIZ_QUESTIONS) {
      expect(q.scenario.trim().length).toBeGreaterThan(0);
      expect(q.question.trim().length).toBeGreaterThan(0);
      expect(q.options.length).toBeGreaterThanOrEqual(3);

      const safeOptions = q.options.filter((o) => o.isSafe);
      expect(safeOptions.length).toBe(1);

      for (const opt of q.options) {
        expect(opt.letter.trim().length).toBeGreaterThan(0);
        expect(opt.text.trim().length).toBeGreaterThan(0);
        expect(opt.explanation.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
