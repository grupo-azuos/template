import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';

import {
  BRAZIL_STATES,
  HOME_STATE,
  isBrazilState,
} from '@template/shared/domain/brazil-state.util';
import { type Holiday } from '@template/shared/schemas/holiday.schema';

import { holidaysApi } from '../api/holidays.api';

/** Feriado do ano não muda no meio do dia: uma busca por ano e UF, guardada por 12 horas. */
const HOLIDAYS_STALE_MS = 12 * 60 * 60 * 1000;

/** A UF escolhida é conveniência de quem olha: fica no navegador, e volta a Goiás sem ele. */
const STATE_STORAGE_KEY = 'azuos-holidays-state';

/** As 27 UFs para o seletor "Feriados de" — lista fixa, sem ida ao servidor. */
const STATE_OPTIONS = BRAZIL_STATES.map((state) => ({
  value: state.abbreviation,
  label: `${state.name} (${state.abbreviation})`,
}));

export type HolidaysModel = {
  holidays: Holiday[];
  /** A UF dos feriados estaduais e as 27 para escolher — o seletor "Feriados de". */
  holidayState: { value: string; options: { value: string; label: string }[] };
  onHolidayStateChange: (state: string) => void;
};

/**
 * OS FERIADOS DOS ANOS À MOSTRA — nacionais e os da UF escolhida (Goiás de saída, a UF da casa),
 * para os blocos de calendário do painel. Zero JSX.
 *
 * Feriado é enfeite do calendário: ano que falhou (ou ainda não chegou) simplesmente não tem
 * feriado na tela, e o calendário segue com o resto.
 */
export function useHolidaysModel(years: readonly number[]): HolidaysModel {
  const [state, setState] = useState(readState);
  const queries = useQueries({
    queries: years.map((year) => ({
      queryKey: ['holidays', year, state],
      queryFn: () => holidaysApi.list(year, state),
      staleTime: HOLIDAYS_STALE_MS,
    })),
  });

  return {
    holidays: queries.flatMap((query) => query.data?.holidays ?? []),
    holidayState: { value: state, options: STATE_OPTIONS },
    onHolidayStateChange: (next) => {
      if (!isBrazilState(next)) return;
      const chosen = next.trim().toUpperCase();
      setState(chosen);
      writeState(chosen);
    },
  };
}

/** Os anos de um período (`aaaa-mm-dd` a `aaaa-mm-dd`): a grade de dezembro já mostra janeiro. */
export function yearsBetween(from: string, to: string): number[] {
  const first = Number(from.slice(0, 4));
  const last = Number(to.slice(0, 4));
  if (!first || !last || last < first) return [];

  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

function readState(): string {
  try {
    const stored = window.localStorage.getItem(STATE_STORAGE_KEY) ?? '';

    return isBrazilState(stored) ? stored : HOME_STATE;
  } catch {
    return HOME_STATE;
  }
}

function writeState(state: string): void {
  try {
    window.localStorage.setItem(STATE_STORAGE_KEY, state);
  } catch {
    /* Sem armazenamento, a escolha vale até fechar a aba. */
  }
}
