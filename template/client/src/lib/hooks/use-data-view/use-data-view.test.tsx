import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type DataViewConfig, useDataView } from './use-data-view';

/* Cards por padrão: cada teste diz se a pessoa escolheu a lista. */
const tableView = vi.hoisted(() => ({ forceCards: true }));
vi.mock('../use-table-view/use-table-view', () => ({
  useTableView: () => ({
    view: tableView.forceCards ? 'cards' : 'auto',
    forceCards: tableView.forceCards,
    actions: { onToggle: () => undefined },
  }),
}));

function setScreen(isNarrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isNarrow,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  tableView.forceCards = true;
});

type Row = { id: number; title: string; owner: string; status: 'open' | 'done'; late: boolean };

const ROWS: Row[] = [
  { id: 1, title: 'Relatório de vendas', owner: 'Ana', status: 'open', late: true },
  { id: 2, title: 'Ligar para o cliente', owner: 'Bruno', status: 'open', late: false },
  { id: 3, title: 'Relatório de caixa', owner: 'Ana', status: 'done', late: false },
  { id: 4, title: 'Conferir notas', owner: 'Caio', status: 'done', late: true },
];

const CONFIG: DataViewConfig<Row> = {
  searchFieldsOf: (row) => [row.title, row.owner],
  cards: [
    { key: 'open', matches: (row) => row.status === 'open' },
    { key: 'done', matches: (row) => row.status === 'done' },
  ],
  indicators: [{ key: 'late', matches: (row) => row.late }],
  featuredFilter: { key: 'owner', defaultValue: '', matches: (row, value) => row.owner === value },
  panelFilters: [
    { key: 'title', defaultValue: 'all', matches: (row, value) => row.title.startsWith(value) },
  ],
};

const ids = (rows: Row[]) => rows.map((row) => row.id);

function renderView(rows: Row[] = ROWS) {
  setScreen(false);

  return renderHook(() => useDataView(rows, CONFIG));
}

