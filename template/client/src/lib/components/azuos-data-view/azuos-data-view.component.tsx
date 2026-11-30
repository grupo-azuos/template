import { type LucideIcon, Plus, SearchX } from 'lucide-react';
import { type ReactNode } from 'react';

import { type ListPagingView } from '../../hooks/use-list-paging/use-list-paging';
import { type AzuosCardTone } from '../../utils/card-tone.util';
import { cn } from '../../utils/cn.util';
import { AzuosActionButton } from '../azuos-action-button/azuos-action-button.component';
import { AzuosCollapsibleFilters } from '../azuos-collapsible-filters/azuos-collapsible-filters.component';
import { AzuosContentCard } from '../azuos-content-card/azuos-content-card.component';
import { AzuosEmptyState } from '../azuos-empty-state/azuos-empty-state.component';
import { AzuosErrorState } from '../azuos-error-state/azuos-error-state.component';
import { AzuosFilterPanel } from '../azuos-filter-panel/azuos-filter-panel.component';
import {
  type AzuosIndicatorChip,
  AzuosIndicatorChips,
} from '../azuos-indicator-chips/azuos-indicator-chips.component';
import { AzuosInfiniteScrollFooter } from '../azuos-infinite-scroll-footer/azuos-infinite-scroll-footer.component';
import { AzuosListToolbar } from '../azuos-list-toolbar/azuos-list-toolbar.component';
import { AzuosPageHeader } from '../azuos-page-header/azuos-page-header.component';
import { Skeleton } from '../azuos-skeleton/azuos-skeleton';
import { AzuosStatCardGrid } from '../azuos-stat-card-grid/azuos-stat-card-grid.component';
import { AzuosTextField } from '../azuos-text-field/azuos-text-field.component';

/**
 * A TELA DE DADOS DO GRUPO — toda tela que lista registros, nos 13 sistemas, é esta montagem
 * (skill `ui-standards`, "Tela de dados"). De cima para baixo:
 *
 *   1. CABEÇALHO: título, descrição e a ação principal (`ui.headerActions`).
 *   2. CARDS PRINCIPAIS (normalmente quatro): o card de painel do grupo (`AzuosContentCard` com o
 *      número grande, na fileira `AzuosStatCardGrid`). Clicar filtra a lista; clicar de novo tira.
 *   3. OUTROS INDICADORES (`AzuosIndicatorChips`): selos coloridos no tom do assunto, que quebram
 *      linha. Clicar marca e filtra; vários valem juntos, e somam com o resto (E).
 *   4. A BARRA DE FILTROS, num cartão (`AzuosCollapsibleFilters`): a BUSCA avançada, o FILTRO EM
 *      DESTAQUE (`ui.featuredFilter`) e o botão "Filtros" com a contagem, que abre o painel "Todos os
 *      filtros" (`AzuosFilterPanel`, com os campos de `ui.panelFilters`).
 *   5. A LISTA, nos dois modos (`AzuosListToolbar` + `AzuosTableViewToggle`), CARDS POR PADRÃO: a
 *      grade `card-grid` de cards clicáveis do mesmo tamanho, paginada (`ui.renderCards`, os `<li>`),
 *      ou a tabela com rolagem infinita e a linha inteira clicável (`ui.renderTable`).
 *
 * O corpo segue a ordem de toda tela (early return): carregando → erro → vazio de verdade → o
 * filtro escondeu tudo → a lista.
 *
 * Função pura de props. O estado (busca, filtros, card escolhido, indicadores, modo e página) mora
 * no `useDataView` (`lib/hooks/use-data-view`), chamado pelo view-model da tela; o desenho de cada
 * registro (o card e a linha) é da feature, e entra pelas duas funções de `ui`.
 */
export type AzuosDataViewCard = {
  key: string;
  label: string;
  value: number;
  /** A ressalva miúda ao lado do número ("exclui 12 arquivadas"). */
  hint?: string | null;
  icon: LucideIcon;
  tone: AzuosCardTone;
};

