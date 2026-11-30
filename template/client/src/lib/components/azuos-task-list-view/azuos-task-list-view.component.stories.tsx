import { type Meta, type StoryObj } from '@storybook/react';
import { type Task } from '@template/shared/schemas/task.schema';
import { fn } from 'storybook/test';

import { AzuosTaskListView } from './azuos-task-list-view.component';

function task(overrides: Partial<Task>): Task {
  return {
    id: 1,
    title: 'Ligar para o cliente',
    description: null,
    status: 'todo',
    createdAt: '2026-09-14T12:00:00.000Z',
    createdBy: 'ana@empresa.com.br',
    updatedAt: null,
    updatedBy: null,
    ...overrides,
  };
}

const tasks: Task[] = [
  task({
    id: 1,
    title: 'Ligar para o cliente',
    description: 'Confirmar o horário da visita.',
    status: 'doing',
  }),
  task({ id: 2, title: 'Revisar contrato', status: 'todo' }),
  task({ id: 3, title: 'Enviar proposta', status: 'done' }),
];

/** Os números da barra da lista, como o `useListPaging` os devolve. */
function paging(layout: 'table' | 'card', total = tasks.length) {
  return {
    layout,
    scroll: { loaded: total, totalItems: total, hasMore: false },
    pages: { page: 1, pageSize: 12, totalItems: total, totalPages: 1 },
  } as const;
}

const idleState = {
  isLoading: false,
  isEmpty: false,
  isFilteredOut: false,
  hasFilter: false,
  error: null,
};

/** O que a barra, o painel, os cards e os indicadores mostram, como o `useDataView` devolve. */
const idleView = {
  search: '',
  featuredValue: '',
  panelValues: { updatedBy: '', createdIn: '', updatedIn: '' },
  panelActiveCount: 0,
  cardKey: null,
  cardCounts: { todo: 1, doing: 1, done: 1, stale: 0 },
  indicatorKeys: [],
  indicatorCounts: { new: 3, 'no-description': 2, 'never-edited': 3, 'edited-by-other': 0 },
};

const people = { authors: ['ana@empresa.com.br'], editors: [] };

const meta = {
  title: 'Listas e tabelas/AzuosTaskListView',
  component: AzuosTaskListView,
  parameters: { layout: 'fullscreen', fullBleed: true },
  args: {
    data: {
      tasks,
      visibleTasks: tasks,
      paging: paging('card'),
      total: 3,
      view: idleView,
      ...people,
    },
    state: idleState,
    actions: {
      onCreate: fn(),
      onEdit: fn(),
      onToggleDone: fn(),
      onAskDelete: fn(),
      onSearchChange: fn(),
      onFeaturedChange: fn(),
      onPanelFilterChange: fn(),
      onClearPanel: fn(),
      onCardToggle: fn(),
      onIndicatorToggle: fn(),
      onClearFilters: fn(),
      onRetry: fn(),
      onPageChange: fn(),
      onLoadMore: fn(),
    },
  },
} satisfies Meta<typeof AzuosTaskListView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A mesma lista na tabela: a linha abre a tarefa, e a ação da linha é só ícone, presa à direita. */
export const Table: Story = {
  args: { data: { ...meta.args.data, paging: paging('table') } },
};

export const Loading: Story = {
  args: { state: { ...idleState, isLoading: true } },
};

export const LoadFailed: Story = {
  args: {
    state: {
      ...idleState,
      error: 'Não consegui falar com o servidor. Confira se ele está rodando e tente de novo.',
    },
  },
};

/** Não existe tarefa nenhuma: o próximo passo é cadastrar. */
export const Empty: Story = {
  args: {
    data: {
      tasks: [],
      visibleTasks: [],
      paging: paging('card', 0),
      total: 0,
      view: { ...idleView, cardCounts: { todo: 0, doing: 0, done: 0, stale: 0 } },
      ...people,
    },
    state: { ...idleState, isEmpty: true },
  },
};

/** O filtro escondeu tudo: o próximo passo é limpar o filtro, não cadastrar. */
export const FilteredOut: Story = {
  args: {
    data: {
      tasks: [],
      visibleTasks: [],
      paging: paging('card', 0),
      total: 0,
      view: { ...idleView, search: 'xyz', cardKey: 'done', panelActiveCount: 1 },
      ...people,
    },
    state: { ...idleState, isFilteredOut: true, hasFilter: true },
  },
};

/** Um card principal escolhido e um indicador marcado: os dois valem junto com a busca. */
export const Filtered: Story = {
  args: {
    data: {
      ...meta.args.data,
      view: { ...idleView, cardKey: 'doing', indicatorKeys: ['never-edited'], panelActiveCount: 2 },
    },
    state: { ...idleState, hasFilter: true },
  },
};

/** Perfil somente leitura: sem botões de escrita. */
export const ReadOnly: Story = {
  args: { state: { ...idleState, canEdit: false } },
};

/** A falha ao marcar como concluída aparece acima da lista, em vermelho. */
export const UpdateFailed: Story = {
  args: {
    state: {
      ...idleState,
      updateError: 'Seu perfil é somente leitura e não permite alterar as tarefas.',
    },
  },
};

const longList = [
  task({ id: 9, title: 'Tarefa'.repeat(30), description: 'Linha 1\nLinha 2\nLinha 3' }),
  ...tasks,
];

/** Caso limite: título enorme sem espaço e mais tarefas do que cabem numa página. */
export const LongTitleAndTruncated: Story = {
  args: {
    data: {
      tasks: longList,
      visibleTasks: longList,
      paging: paging('card', longList.length),
      total: 250,
      view: idleView,
      ...people,
    },
    state: { ...idleState, isTruncated: true },
  },
};
