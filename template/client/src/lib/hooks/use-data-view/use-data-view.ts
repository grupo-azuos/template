import {
  matchesAdvancedSearch,
  type SearchableValue,
} from '@template/shared/domain/advanced-search.util';
import { useState } from 'react';

import { type ListPagingView, useListPaging } from '../use-list-paging/use-list-paging';

/**
 * O ESTADO DE TODA TELA DE DADOS do grupo (skill `ui-standards`, "Tela de dados") — e o recorte da
 * lista que sai dele. Nada aqui busca dado: o view-model da tela entrega a lista que a API mandou e
 * a DEFINIÇÃO da tela (que campos a busca olha, quais são os cards, os indicadores e os filtros), e
 * recebe de volta a lista filtrada, as contagens, a página e as ações.
 *
 * O que a pessoa liga, e como cada coisa soma com as outras (todas valem juntas — E):
 * - a BUSCA avançada (`advanced-search.util`): cada termo em algum dos campos do registro;
 * - o FILTRO EM DESTAQUE, à vista na barra (o mais usado da tela: o responsável, o departamento);
 * - os FILTROS DO PAINEL ("Todos os filtros"), cada um com o seu valor padrão — o botão "Filtros"
 *   conta quantos saíram do padrão;
 * - o CARD PRINCIPAL escolhido (um só por vez): clicar filtra, clicar de novo tira;
 * - os INDICADORES marcados (vários): clicar marca, clicar de novo desmarca.
 *
 * As CONTAGENS dizem o que o clique vai mostrar, sem se anular:
 * - cada card conta o que casa com a busca, os filtros e os indicadores marcados — ignorando o
 *   card escolhido, senão os outros cards virariam zero no primeiro clique;
 * - cada indicador conta o que casa com a busca, os filtros e o card escolhido — ignorando os
 *   outros indicadores, para o número de um não depender da ordem em que se clicou.
 *
 * O modo (Cards ou Lista) e a página vêm do `useListPaging`, que já é o dos dois modos do grupo.
 * Toda troca de filtro volta à primeira página: na página 5 de um recorte que agora tem duas, a
 * lista pareceria vazia.
 */

/** Um recorte sim/não: o card principal ou o indicador. */
export type DataViewToggleDef<TRow> = { key: string; matches: (row: TRow) => boolean };

/** Um filtro de escolha: o valor padrão é o "não filtra" (normalmente `''`, "Todas"). */
export type DataViewFilterDef<TRow> = {
  key: string;
  defaultValue: string;
  /**
   * O valor com que a tela ABRE, quando não é o "não filtra" (ex.: Usuários abre só com as ativas).
   * Conta como filtro ligado, e "Limpar tudo" volta ao `defaultValue`.
   */
  initialValue?: string;
  matches: (row: TRow, value: string) => boolean;
};

export type DataViewConfig<TRow> = {
  /** Os campos que a busca olha (nome, código, apelido, responsável, departamento…). */
  searchFieldsOf: (row: TRow) => readonly SearchableValue[];
  cards: readonly DataViewToggleDef<TRow>[];
  indicators: readonly DataViewToggleDef<TRow>[];
  /** O filtro à vista na barra, ao lado da busca. */
  featuredFilter?: DataViewFilterDef<TRow>;
  /** Os filtros do painel "Todos os filtros". */
  panelFilters: readonly DataViewFilterDef<TRow>[];
};

export type DataViewState = {
  search: string;
  featured: string;
  panel: Record<string, string>;
  cardKey: string | null;
  indicatorKeys: string[];
};

export type DataViewModel<TRow> = {
  data: {
    /** A lista inteira depois de todos os recortes. */
    rows: TRow[];
    /** O pedaço que vai para a tela: a página dos cards, ou o que a lista já rolou. */
    visibleRows: TRow[];
    paging: ListPagingView;
    search: string;
    featuredValue: string;
    panelValues: Record<string, string>;
    /** Quantos filtros do painel saíram do padrão — o número no botão "Filtros". */
    panelActiveCount: number;
    cardKey: string | null;
    cardCounts: Record<string, number>;
    indicatorKeys: string[];
    indicatorCounts: Record<string, number>;
  };
  state: {
    /** Algum recorte está valendo: a lista vazia é "nada casou", e não "não há registro". */
    hasFilter: boolean;
  };
  actions: {
    onSearchChange: (search: string) => void;
    onFeaturedChange: (value: string) => void;
    onPanelFilterChange: (key: string, value: string) => void;
    /** O "Limpar tudo" do painel: só os filtros do painel voltam ao padrão. */
    onClearPanel: () => void;
    onCardToggle: (key: string) => void;
    onIndicatorToggle: (key: string) => void;
    /** O "Limpar filtros" da tela: tudo volta ao que se vê ao abrir. */
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onLoadMore: () => void;
  };
};