export type AzuosDataViewProps = {
  data: {
    title: string;
    description?: string;
    /** O que está sendo listado, no singular e no plural: "tarefa" / "tarefas". */
    noun: [singular: string, plural: string];
    /** O gênero do substantivo, para "Nenhuma tarefa encontrada" concordar. @default 'masculine' */
    gender?: 'masculine' | 'feminine';
    cards: AzuosDataViewCard[];
    selectedCardKey: string | null;
    indicators: AzuosIndicatorChip[];
    selectedIndicatorKeys: readonly string[];
    search: { value: string; placeholder: string };
    /** Quantos filtros do painel estão valendo — o número no botão "Filtros". */
    panelActiveCount: number;
    paging: ListPagingView;
    /** O vazio de verdade (não existe registro nenhum): o que está vazio e o próximo passo. */
    empty: { title: string; description: string };
  };
  ui: {
    /** O ícone do item do menu, ao lado do título (o cabeçalho das telas que já o tinham). */
    icon?: LucideIcon;
    /** A ação principal do cabeçalho (e, se houver, as secundárias). */
    headerActions?: ReactNode;
    /** O botão do vazio de verdade ("Nova tarefa"). */
    emptyAction?: ReactNode;
    emptyIcon?: LucideIcon;
    /** O filtro em destaque, à vista na barra (um `AzuosFilterField` com o seletor). */
    featuredFilter?: ReactNode;
    /** Os campos do painel "Todos os filtros". Sem eles, não há botão "Filtros". */
    panelFilters?: ReactNode;
    /** O que vai entre a barra e a lista: o aviso de lista cortada, a falha de uma ação. */
    notice?: ReactNode;
    /** Os `<li>` da página de cards (um `AzuosContentCard` clicável por registro). */
    renderCards: () => ReactNode;
    /** A tabela (`AzuosTable`) com as linhas que já rolaram. */
    renderTable: () => ReactNode;
    className?: string;
    /**
     * A tela de dados DENTRO de uma tela maior (uma aba, como Receitas e Despesas do extrato):
     * sem o cabeçalho e sem a moldura de página — quem está em volta já tem os dois. O título
     * vira o nome da seção, para o leitor de tela.
     */
    isSection?: boolean;
  };
  state: {
    isLoading: boolean;
    isRefetching?: boolean;
    error: string | null;
    /** Não existe registro nenhum: o próximo passo é cadastrar. */
    isEmpty: boolean;
    /** Existem registros, mas os filtros esconderam todos: o próximo passo é limpar. */
    isFilteredOut: boolean;
    /** Algum recorte está valendo (busca, destaque, painel, card ou indicador). */
    hasFilter: boolean;
  };
  actions: {
    onSearchChange: (search: string) => void;
    onCardToggle: (key: string) => void;
    onIndicatorToggle: (key: string) => void;
    onClearPanel: () => void;
    onClearAll: () => void;
    onRetry: () => void;
    onPageChange: (page: number) => void;
    onLoadMore: () => void;
  };
};

export function AzuosDataView({ data, ui, state, actions }: AzuosDataViewProps) {
  if (ui.isSection) {
    return (
      <section className={cn('flex flex-col gap-5', ui.className)} aria-label={data.title}>
        <DataViewContent data={data} ui={ui} state={state} actions={actions} />
      </section>
    );
  }

  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pb-10 sm:px-6',
        ui.className,
      )}
    >
      <AzuosPageHeader
        data={{ title: data.title, description: data.description }}
        ui={{ icon: ui.icon }}
      >
        {ui.headerActions}
      </AzuosPageHeader>

      <DataViewContent data={data} ui={ui} state={state} actions={actions} />
    </div>
  );
}

/** Tudo abaixo do cabeçalho: cards, selos, barra de filtros, aviso e a lista. */
function DataViewContent({ data, ui, state, actions }: AzuosDataViewProps) {
  return (
    <>
      <DataViewCards data={data} state={state} actions={actions} />

      <AzuosIndicatorChips
        data={{ items: data.indicators, selectedKeys: data.selectedIndicatorKeys }}
        state={{ isLoading: state.isLoading }}
        actions={{ onToggle: actions.onIndicatorToggle }}
      />

      <DataViewFilterBar data={data} ui={ui} state={state} actions={actions} />

      {ui.notice}

      <DataViewBody data={data} ui={ui} state={state} actions={actions} />
    </>
  );
}

/** Os cards principais: o número de cada recorte; clicar filtra, clicar de novo tira. */
function DataViewCards({
  data,
  state,
  actions,
}: Pick<AzuosDataViewProps, 'data' | 'state' | 'actions'>) {
  if (data.cards.length === 0) return null;

  return (
    <AzuosStatCardGrid ui={{ ariaLabel: `Resumo de ${data.noun[1]}` }}>
      {data.cards.map((card) => (
        <AzuosContentCard
          key={card.key}
          data={{
            label: card.label,
            title: card.label,
            highlight: { value: card.value.toLocaleString('pt-BR'), hint: card.hint },
          }}
          ui={{ icon: card.icon, iconTone: card.tone }}
          state={{ isSelected: data.selectedCardKey === card.key, isLoading: state.isLoading }}
          actions={{ onOpen: () => actions.onCardToggle(card.key) }}
        />
      ))}
    </AzuosStatCardGrid>
  );
}

