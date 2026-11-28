import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { holidaysApi } from '../api/holidays.api';
import { useHolidaysModel, yearsBetween } from './use-holidays.model';

vi.mock('../api/holidays.api', () => ({ holidaysApi: { list: vi.fn() } }));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function listOf(year: number, state: string, names: string[]) {
  return {
    holidays: names.map((name, index) => ({
      date: `${year}-0${index + 1}-01`,
      name,
      level: 'national' as const,
    })),
    year,
    state,
    source: 'brasilapi' as const,
  };
}

afterEach(() => {
  window.localStorage.clear();
});

describe('yearsBetween', () => {
  // feliz
  it('lists every year the period touches — December grid already shows January', () => {
    expect(yearsBetween('2026-11-29', '2027-01-09')).toEqual([2026, 2027]);
    expect(yearsBetween('2026-11-01', '2026-12-12')).toEqual([2026]);
  });

  // triste
  it('answers no year for an empty or reversed period', () => {
    expect(yearsBetween('', '')).toEqual([]);
    expect(yearsBetween('2027-01-01', '2026-01-01')).toEqual([]);
  });
});

describe('useHolidaysModel', () => {
  // feliz
  it('opens in Goiás, offers the 27 states and joins the holidays of every year asked', async () => {
    vi.mocked(holidaysApi.list).mockImplementation((year, state) =>
      Promise.resolve(listOf(year, state, [`Ano novo ${year}`])),
    );

    const { result } = renderHook(() => useHolidaysModel([2026, 2027]), { wrapper });

    await waitFor(() => expect(result.current.holidays).toHaveLength(2));
    expect(result.current.holidayState.value).toBe('GO');
    expect(result.current.holidayState.options).toHaveLength(27);
    expect(result.current.holidayState.options).toContainEqual({
      value: 'GO',
      label: 'Goiás (GO)',
    });
    expect(holidaysApi.list).toHaveBeenCalledWith(2026, 'GO');
  });

  // feliz
  it('asks the holidays of another state, and remembers the choice', async () => {
    vi.mocked(holidaysApi.list).mockImplementation((year, state) =>
      Promise.resolve(listOf(year, state, [`Feriado ${state}`])),
    );

    const { result } = renderHook(() => useHolidaysModel([2026]), { wrapper });
    act(() => result.current.onHolidayStateChange('SP'));

    await waitFor(() => expect(result.current.holidays[0]?.name).toBe('Feriado SP'));
    expect(window.localStorage.getItem('azuos-holidays-state')).toBe('SP');
  });

  // triste
  it('answers no holiday for a year that failed, without breaking the others', async () => {
    vi.mocked(holidaysApi.list).mockImplementation((year, state) =>
      year === 2026
        ? Promise.reject(new Error('fora do ar'))
        : Promise.resolve(listOf(year, state, ['X'])),
    );

    const { result } = renderHook(() => useHolidaysModel([2026, 2027]), { wrapper });

    await waitFor(() => expect(result.current.holidays).toHaveLength(1));
  });

  // triste
  it('ignores an empty or made-up choice and keeps the state it had', () => {
    const { result } = renderHook(() => useHolidaysModel([]), { wrapper });

    act(() => result.current.onHolidayStateChange(''));
    act(() => result.current.onHolidayStateChange('XX'));

    expect(result.current.holidayState.value).toBe('GO');
  });
});
