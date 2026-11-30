import { type Task } from '@template/shared/schemas/task.schema';
import { describe, expect, it } from 'vitest';

import { applyDataView, initialStateOf } from '../hooks/use-data-view/use-data-view';
import {
  distinctPeople,
  isStaleTask,
  isWithinPeriod,
  taskDataViewConfig,
  taskSearchFields,
} from './task-data-view.util';

const NOW = Date.parse('2026-09-30T15:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 24 * 60 * 60 * 1000).toISOString();

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Ligar para o cliente',
    description: 'Confirmar a visita',
    status: 'todo',
    createdAt: daysAgo(2),
    createdBy: 'ana@empresa.com.br',
    updatedAt: null,
    updatedBy: null,
    ...overrides,
  };
}

const config = taskDataViewConfig(NOW);
const matchesCard = (key: string, row: Task) =>
  config.cards.find((card) => card.key === key)!.matches(row);
const matchesIndicator = (key: string, row: Task) =>
  config.indicators.find((indicator) => indicator.key === key)!.matches(row);

describe('isWithinPeriod', () => {
  // feliz
  it('places a date in each period', () => {
    expect(isWithinPeriod(daysAgo(0), 'today', NOW)).toBe(true);
    expect(isWithinPeriod(daysAgo(5), '7d', NOW)).toBe(true);
    expect(isWithinPeriod(daysAgo(20), '30d', NOW)).toBe(true);
    expect(isWithinPeriod(daysAgo(40), 'older', NOW)).toBe(true);
    expect(isWithinPeriod(null, '', NOW)).toBe(true);
  });

  // triste
  it('keeps out what is outside the period, and a missing date from any chosen period', () => {
    expect(isWithinPeriod(daysAgo(10), '7d', NOW)).toBe(false);
    expect(isWithinPeriod(daysAgo(5), 'older', NOW)).toBe(false);
    expect(isWithinPeriod(null, '30d', NOW)).toBe(false);
  });
});

describe('isStaleTask', () => {
  // feliz
  it('is an open task untouched for more than 30 days', () => {
    expect(isStaleTask(task({ createdAt: daysAgo(45) }), NOW)).toBe(true);
  });

  // triste
  it('is never a done task, nor one edited recently', () => {
    expect(isStaleTask(task({ status: 'done', createdAt: daysAgo(90) }), NOW)).toBe(false);
    expect(isStaleTask(task({ createdAt: daysAgo(90), updatedAt: daysAgo(3) }), NOW)).toBe(false);
  });
});

describe('taskDataViewConfig', () => {
  // feliz
  it('sorts tasks into the four main cards', () => {
    expect(matchesCard('todo', task())).toBe(true);
    expect(matchesCard('doing', task({ status: 'doing' }))).toBe(true);
    expect(matchesCard('done', task({ status: 'done' }))).toBe(true);
    expect(matchesCard('stale', task({ createdAt: daysAgo(31) }))).toBe(true);
  });

  // feliz
  it('finds the other indicators from what the task already has', () => {
    expect(matchesIndicator('new', task())).toBe(true);
    expect(matchesIndicator('no-description', task({ description: '  ' }))).toBe(true);
    expect(matchesIndicator('never-edited', task())).toBe(true);
    expect(
      matchesIndicator('edited-by-other', task({ updatedBy: 'bia@empresa.com.br', updatedAt: daysAgo(1) })),
    ).toBe(true);
  });

  // triste
  it('leaves out of the indicators the tasks that do not fit', () => {
    expect(matchesIndicator('new', task({ createdAt: daysAgo(8) }))).toBe(false);
    expect(matchesIndicator('no-description', task())).toBe(false);
    expect(
      matchesIndicator('edited-by-other', task({ updatedBy: 'ana@empresa.com.br', updatedAt: daysAgo(1) })),
    ).toBe(false);
  });

  // feliz
  it('filters by the author in the bar and by editor and dates in the panel', () => {
    const rows = [
      task({ id: 1 }),
      task({ id: 2, createdBy: 'bia@empresa.com.br', updatedBy: 'ana@empresa.com.br', updatedAt: daysAgo(1) }),
      task({ id: 3, createdAt: daysAgo(60) }),
    ];
    const view = initialStateOf(config);

    expect(applyDataView(rows, config, { ...view, featured: 'ana@empresa.com.br' }).map((row) => row.id)).toEqual([1, 3]);
    expect(
      applyDataView(rows, config, { ...view, panel: { ...view.panel, updatedBy: 'ana@empresa.com.br' } }).map((row) => row.id),
    ).toEqual([2]);
    expect(
      applyDataView(rows, config, { ...view, panel: { ...view.panel, createdIn: 'older' } }).map((row) => row.id),
    ).toEqual([3]);
  });

  // triste
  it('finds nothing for an author who created nothing', () => {
    const view = initialStateOf(config);

    expect(applyDataView([task()], config, { ...view, featured: 'caio@empresa.com.br' })).toEqual([]);
  });
});

describe('taskSearchFields', () => {
  // feliz
  it('searches title, description, status and people', () => {
    expect(taskSearchFields(task({ status: 'doing', updatedBy: 'bia@empresa.com.br' }))).toEqual([
      'Ligar para o cliente',
      'Confirmar a visita',
      'Em andamento',
      'ana@empresa.com.br',
      'bia@empresa.com.br',
    ]);
  });

  // triste
  it('turns missing fields into empty text', () => {
    expect(taskSearchFields(task({ description: null }))[1]).toBe('');
  });
});

describe('distinctPeople', () => {
  // feliz
  it('lists each person once, in alphabetical order', () => {
    expect(distinctPeople(['bia', 'ana', 'bia'])).toEqual(['ana', 'bia']);
  });

  // triste
  it('drops the empty values', () => {
    expect(distinctPeople([null, '', 'ana'])).toEqual(['ana']);
  });
});
