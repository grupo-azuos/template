import { TASK_STATUS_LABELS } from '@template/shared/domain/task-status.util';
import { type Task } from '@template/shared/schemas/task.schema';

import { type DataViewConfig } from '../hooks/use-data-view/use-data-view';

/**
 * A DEFINIÇÃO DA TELA DE DADOS DE TAREFAS — o molde de toda tela de lista: o que a busca olha,
 * quais são os quatro cards principais, os outros indicadores, o filtro em destaque e os filtros do
 * painel. Tudo sai do que a tarefa JÁ TEM (situação, descrição, quem criou e quando, quem alterou e
 * quando) — nenhum dado inventado para a tela.
 *
 * Regra pura, sem React: o `useDataView` aplica, e o teste confere cada recorte com um relógio fixo.
 * Os textos de tela (rótulos, ícones, cores) moram na view; aqui só as chaves e as regras.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Tarefa aberta sem mexer há mais que isso está PARADA. */
export const TASK_STALE_DAYS = 30;

/** Tarefa criada há até isso é NOVA. */
export const TASK_NEW_DAYS = 7;

export const TASK_CARD_KEYS = ['todo', 'doing', 'done', 'stale'] as const;
export const TASK_INDICATOR_KEYS = ['new', 'no-description', 'never-edited', 'edited-by-other'] as const;

/** Os períodos dos filtros de data do painel. `''` é "qualquer data" (o padrão). */
export const TASK_PERIODS = ['', 'today', '7d', '30d', 'older'] as const;
export type TaskPeriod = (typeof TASK_PERIODS)[number];

export const TASK_PERIOD_LABELS: Record<TaskPeriod, string> = {
  '': 'Qualquer data',
  today: 'Hoje',
  '7d': 'Últimos 7 dias',
  '30d': 'Últimos 30 dias',
  older: 'Há mais de 30 dias',
};

function daysSince(iso: string, now: number): number {
  return (now - Date.parse(iso)) / DAY_MS;
}

function isSameDay(iso: string, now: number): boolean {
  return new Date(iso).toDateString() === new Date(now).toDateString();
}

const PERIOD_MATCHES: Record<Exclude<TaskPeriod, ''>, (iso: string, now: number) => boolean> = {
  today: isSameDay,
  '7d': (iso, now) => daysSince(iso, now) <= 7,
  '30d': (iso, now) => daysSince(iso, now) <= 30,
  older: (iso, now) => daysSince(iso, now) > 30,
};

/** A data cai no período? Sem data (nunca alterada), não cai em nenhum período escolhido. */
export function isWithinPeriod(iso: string | null, period: string, now: number): boolean {
  if (period === '') return true;
  if (!iso) return false;

  return PERIOD_MATCHES[period as Exclude<TaskPeriod, ''>]?.(iso, now) ?? true;
}

/** Aberta (não concluída) e sem mexer há mais de `TASK_STALE_DAYS` dias. */
export function isStaleTask(task: Task, now: number): boolean {
  if (task.status === 'done') return false;

  return daysSince(task.updatedAt ?? task.createdAt, now) > TASK_STALE_DAYS;
}

/** Os campos da busca: título, descrição, situação, quem criou e quem alterou. */
export function taskSearchFields(task: Task): string[] {
  return [
    task.title,
    task.description ?? '',
    TASK_STATUS_LABELS[task.status],
    task.createdBy,
    task.updatedBy ?? '',
  ];
}

export function taskDataViewConfig(now: number): DataViewConfig<Task> {
  return {
    searchFieldsOf: taskSearchFields,
    cards: [
      { key: 'todo', matches: (task) => task.status === 'todo' },
      { key: 'doing', matches: (task) => task.status === 'doing' },
      { key: 'done', matches: (task) => task.status === 'done' },
      { key: 'stale', matches: (task) => isStaleTask(task, now) },
    ],
    indicators: [
      { key: 'new', matches: (task) => daysSince(task.createdAt, now) <= TASK_NEW_DAYS },
      { key: 'no-description', matches: (task) => !task.description?.trim() },
      { key: 'never-edited', matches: (task) => task.updatedAt === null },
      {
        key: 'edited-by-other',
        matches: (task) => task.updatedBy !== null && task.updatedBy !== task.createdBy,
      },
    ],
    featuredFilter: {
      key: 'createdBy',
      defaultValue: '',
      matches: (task, value) => task.createdBy === value,
    },
    panelFilters: [
      { key: 'updatedBy', defaultValue: '', matches: (task, value) => task.updatedBy === value },
      {
        key: 'createdIn',
        defaultValue: '',
        matches: (task, value) => isWithinPeriod(task.createdAt, value, now),
      },
      {
        key: 'updatedIn',
        defaultValue: '',
        matches: (task, value) => isWithinPeriod(task.updatedAt, value, now),
      },
    ],
  };
}

/** As pessoas de um campo (quem criou, quem alterou), sem repetir, na ordem alfabética. */
export function distinctPeople(values: readonly (string | null)[]): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  );
}
