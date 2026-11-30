import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { type DataViewConfig } from '../use-data-view/use-data-view';
import { parseSavedValues, useSavedDataView, withSavedValues } from './use-saved-data-view';

type Row = { id: number; owner: string; archived: boolean };

const ROWS: Row[] = [
  { id: 1, owner: 'ana', archived: false },
  { id: 2, owner: 'bia', archived: false },
  { id: 3, owner: 'ana', archived: true },
];

const CONFIG: DataViewConfig<Row> = {
  searchFieldsOf: (row) => [row.owner],
  cards: [],
  indicators: [],
  featuredFilter: { key: 'owner', defaultValue: '', matches: (row, value) => row.owner === value },
  panelFilters: [
    {
      key: 'view',
      defaultValue: '',
      initialValue: 'active',
      matches: (row, value) => (value === 'active' ? !row.archived : row.archived),
    },
  ],
};

const USER = 'user-a';

function hook(override?: Record<string, string>) {
  return () => useSavedDataView(ROWS, CONFIG, { screen: 'things', userId: USER, override });
}

describe('useSavedDataView', () => {
  beforeEach(() => window.localStorage.clear());

  // feliz
  it('opens with the filters chosen on the last visit', () => {
    const first = renderHook(hook());
    act(() => first.result.current.actions.onFeaturedChange('ana'));
    act(() => first.result.current.actions.onPanelFilterChange('view', 'archived'));
    first.unmount();

    const { result } = renderHook(hook());

    expect(result.current.data.featuredValue).toBe('ana');
    expect(result.current.data.rows.map((row) => row.id)).toEqual([3]);
  });

  // feliz
  it('lets the link win over the saved value, without saving it', () => {
    const first = renderHook(hook());
    act(() => first.result.current.actions.onFeaturedChange('ana'));
    first.unmount();

    const linked = renderHook(hook({ owner: 'bia' }));
    expect(linked.result.current.data.featuredValue).toBe('bia');
    linked.unmount();

    expect(renderHook(hook()).result.current.data.featuredValue).toBe('ana');
  });

  // triste
  it('saves the cleared state, so the reload shows what was on screen', () => {
    const first = renderHook(hook());
    act(() => first.result.current.actions.onFeaturedChange('ana'));
    act(() => first.result.current.actions.onClearAll());
    first.unmount();

    const { result } = renderHook(hook());

    /* "Limpar" volta ao "não filtra" — as inativas junto —, e não ao valor de abertura. */
    expect(result.current.data.featuredValue).toBe('');
    expect(result.current.data.panelValues.view).toBe('');
    expect(result.current.data.rows).toHaveLength(3);
  });

  // triste
  it('opens with the screen defaults when nothing (or garbage) was saved', () => {
    expect(parseSavedValues('não é objeto')).toBeNull();
    expect(parseSavedValues({ view: 7, owner: 'ana' })).toEqual({ owner: 'ana' });

    const { result } = renderHook(hook());

    expect(result.current.data.panelValues.view).toBe('active');
    expect(result.current.data.rows.map((row) => row.id)).toEqual([1, 2]);
  });

  // feliz
  it('turns the saved value into the opening value of each filter', () => {
    const config = withSavedValues(CONFIG, { view: 'archived' });

    expect(config.panelFilters[0]?.initialValue).toBe('archived');
    expect(config.featuredFilter?.initialValue).toBeUndefined();
  });
});