export function useDataView<TRow>(
  rows: readonly TRow[],
  config: DataViewConfig<TRow>,
): DataViewModel<TRow> {
  const [view, setView] = useState<DataViewState>(() => initialStateOf(config));
  const filtered = applyDataView(rows, config, view);
  const { visible, actions: pagingActions, ...paging } = useListPaging(filtered);

  /* Toda troca de recorte volta à primeira página. */
  const update = (change: (current: DataViewState) => DataViewState) => {
    setView(change);
    pagingActions.onPageChange(1);
  };

  return {
    data: {
      rows: filtered,
      visibleRows: visible,
      paging,
      search: view.search,
      featuredValue: view.featured,
      panelValues: view.panel,
      panelActiveCount: panelActiveCountOf(config, view),
      cardKey: view.cardKey,
      cardCounts: cardCountsOf(rows, config, view),
      indicatorKeys: view.indicatorKeys,
      indicatorCounts: indicatorCountsOf(rows, config, view),
    },
    state: { hasFilter: hasAnyFilter(config, view) },
    actions: {
      onSearchChange: (search) => update((current) => ({ ...current, search })),
      onFeaturedChange: (featured) => update((current) => ({ ...current, featured })),
      onPanelFilterChange: (key, value) =>
        update((current) => ({ ...current, panel: { ...current.panel, [key]: value } })),
      onClearPanel: () =>
        update((current) => ({ ...current, panel: panelValuesOf(config, 'default') })),
      onCardToggle: (key) =>
        update((current) => ({ ...current, cardKey: current.cardKey === key ? null : key })),
      onIndicatorToggle: (key) =>
        update((current) => ({ ...current, indicatorKeys: toggled(current.indicatorKeys, key) })),
      onClearAll: () => update(() => clearedStateOf(config)),
      onPageChange: pagingActions.onPageChange,
      onLoadMore: pagingActions.onLoadMore,
    },
  };
}

/** O estado de quem acaba de abrir a tela: nada buscado, cada filtro no valor de abertura. */
export function initialStateOf<TRow>(config: DataViewConfig<TRow>): DataViewState {
  const featured = config.featuredFilter;

  return {
    ...clearedStateOf(config),
    featured: featured?.initialValue ?? featured?.defaultValue ?? '',
    panel: panelValuesOf(config, 'initial'),
  };
}

/** O estado depois de "Limpar tudo": nada buscado, nenhum filtro (todo filtro no "não filtra"). */
export function clearedStateOf<TRow>(config: DataViewConfig<TRow>): DataViewState {
  return {
    search: '',
    featured: config.featuredFilter?.defaultValue ?? '',
    panel: panelValuesOf(config, 'default'),
    cardKey: null,
    indicatorKeys: [],
  };
}

function panelValuesOf<TRow>(
  config: DataViewConfig<TRow>,
  moment: 'initial' | 'default',
): Record<string, string> {
  return Object.fromEntries(
    config.panelFilters.map((filter) => [
      filter.key,
      moment === 'initial' ? (filter.initialValue ?? filter.defaultValue) : filter.defaultValue,
    ]),
  );
}

function toggled(keys: readonly string[], key: string): string[] {
  return keys.includes(key) ? keys.filter((current) => current !== key) : [...keys, key];
}

/** O que fica de fora de uma contagem: o card escolhido, ou os indicadores marcados. */
type Skip = { card?: boolean; indicators?: boolean };

function filterMatches<TRow>(filter: DataViewFilterDef<TRow>, row: TRow, value: string): boolean {
  return value === filter.defaultValue || filter.matches(row, value);
}

function matchesFilters<TRow>(row: TRow, config: DataViewConfig<TRow>, view: DataViewState) {
  const featured = config.featuredFilter;
  if (featured && !filterMatches(featured, row, view.featured)) return false;

  return config.panelFilters.every((filter) =>
    filterMatches(filter, row, view.panel[filter.key] ?? filter.defaultValue),
  );
}

function matchesToggles<TRow>(
  row: TRow,
  config: DataViewConfig<TRow>,
  view: DataViewState,
  skip: Skip,
) {
  const card = config.cards.find((current) => current.key === view.cardKey);
  if (!skip.card && card && !card.matches(row)) return false;
  if (skip.indicators) return true;

  return config.indicators
    .filter((indicator) => view.indicatorKeys.includes(indicator.key))
    .every((indicator) => indicator.matches(row));
}

/** O registro passa em todos os recortes (menos os pulados, nas contagens)? */
export function rowMatchesDataView<TRow>(
  row: TRow,
  config: DataViewConfig<TRow>,
  view: DataViewState,
  skip: Skip = {},
): boolean {
  if (!matchesAdvancedSearch(config.searchFieldsOf(row), view.search)) return false;
  if (!matchesFilters(row, config, view)) return false;

  return matchesToggles(row, config, view, skip);
}

/** A lista depois de todos os recortes, na ordem em que veio. */
export function applyDataView<TRow>(
  rows: readonly TRow[],
  config: DataViewConfig<TRow>,
  view: DataViewState,
): TRow[] {
  return rows.filter((row) => rowMatchesDataView(row, config, view));
}

function countBy<TRow>(
  rows: readonly TRow[],
  defs: readonly DataViewToggleDef<TRow>[],
): Record<string, number> {
  return Object.fromEntries(defs.map((def) => [def.key, rows.filter(def.matches).length]));
}

function cardCountsOf<TRow>(
  rows: readonly TRow[],
  config: DataViewConfig<TRow>,
  view: DataViewState,
) {
  const scope = rows.filter((row) => rowMatchesDataView(row, config, view, { card: true }));

  return countBy(scope, config.cards);
}

function indicatorCountsOf<TRow>(
  rows: readonly TRow[],
  config: DataViewConfig<TRow>,
  view: DataViewState,
) {
  const scope = rows.filter((row) => rowMatchesDataView(row, config, view, { indicators: true }));

  return countBy(scope, config.indicators);
}

function panelActiveCountOf<TRow>(config: DataViewConfig<TRow>, view: DataViewState): number {
  return config.panelFilters.filter(
    (filter) => (view.panel[filter.key] ?? filter.defaultValue) !== filter.defaultValue,
  ).length;
}

function hasAnyFilter<TRow>(config: DataViewConfig<TRow>, view: DataViewState): boolean {
  if (view.search.trim() !== '') return true;
  if (view.featured !== (config.featuredFilter?.defaultValue ?? '')) return true;
  if (view.cardKey !== null || view.indicatorKeys.length > 0) return true;

  return panelActiveCountOf(config, view) > 0;
}
