import { describe, expect, it } from 'vitest';

import { dayCountEvents } from './widget-calendar.util';

const SERIES = [
  { key: '2026-11-10', value: 1 },
  { key: '2026-11-11', value: 0 },
  { key: '2026-11-12', value: 8 },
];

describe('dayCountEvents', () => {
  // feliz
  it('writes one event per day with something, with the count in the title', () => {
    expect(dayCountEvents(SERIES, 'tarefas')).toEqual([
      { id: '2026-11-10', title: '1 tarefas', start: '2026-11-10' },
      { id: '2026-11-12', title: '8 tarefas', start: '2026-11-12' },
    ]);
  });

  // feliz
  it('paints the busiest day with the strongest heat, and a light day with the lightest', () => {
    const [light, peak] = dayCountEvents(SERIES, 'tarefas', { heat: true });

    expect(light?.color).toBe('var(--brand-yellow-300)');
    expect(peak?.color).toBe('var(--destructive)');
    expect(peak?.contrastColor).toBe('var(--white)');
  });

  // triste
  it('answers no event at all for an empty or all-zero series', () => {
    expect(dayCountEvents([], 'tarefas', { heat: true })).toEqual([]);
    expect(dayCountEvents([{ key: '2026-11-11', value: 0 }], 'tarefas')).toEqual([]);
  });
});