/** O cartão da barra: a busca avançada, o filtro em destaque e o botão "Filtros". */
function DataViewFilterBar({ data, ui, state, actions }: AzuosDataViewProps) {
  return (
    <AzuosCollapsibleFilters
      data={{
        label: `Filtros de ${data.noun[1]}`,
        activeCount: data.panelActiveCount,
        primary: (
          <>
            <AzuosTextField
              data={{
                label: 'Buscar',
                name: 'search',
                value: data.search.value,
                placeholder: data.search.placeholder,
              }}
              actions={{ onChange: actions.onSearchChange }}
            />
            {ui.featuredFilter}
          </>
        ),
      }}
      ui={{
        panel: ui.panelFilters ? (
          <AzuosFilterPanel
            data={{ activeCount: data.panelActiveCount }}
            actions={{ onClear: actions.onClearPanel }}
          >
            {ui.panelFilters}
          </AzuosFilterPanel>
        ) : null,
      }}
      state={{ hasFilter: state.hasFilter }}
      actions={{ onClear: actions.onClearAll }}
    />
  );
}

/** "Nenhuma tarefa encontrada" / "Nenhum cliente encontrado". */
export function notFoundTitleOf(
  noun: [string, string],
  gender: AzuosDataViewProps['data']['gender'],
): string {
  if (gender === 'feminine') return `Nenhuma ${noun[0]} encontrada`;

  return `Nenhum ${noun[0]} encontrado`;
}

function DataViewBody({ data, ui, state, actions }: AzuosDataViewProps) {
  if (state.isLoading) return <DataViewSkeleton data={data} />;

  if (state.error) {
    return (
      <AzuosErrorState
        data={{ title: `A lista de ${data.noun[1]} não carregou`, message: state.error }}
        state={{ isRetrying: state.isRefetching }}
        actions={{ onRetry: actions.onRetry }}
      />
    );
  }

  if (state.isEmpty) {
    return (
      <AzuosEmptyState data={data.empty} ui={{ icon: ui.emptyIcon ?? Plus }}>
        {ui.emptyAction}
      </AzuosEmptyState>
    );
  }

  if (state.isFilteredOut) {
    return (
      <AzuosEmptyState
        data={{
          title: notFoundTitleOf(data.noun, data.gender),
          description: 'Nada combina com a busca, os filtros ou os indicadores escolhidos.',
        }}
        ui={{ icon: SearchX }}
      >
        <AzuosActionButton
          data={{ label: 'Limpar filtros' }}
          ui={{ variant: 'secondary' }}
          actions={{ onClick: actions.onClearAll }}
        />
      </AzuosEmptyState>
    );
  }

  return <DataViewList data={data} ui={ui} actions={actions} />;
}

/** A lista no modo da vez, com a barra em cima e o pé que pagina (cards) ou pede mais (lista). */
function DataViewList({ data, ui, actions }: Pick<AzuosDataViewProps, 'data' | 'ui' | 'actions'>) {
  const toolbar = { ...data.paging, noun: data.noun, gender: data.gender };
  const isTable = data.paging.layout === 'table';

  return (
    <section className="flex flex-col gap-3" aria-label={`Lista de ${data.noun[1]}`}>
      <AzuosListToolbar data={toolbar} actions={{ onPageChange: actions.onPageChange }} />

      {/* A grade padrão do grupo: de 1 a 4 por linha, todos os cards do mesmo tamanho. */}
      {isTable ? ui.renderTable() : <ul className="card-grid">{ui.renderCards()}</ul>}

      {/* CARD PAGINA, LISTA ROLA: no pé dos cards as páginas de novo; no da lista, o rodapé que
          pede mais ao chegar no fim. */}
      {isTable ? (
        <AzuosInfiniteScrollFooter
          data={data.paging.scroll}
          ui={{ itemNoun: { singular: data.noun[0], plural: data.noun[1] } }}
          state={{ isLoading: false, hasMore: data.paging.scroll.hasMore }}
          actions={{ onLoadMore: actions.onLoadMore }}
        />
      ) : (
        <AzuosListToolbar
          data={toolbar}
          ui={{ position: 'bottom' }}
          actions={{ onPageChange: actions.onPageChange }}
        />
      )}
    </section>
  );
}

/** O esqueleto tem a FORMA da lista: sem isso, a tela pula quando o conteúdo chega. */
function DataViewSkeleton({ data }: Pick<AzuosDataViewProps, 'data'>) {
  return (
    <div className="card-grid" aria-busy="true" aria-label={`Carregando ${data.noun[1]}`}>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="bg-card shadow-card rounded-surface flex flex-col gap-3 p-4">
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="mt-4 h-6 w-1/2" />
        </div>
      ))}
    </div>
  );
}
