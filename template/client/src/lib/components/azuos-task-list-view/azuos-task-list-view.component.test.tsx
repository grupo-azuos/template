import { type Task } from '@template/shared/schemas/task.schema';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  AzuosTaskListView,
  type AzuosTaskListViewProps,
  taskMenuItems,
} from './azuos-task-list-view.component';

const task: Task = {
  id: 1,
  title: 'Ligar para o cliente',
  description: 'Confirmar o horário',
  status: 'doing',
  createdAt: '2026-09-14T12:00:00.000Z',
  createdBy: 'ana@empresa.com.br',
  updatedAt: null,
  updatedBy: null,
};

/** Os números da barra da lista; o formato é o do teste (cards, salvo dito o contrário). */
function paging(layout: 'table' | 'card', total = 1): AzuosTaskListViewProps['data']['paging'] {
  return {
    layout,
    scroll: { loaded: total, totalItems: total, hasMore: false },
    pages: { page: 1, pageSize: 12, totalItems: total, totalPages: 1 },
  };
}

function renderView(
  overrides: {
    data?: Partial<AzuosTaskListViewProps['data']>;
    state?: Partial<AzuosTaskListViewProps['state']>;
  } = {},
) {
  const actions = {
    onCreate: vi.fn(),
    onEdit: vi.fn(),
    onToggleDone: vi.fn(),
    onAskDelete: vi.fn(),
    onSearchChange: vi.fn(),
    onFeaturedChange: vi.fn(),
    onPanelFilterChange: vi.fn(),
    onClearPanel: vi.fn(),
    onCardToggle: vi.fn(),
    onIndicatorToggle: vi.fn(),
    onClearFilters: vi.fn(),
    onRetry: vi.fn(),
    onPageChange: vi.fn(),
    onLoadMore: vi.fn(),
  };
  const tasks = overrides.data?.tasks ?? [task];

  render(
    <AzuosTaskListView
      data={{
        tasks,
        visibleTasks: tasks,
        paging: paging('card', tasks.length),
        total: 1,
        view: {
          search: '',
          featuredValue: '',
          panelValues: { updatedBy: '', createdIn: '', updatedIn: '' },
          panelActiveCount: 0,
          cardKey: null,
          cardCounts: { todo: 0, doing: 1, done: 0, stale: 0 },
          indicatorKeys: [],
          indicatorCounts: { new: 0, 'no-description': 0, 'never-edited': 1, 'edited-by-other': 0 },
        },
        authors: ['ana@empresa.com.br'],
        editors: [],
        ...overrides.data,
      }}
      state={{
        isLoading: false,
        isEmpty: false,
        isFilteredOut: false,
        hasFilter: false,
        error: null,
        ...overrides.state,
      }}
      actions={actions}
    />,
  );

  return actions;
}

