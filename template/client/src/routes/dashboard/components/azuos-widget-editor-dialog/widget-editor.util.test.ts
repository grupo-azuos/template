import { describe, expect, it } from 'vitest';

import { hasItems } from './widget-editor.util';

describe('hasItems', () => {
  // feliz
  it('says the bars, the cards, the pairs and the calendars have items to click', () => {
    for (const kind of ['column', 'stats', 'heatmap', 'agenda', 'calendar'] as const) {
      expect(hasItems(kind)).toBe(true);
    }
  });

  // triste
  it('says the line in time and the ring card have nothing to click', () => {
    expect(hasItems('area')).toBe(false);
    expect(hasItems('ringCard')).toBe(false);
  });
});
