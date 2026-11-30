import {
  type DataViewConfig,
  type DataViewFilterDef,
  type DataViewModel,
  useDataView,
} from '../use-data-view/use-data-view';
import { usePersistedFilters } from '../use-persisted-filters/use-persisted-filters';

/**
 * A TELA DE DADOS QUE LEMBRA OS FILTROS — o `useDataView` do template, com o que as telas já
 * fazia antes dele: o filtro escolhido sobrevive ao F5, ao ir e voltar e ao fechar o navegador
 * (por pessoa, no formato do Paralegal — `usePersistedFilters`).
 *
 * O que se guarda é o VALOR DE CADA FILTRO (o em destaque e os do painel), pela chave. Ao abrir, ele
 * entra como o valor de abertura (`initialValue`) do filtro; cada troca grava na hora. A busca, o
 * card escolhido e os selos marcados não se guardam: o `useDataView` não tem como abrir com eles, e
 * são recortes do momento (quem volta à tela no dia seguinte não procura a mesma palavra).
 *
 * O link ganha do guardado (`override`, ex.: `?status=expired`) e não se grava: é o ponto de
 * partida daquela visita. "Limpar" grava o "não filtra" de cada um — o que a tela mostra depois
 * de limpar é o que o F5 mostra.
 */

/** O valor guardado de cada filtro, pela chave dele. */
export type SavedDataViewValues = Record<string, string>;

export type SavedDataViewOptions = {
  /** O nome da tela na chave do armazenamento. Estável: renomear faz todo mundo perder o salvo. */
  screen: string;
  userId?: string;
  /** Os valores que vieram de fora (o link): ganham do guardado na abertura, e não se guardam. */
  override?: SavedDataViewValues;
};

/** O que voltou do armazenamento: só os pares chave → texto; o resto é descartado. */
export function parseSavedValues(raw: unknown): SavedDataViewValues | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;

  return Object.fromEntries(
    Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

function openedWith<TRow>(
  filter: DataViewFilterDef<TRow>,
  saved: SavedDataViewValues,
): DataViewFilterDef<TRow> {
  const value = saved[filter.key];
  if (value === undefined) return filter;

  return { ...filter, initialValue: value };
}

/** A definição da tela com o valor guardado (ou do link) como abertura de cada filtro. */
export function withSavedValues<TRow>(
  config: DataViewConfig<TRow>,
  saved: SavedDataViewValues,
): DataViewConfig<TRow> {
  const featured = config.featuredFilter;

  return {
    ...config,
    featuredFilter: featured ? openedWith(featured, saved) : undefined,
    panelFilters: config.panelFilters.map((filter) => openedWith(filter, saved)),
  };
}

/** O "não filtra" de cada filtro do painel — o que "Limpar tudo" do painel grava. */
function panelDefaultsOf<TRow>(config: DataViewConfig<TRow>): SavedDataViewValues {
  return Object.fromEntries(config.panelFilters.map((filter) => [filter.key, filter.defaultValue]));
}

export function useSavedDataView<TRow>(
  rows: readonly TRow[],
  config: DataViewConfig<TRow>,
  options: SavedDataViewOptions,
): DataViewModel<TRow> {
  const saved = usePersistedFilters<SavedDataViewValues>({
    screen: `${options.screen}-view`,
    defaults: {},
    parse: parseSavedValues,
    userId: options.userId,
  });
  const view = useDataView(
    rows,
    withSavedValues(config, { ...saved.filters, ...options.override }),
  );
  const featured = config.featuredFilter;
  const save = (values: SavedDataViewValues) =>
    saved.setFilters((current) => ({ ...current, ...values }));

  return {
    ...view,
    actions: {
      ...view.actions,
      onFeaturedChange: (value) => {
        view.actions.onFeaturedChange(value);
        if (featured) save({ [featured.key]: value });
      },
      onPanelFilterChange: (key, value) => {
        view.actions.onPanelFilterChange(key, value);
        save({ [key]: value });
      },
      onClearPanel: () => {
        view.actions.onClearPanel();
        save(panelDefaultsOf(config));
      },
      onClearAll: () => {
        view.actions.onClearAll();
        save({
          ...panelDefaultsOf(config),
          ...(featured ? { [featured.key]: featured.defaultValue } : {}),
        });
      },
    },
  };
}