describe('AzuosTaskListView', () => {
  // feliz
  it('lists the tasks with their status label in Portuguese', () => {
    renderView();
    const list = screen.getByRole('region', { name: 'Lista de tarefas' });

    expect(within(list).getByText('Ligar para o cliente')).toBeInTheDocument();
    expect(within(list).getByText('Em andamento')).toBeInTheDocument();
  });

  // feliz
  /* O molde da tela de dados: os quatro cards, os indicadores, a busca e o filtro em destaque. */
  it('shows the four main cards, the indicators, the search and the featured filter', () => {
    renderView();

    for (const name of ['A fazer 0', 'Em andamento 1', 'Concluídas 0', 'Paradas há 30 dias 0'])
      expect(screen.getByRole('button', { name: `${name}: filtrar a lista` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nunca alteradas 1: filtrar a lista' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Buscar' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Criada por' })).toBeInTheDocument();
  });

  // feliz
  it('filters by a card, an indicator and the author', async () => {
    const actions = renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Concluídas 0: filtrar a lista' }));
    await userEvent.click(screen.getByRole('button', { name: /Sem descrição/ }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Criada por' }));
    await userEvent.click(screen.getByRole('option', { name: /ana@empresa.com.br/ }));

    expect(actions.onCardToggle).toHaveBeenCalledWith('done');
    expect(actions.onIndicatorToggle).toHaveBeenCalledWith('no-description');
    expect(actions.onFeaturedChange).toHaveBeenCalledWith('ana@empresa.com.br');
  });

  it('opens the form to create', async () => {
    const actions = renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Nova tarefa' }));

    expect(actions.onCreate).toHaveBeenCalledOnce();
  });

  it('opens the task to edit from the card itself', async () => {
    const actions = renderView();

    await userEvent.click(
      screen.getByRole('button', { name: 'Abrir a tarefa Ligar para o cliente' }),
    );

    expect(actions.onEdit).toHaveBeenCalledWith(task);
  });

  it('passes the task to edit, toggle and delete', async () => {
    const actions = renderView();

    const menu = 'Ações da tarefa Ligar para o cliente';
    await userEvent.click(screen.getByRole('button', { name: menu }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Editar tarefa' }));
    await userEvent.click(screen.getByRole('button', { name: menu }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Marcar como concluída' }));
    await userEvent.click(screen.getByRole('button', { name: menu }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir tarefa' }));

    expect(actions.onEdit).toHaveBeenCalledWith(task);
    expect(actions.onToggleDone).toHaveBeenCalledWith(task);
    expect(actions.onAskDelete).toHaveBeenCalledWith(task);
  });

  // triste
  /* "Nenhuma tarefa" durante o carregamento faz a pessoa achar que os dados sumiram. */
  it('shows the skeleton while loading, never the empty message', () => {
    renderView({ state: { isLoading: true } });

    expect(screen.getByLabelText('Carregando tarefas')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma tarefa ainda')).not.toBeInTheDocument();
  });

  it('shows the reason of the failure and lets the person retry', async () => {
    const actions = renderView({ state: { error: 'Não consegui falar com o servidor.' } });

    expect(screen.getByRole('alert')).toHaveTextContent('Não consegui falar com o servidor.');

    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(actions.onRetry).toHaveBeenCalledOnce();
  });

  it('tells a truly empty list apart from a filter that hid everything', async () => {
    const actions = renderView({ data: { tasks: [] }, state: { isFilteredOut: true } });

    expect(screen.getByText('Nenhuma tarefa encontrada')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(actions.onClearFilters).toHaveBeenCalledOnce();
  });

  it('hides write buttons from a read-only profile', () => {
    renderView({ state: { canEdit: false } });

    expect(screen.queryByRole('button', { name: 'Nova tarefa' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ações da tarefa Ligar para o cliente' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Abrir a tarefa Ligar para o cliente' }),
    ).not.toBeInTheDocument();
  });

  it('says the list was cut when more matched than came back', () => {
    renderView({ data: { total: 250 }, state: { isTruncated: true } });

    expect(screen.getByText(/Mostrando só as primeiras 1/)).toBeInTheDocument();
  });

  it('contains long titles without spaces without overflowing the card, keeping buttons', () => {
    const longTitle = 'Tarefa'.repeat(30);
    renderView({
      data: {
        tasks: [{ ...task, id: 9, title: longTitle }],
      },
    });

    const titleEl = screen.getByRole('heading', { name: longTitle });
    expect(titleEl).toHaveClass('break-words');
    expect(titleEl).toHaveClass('line-clamp-2');
    expect(
      screen.getByRole('button', { name: `Ações da tarefa ${longTitle}` }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'Lista de tarefas' })).getByText('Em andamento'),
    ).toBeInTheDocument();
  });

  // feliz
  /* A grade padrão: todos os cards da mesma altura, o título com as duas linhas reservadas. */
  it('lays the cards in the standard grid, every card with the same reserved title lines', () => {
    renderView({ data: { tasks: [task, { ...task, id: 2, title: 'Curta' }] } });

    expect(screen.getAllByRole('listitem')[0]?.parentElement).toHaveClass('card-grid');
    const list = screen.getByRole('region', { name: 'Lista de tarefas' });
    for (const title of within(list).getAllByRole('heading', { level: 3 }))
      expect(title).toHaveClass('min-h-[2lh]');
  });

  // triste
  it('keeps the loading skeleton in the same grid, so the screen does not jump', () => {
    renderView({ state: { isLoading: true } });

    expect(screen.getByLabelText('Carregando tarefas')).toHaveClass('card-grid');
  });

  // feliz
  it('reports a filter chosen in "Todos os filtros"', async () => {
    const actions = renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Filtros' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Criada em' }));
    await userEvent.click(screen.getByRole('option', { name: 'Últimos 7 dias' }));

    expect(actions.onPanelFilterChange).toHaveBeenCalledWith('createdIn', '7d');
  });

  // triste
  it('invites to create the first task when nothing exists', () => {
    renderView({ data: { tasks: [], total: 0 }, state: { isEmpty: true } });

    expect(screen.getByText(/Nenhuma tarefa/)).toBeInTheDocument();
  });

  // triste
  it('offers reopening for a finished task and no delete to who cannot delete', () => {
    const items = taskMenuItems({ ...task, status: 'done' }, false);

    expect(items.map((item) => item.label)).toEqual(['Reabrir tarefa', 'Editar tarefa']);
  });

  // feliz
  /* A tabela: a linha abre a tarefa, e a ação da linha é só ícone — concluir e o menu. */
  it('lists the tasks in the table, with icon-only row actions', async () => {
    const actions = renderView({ data: { paging: paging('table') } });

    expect(screen.getByRole('columnheader', { name: 'Tarefa' })).toBeInTheDocument();
    expect(screen.getByText('1 de 1 tarefa')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Concluir a tarefa Ligar para o cliente' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Ações da tarefa Ligar para o cliente' }),
    );
    await userEvent.click(screen.getByRole('menuitem', { name: 'Excluir tarefa' }));

    expect(actions.onToggleDone).toHaveBeenCalledWith(task);
    expect(actions.onAskDelete).toHaveBeenCalledWith(task);
    expect(actions.onEdit).not.toHaveBeenCalled();
  });

  // feliz
  /* A linha INTEIRA abre: clicar na situação ou no autor também, não só no título. */
  it('opens the task from any cell of the row, not only the title', async () => {
    const actions = renderView({ data: { paging: paging('table') } });

    await userEvent.click(
      within(screen.getByRole('table')).getByText('Em andamento'),
    );

    expect(actions.onEdit).toHaveBeenCalledWith(task);
  });

  // feliz
  it('opens the task from the table row, also by the keyboard', async () => {
    const actions = renderView({ data: { paging: paging('table') } });

    await userEvent.click(screen.getByRole('row', { name: 'Abrir a tarefa Ligar para o cliente' }));
    screen.getByRole('row', { name: 'Abrir a tarefa Ligar para o cliente' }).focus();
    await userEvent.keyboard('{Enter}');

    expect(actions.onEdit).toHaveBeenCalledTimes(2);
  });

  // triste
  it('gives a read-only profile the table without the actions column', () => {
    renderView({ data: { paging: paging('table') }, state: { canEdit: false } });

    expect(screen.queryByRole('columnheader', { name: 'Ações' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ações da tarefa Ligar para o cliente' }),
    ).not.toBeInTheDocument();
  });
});
