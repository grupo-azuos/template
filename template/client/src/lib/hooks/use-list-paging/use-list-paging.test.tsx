import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useListPaging } from './use-list-paging';

/* A preferência "ver em cartões" é do sistema inteiro; cada teste diz qual está valendo. */
const tableView = vi.hoisted(() => ({ forceCards: false }));
vi.mock('../use-table-view/use-table-view', () => ({
  useTableView: () => ({
    view: tableView.forceCards ? 'cards' : 'auto',
    forceCards: tableView.forceCards,
    actions: { onToggle: () => undefined },
  }),
}));

/**
 * O `useMediaQueryBelow` lê o `matchMedia` do navegador, que o jsdom não traz. Cada teste diz em que
 * largura está, e é isso que decide tabela ou cartão.
 */
function setScreen(isNarrow: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: isNarrow,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

const rows = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

afterEach(() => {
  vi.unstubAllGlobals();
  tableView.forceCards = false;
});

describe('useListPaging — the cards preference', () => {
  // feliz: no computador, quem escolheu cartões vê cartões com página.
  it('shows paged cards on a computer when the cards view is on', () => {
    setScreen(false);
    tableView.forceCards = true;

    const { result } = renderHook(() => useListPaging(rows(30)));

    expect(result.current.layout).toBe('card');
    expect(result.current.visible).toHaveLength(12);
  });

  // triste: sem a preferência, o computador continua na tabela.
  it('keeps the table on a computer when the cards view is off', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(30)));

    expect(result.current.layout).toBe('table');
  });
});

describe('useListPaging — on a computer', () => {
  // feliz
  it('opens the table with the first slice, not the whole list', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(143)));

    expect(result.current.layout).toBe('table');
    expect(result.current.visible).toHaveLength(30);
    expect(result.current.scroll).toEqual({ loaded: 30, totalItems: 143, hasMore: true });
  });

  // feliz
  it('grows the table as the list is scrolled', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(143)));
    act(() => result.current.actions.onLoadMore());

    expect(result.current.visible).toHaveLength(60);
    expect(result.current.scroll.hasMore).toBe(true);
  });

  /* Chegar ao fim precisa ser DITO: lista que só para de crescer parece travada. */
  // feliz
  it('says it reached the end, without promising more than exists', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(40)));
    act(() => result.current.actions.onLoadMore());

    expect(result.current.visible).toHaveLength(40);
    expect(result.current.scroll).toEqual({ loaded: 40, totalItems: 40, hasMore: false });
  });

  // triste
  it('shows a short list whole, with nothing left to load', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(7)));

    expect(result.current.visible).toHaveLength(7);
    expect(result.current.scroll.hasMore).toBe(false);
  });

  // triste
  it('survives an empty list instead of counting a negative slice', () => {
    setScreen(false);

    const { result } = renderHook(() => useListPaging(rows(0)));

    expect(result.current.visible).toEqual([]);
    expect(result.current.scroll).toEqual({ loaded: 0, totalItems: 0, hasMore: false });
    expect(result.current.pages.totalPages).toBe(1);
  });
});

describe('useListPaging — on a narrow screen', () => {
  // feliz
  it('opens as cards, on the first page', () => {
    setScreen(true);

    const { result } = renderHook(() => useListPaging(rows(143)));

    expect(result.current.layout).toBe('card');
    expect(result.current.visible).toHaveLength(12);
    expect(result.current.visible[0]).toBe(1);
    expect(result.current.pages).toEqual({
      page: 1,
      pageSize: 12,
      totalItems: 143,
      totalPages: 12,
    });
  });

  // feliz
  it('walks to the page that was asked for', () => {
    setScreen(true);

    const { result } = renderHook(() => useListPaging(rows(143)));
    act(() => result.current.actions.onPageChange(3));

    expect(result.current.pages.page).toBe(3);
    expect(result.current.visible[0]).toBe(25);
    expect(result.current.visible).toHaveLength(12);
  });

  /* A última página quase nunca está cheia — e não pode inventar linhas para encher. */
  // feliz
  it('leaves the last page with only what is left', () => {
    setScreen(true);

    const { result } = renderHook(() => useListPaging(rows(14)));
    act(() => result.current.actions.onPageChange(2));

    expect(result.current.visible).toHaveLength(2);
  });

  // triste
  it('never walks past the ends, however hard the button is pressed', () => {
    setScreen(true);

    const { result } = renderHook(() => useListPaging(rows(14)));

    act(() => result.current.actions.onPageChange(99));
    expect(result.current.pages.page).toBe(2);

    act(() => result.current.actions.onPageChange(-5));
    expect(result.current.pages.page).toBe(1);
  });

  /**
   * O caso que mostraria uma página em branco: a pessoa está na página 5, aperta um filtro que
   * deixa duas páginas, e a lista some sem explicação — parece "nenhum resultado".
   */
  // triste
  it('falls back to the last page when a filter shortens the list', () => {
    setScreen(true);

    const { result, rerender } = renderHook(({ list }) => useListPaging(list), {
      initialProps: { list: rows(143) },
    });

    act(() => result.current.actions.onPageChange(5));
    expect(result.current.pages.page).toBe(5);

    rerender({ list: rows(14) });

    expect(result.current.pages.page).toBe(2);
    expect(result.current.visible).toHaveLength(2);
  });
});
