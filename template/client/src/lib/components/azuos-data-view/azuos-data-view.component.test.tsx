import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CheckCircle2, Clock, FileQuestion } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import {
  AzuosDataView,
  type AzuosDataViewProps,
  notFoundTitleOf,
} from './azuos-data-view.component';

type Overrides = {
  data?: Partial<AzuosDataViewProps['data']>;
  ui?: Partial<AzuosDataViewProps['ui']>;
  state?: Partial<AzuosDataViewProps['state']>;
};

function paging(layout: 'table' | 'card') {
  return {
    layout,
    scroll: { loaded: 2, totalItems: 2, hasMore: false },
    pages: { page: 1, pageSize: 12, totalItems: 2, totalPages: 1 },
  } as const;
}

function renderView(overrides: Overrides = {}) {
  const actions = {
    onSearchChange: vi.fn(),
    onCardToggle: vi.fn(),
    onIndicatorToggle: vi.fn(),
    onClearPanel: vi.fn(),
    onClearAll: vi.fn(),
    onRetry: vi.fn(),
    onPageChange: vi.fn(),
    onLoadMore: vi.fn(),
  };
  render(
    <AzuosDataView
      data={{
        title: 'Tarefas',
        noun: ['tarefa', 'tarefas'],
        gender: 'feminine',
        cards: [
          { key: 'todo', label: 'A fazer', value: 3, icon: Clock, tone: 'slate' },
          { key: 'done', label: 'Concluídas', value: 7, icon: CheckCircle2, tone: 'green' },
        ],
        selectedCardKey: null,
        indicators: [
          {
            key: 'no-description',
            label: 'Sem descrição',
            count: 2,
            tone: 'yellow',
            icon: FileQuestion,
          },
        ],
        selectedIndicatorKeys: [],
        search: { value: '', placeholder: 'Título, descrição ou pessoa' },
        panelActiveCount: 0,
        paging: paging('card'),
        empty: { title: 'Nenhuma tarefa ainda', description: 'Cadastre a primeira.' },
        ...overrides.data,
      }}
      ui={{
        featuredFilter: <input aria-label="Criada por" />,
        panelFilters: <input aria-label="Criada em" />,
        renderCards: () => (
          <>
            <li>Card um</li>
            <li>Card dois</li>
          </>
        ),
        renderTable: () => <table aria-label="Tabela de tarefas" />,
        ...overrides.ui,
      }}
      state={{
        isLoading: false,
        error: null,
        isEmpty: false,
        isFilteredOut: false,
        hasFilter: false,
        ...overrides.state,
      }}
      actions={actions}
    />,
  );

  return actions;
}

describe('AzuosDataView', () => {
  // feliz
  it('shows the screen in order: header, main cards, indicators, filter bar and the cards', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'Tarefas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'A fazer 3: filtrar a lista' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Outros indicadores' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Buscar' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Criada por' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Filtros' })).toBeInTheDocument();
    const list = screen.getByRole('region', { name: 'Lista de tarefas' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  // feliz
  it('filters by a main card, an indicator and the search', async () => {
    const actions = renderView();

    await userEvent.click(screen.getByRole('button', { name: 'Concluídas 7: filtrar a lista' }));
    await userEvent.click(screen.getByRole('button', { name: /Sem descrição/ }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Buscar' }), 'a');

    expect(actions.onCardToggle).toHaveBeenCalledWith('done');
    expect(actions.onIndicatorToggle).toHaveBeenCalledWith('no-description');
    expect(actions.onSearchChange).toHaveBeenCalledWith('a');
  });

  // feliz
  it('marks the chosen card and says the next click removes the filter', () => {
    renderView({ data: { selectedCardKey: 'todo' } });

    expect(screen.getByRole('button', { name: 'A fazer 3: tirar o filtro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  // feliz
  it('opens "Todos os filtros" with the count and clears the panel', async () => {
    const actions = renderView({ data: { panelActiveCount: 1 } });

    await userEvent.click(screen.getByRole('button', { name: 'Filtros · 1' }));
    expect(screen.getByRole('textbox', { name: 'Criada em' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Limpar tudo' }));

    expect(actions.onClearPanel).toHaveBeenCalled();
  });

  // feliz
  it('shows the table with the infinite scroll footer in the list mode', () => {
    renderView({ data: { paging: paging('table') } });

    expect(screen.getByRole('table', { name: 'Tabela de tarefas' })).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  // feliz
  /* Dentro de uma aba (Receitas do extrato): a tela em volta já tem o cabeçalho e a moldura. */
  it('drops the page header when it lives inside a bigger screen', () => {
    renderView({ ui: { isSection: true } });

    expect(screen.queryByRole('heading', { name: 'Tarefas' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tarefas' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'A fazer 3: filtrar a lista' })).toBeInTheDocument();
  });

  // feliz
  it('puts the menu icon next to the title, when the screen has one', () => {
    renderView({ ui: { icon: Clock } });

    const heading = screen.getByRole('heading', { name: 'Tarefas' });
    expect(heading.querySelector('svg')).not.toBeNull();
  });

  // triste
  it('keeps the title alone when the screen has no icon', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'Tarefas' }).querySelector('svg')).toBeNull();
  });

  // feliz
  it('has no "Filtros" button when the screen has no panel filters', () => {
    renderView({ ui: { panelFilters: undefined } });

    expect(screen.queryByRole('button', { name: /^Filtros/ })).not.toBeInTheDocument();
  });

  // triste
  it('shows a skeleton while loading, never "nothing found"', () => {
    renderView({ state: { isLoading: true } });

    expect(screen.getByLabelText('Carregando tarefas')).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Nenhuma tarefa encontrada')).not.toBeInTheDocument();
  });

  // triste
  it('shows the reason and retries when the list fails', async () => {
    const actions = renderView({ state: { error: 'Sem conexão com o servidor' } });

    expect(screen.getByText('Sem conexão com o servidor')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Tentar de novo/ }));
    expect(actions.onRetry).toHaveBeenCalled();
  });

  // triste
  it('offers the first record when there is none', () => {
    renderView({
      state: { isEmpty: true },
      ui: { emptyAction: <button type="button">Nova tarefa</button> },
    });

    expect(screen.getByText('Nenhuma tarefa ainda')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nova tarefa' })).toBeInTheDocument();
  });

  // triste
  it('offers to clear everything when the filters hide every record', async () => {
    const actions = renderView({ state: { isFilteredOut: true, hasFilter: true } });

    expect(screen.getByText('Nenhuma tarefa encontrada')).toBeInTheDocument();
    const [first] = screen.getAllByRole('button', { name: 'Limpar filtros' });
    await userEvent.click(first!);
    expect(actions.onClearAll).toHaveBeenCalled();
  });
});

describe('notFoundTitleOf', () => {
  // feliz
  it('agrees with the gender of the noun', () => {
    expect(notFoundTitleOf(['tarefa', 'tarefas'], 'feminine')).toBe('Nenhuma tarefa encontrada');
  });

  // triste
  it('falls back to the masculine without a gender', () => {
    expect(notFoundTitleOf(['cliente', 'clientes'], undefined)).toBe('Nenhum cliente encontrado');
  });
});