describe('useDataView', () => {
  // feliz
  it('opens with everything, on cards, with the counts of each card and indicator', () => {
    const { result } = renderView();

    expect(ids(result.current.data.rows)).toEqual([1, 2, 3, 4]);
    expect(result.current.data.paging.layout).toBe('card');
    expect(result.current.data.cardCounts).toEqual({ open: 2, done: 2 });
    expect(result.current.data.indicatorCounts).toEqual({ late: 2 });
    expect(result.current.state.hasFilter).toBe(false);
  });

  // feliz
  it('searches several terms across the fields', () => {
    const { result } = renderView();

    act(() => result.current.actions.onSearchChange('ana relatorio'));

    expect(ids(result.current.data.rows)).toEqual([1, 3]);
    expect(result.current.state.hasFilter).toBe(true);
  });

  // feliz
  it('filters by the chosen card and clears it on a second click', () => {
    const { result } = renderView();

    act(() => result.current.actions.onCardToggle('done'));
    expect(ids(result.current.data.rows)).toEqual([3, 4]);
    expect(result.current.data.cardKey).toBe('done');
    /* Os outros cards continuam contando: o card escolhido não entra na conta deles. */
    expect(result.current.data.cardCounts).toEqual({ open: 2, done: 2 });

    act(() => result.current.actions.onCardToggle('done'));
    expect(result.current.data.cardKey).toBeNull();
    expect(result.current.data.rows).toHaveLength(4);
  });

  // feliz
  it('adds a marked indicator to the other filters', () => {
    const { result } = renderView();

    act(() => result.current.actions.onCardToggle('open'));
    act(() => result.current.actions.onIndicatorToggle('late'));

    expect(ids(result.current.data.rows)).toEqual([1]);
    expect(result.current.data.indicatorKeys).toEqual(['late']);
    /* O indicador conta dentro do card escolhido; o card conta dentro do indicador marcado. */
    expect(result.current.data.indicatorCounts).toEqual({ late: 1 });
    expect(result.current.data.cardCounts).toEqual({ open: 1, done: 1 });

    act(() => result.current.actions.onIndicatorToggle('late'));
    expect(result.current.data.indicatorKeys).toEqual([]);
  });

  // feliz
  it('counts the panel filters out of their default and clears only them', () => {
    const { result } = renderView();

    act(() => result.current.actions.onFeaturedChange('Ana'));
    act(() => result.current.actions.onPanelFilterChange('title', 'Relatório de c'));

    expect(ids(result.current.data.rows)).toEqual([3]);
    expect(result.current.data.panelActiveCount).toBe(1);

    act(() => result.current.actions.onClearPanel());
    expect(result.current.data.panelActiveCount).toBe(0);
    expect(result.current.data.featuredValue).toBe('Ana');
    expect(ids(result.current.data.rows)).toEqual([1, 3]);
  });

  // feliz
  it('opens already cut by a filter with an opening value, and "clear all" shows everything', () => {
    setScreen(false);
    const opensOpen: DataViewConfig<Row> = {
      ...CONFIG,
      panelFilters: [
        {
          key: 'status',
          defaultValue: '',
          initialValue: 'open',
          matches: (row, value) => row.status === value,
        },
      ],
    };
    const { result } = renderHook(() => useDataView(ROWS, opensOpen));

    expect(ids(result.current.data.rows)).toEqual([1, 2]);
    expect(result.current.data.panelActiveCount).toBe(1);
    expect(result.current.state.hasFilter).toBe(true);

    act(() => result.current.actions.onClearAll());
    expect(ids(result.current.data.rows)).toEqual([1, 2, 3, 4]);
    expect(result.current.data.panelActiveCount).toBe(0);
  });

  // triste
  it('does not bring the opening value back when only the panel is cleared', () => {
    setScreen(false);
    const opensOpen: DataViewConfig<Row> = {
      ...CONFIG,
      panelFilters: [
        {
          key: 'status',
          defaultValue: '',
          initialValue: 'open',
          matches: (row, value) => row.status === value,
        },
      ],
    };
    const { result } = renderHook(() => useDataView(ROWS, opensOpen));

    act(() => result.current.actions.onClearPanel());
    expect(result.current.data.panelValues).toEqual({ status: '' });
    expect(ids(result.current.data.rows)).toEqual([1, 2, 3, 4]);
  });

  // feliz
  it('pages the cards and goes back to the first page on a new filter', () => {
    const many = Array.from({ length: 30 }, (_, index) => ({ ...ROWS[0]!, id: index + 1 }));
    const { result } = renderView(many);

    act(() => result.current.actions.onPageChange(2));
    expect(result.current.data.paging.pages.page).toBe(2);

    act(() => result.current.actions.onSearchChange('vendas'));
    expect(result.current.data.paging.pages.page).toBe(1);
  });

  // feliz
  it('scrolls the list when the person chose it on a computer', () => {
    tableView.forceCards = false;
    const many = Array.from({ length: 45 }, (_, index) => ({ ...ROWS[0]!, id: index + 1 }));
    const { result } = renderView(many);

    expect(result.current.data.paging.layout).toBe('table');
    expect(result.current.data.visibleRows).toHaveLength(30);

    act(() => result.current.actions.onLoadMore());
    expect(result.current.data.visibleRows).toHaveLength(45);
  });

  // triste
  it('shows nothing when the filters exclude every row, and clears all at once', () => {
    const { result } = renderView();

    act(() => result.current.actions.onSearchChange('compras'));
    act(() => result.current.actions.onIndicatorToggle('late'));
    expect(result.current.data.rows).toEqual([]);

    act(() => result.current.actions.onClearAll());
    expect(result.current.data.rows).toHaveLength(4);
    expect(result.current.data.search).toBe('');
    expect(result.current.data.indicatorKeys).toEqual([]);
    expect(result.current.state.hasFilter).toBe(false);
  });

  // triste
  it('works with an empty list', () => {
    const { result } = renderView([]);

    expect(result.current.data.rows).toEqual([]);
    expect(result.current.data.cardCounts).toEqual({ open: 0, done: 0 });
    expect(result.current.data.paging.pages.totalPages).toBe(1);
  });
});
